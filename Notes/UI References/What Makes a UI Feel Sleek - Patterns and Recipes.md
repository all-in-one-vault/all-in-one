---
created: 2026-11-30
updated: 2026-12-02
tags: [ui-reference, ui-design, design-tokens, motion, dark-mode, fluent]
source: claude-chat
cssclasses: [sec-uiref]
type: guide
summary: "The distilled rules behind sleek web, SaaS and desktop UIs (spacing, type, neutral-plus-one-accent colour, dark-mode depth, borders vs shadows, radius, density, motion timings, glass, keyboard-first UX, skeletons, micro-interactions) with copy-paste CSS, Tailwind v4 and XAML recipes and a sleek-vs-cheap comparison table."
use-when: ["making any app, site or tool look premium instead of template-like", "setting up design tokens (spacing, type, colour, radius, shadow, motion) for web or XAML", "fixing a UI that looks cheap or cluttered", "choosing animation durations and easing", "adding a command palette, skeletons, focus rings and other polish"]
stack: [css, tailwind, react, wpf, winui, xaml]
level: intermediate
verified: 2026-11-30
---

# What Makes a UI Feel Sleek - Patterns and Recipes

The rules extracted from the ~155 screens in [[Sleek SaaS and Web App UI References]], [[Sleek Landing Page and Marketing Site References]] and [[Sleek Desktop App UI References]], turned into numbers and copy-paste code. Part of [[UI References MOC]]. For the underlying theory see [[Visual Design Fundamentals]]; for full token files see [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].

> [!summary] TL;DR
> - **Restraint is the whole trick:** neutral greys + one accent, one or two type sizes per area, one radius per level, one shadow style. Sleek UIs remove things; cheap UIs add them.
> - **Use systems, not values:** 4px spacing grid (4/8/12/16/24/32/48/64), a 6–8 step type scale, 10-step neutral ramp, 2–3 radii, 3 elevations, 3 durations.
> - **Depth in dark mode comes from tone steps, not shadows:** `#0A0A0A` page → `#141414` panel → `#1C1C1C` card → `#262626` border; text `#EDEDED` / muted `#8F8F8F`.
> - **Borders 1px at 6–10% contrast; shadows only on things that float** (menus, dialogs, toasts). Never both heavy border and heavy shadow.
> - **Motion is short and decelerating:** 100–150ms for hovers/presses, 150–250ms for menus and dialogs, ≤350ms for page-level moves; Windows uses 167/250/333ms with `cubic-bezier(0,0,0,1)`; always honour reduced-motion.
> - **Polish details users feel without noticing:** tabular numbers, tight heading tracking, visible focus rings, ⌘K palette, skeletons in the real layout, optimistic updates, printed shortcuts.

## Use this note when
- You are about to style anything and want the defaults that make it look expensive.
- A screen "looks off" and you need a checklist to diagnose it.
- Read instead: [[Dark Mode, Glass and Neon Styles Done Right]] for neon/gaming styles; [[Motion and Micro-interactions]] for animation theory; [[Modern Windows Look and Fluent Design]] for Fluent implementation details; [[Accessibility Checklist]] for the full accessibility pass.

## 1. Spacing and layout

**Rule:** every gap is a step on one scale; related things are closer than unrelated things (proximity), and outer padding ≥ inner gaps.

| Token | px | Typical use |
|---|---|---|
| `space-1` | 4 | Icon-to-label gap, chip padding-y |
| `space-2` | 8 | Gap inside a control group, list item padding-y |
| `space-3` | 12 | Card inner gaps, form label → input |
| `space-4` | 16 | Card padding (dense), gap between cards |
| `space-6` | 24 | Card padding (comfortable), section inner |
| `space-8` | 32 | Between groups on a page |
| `space-12` | 48 | Between page sections (app) |
| `space-24`–`32` | 96–128 | Between landing page sections |

- **Content widths:** reading text 60–75 characters (`max-w-prose` ≈ 65ch); settings column 640–768px (Vercel, Cursor); forms 400–520px (Mercury, Context.dev); landing container 1080–1200px.
- **App shell:** sidebar 220–260px (240 is the common value), icon rail 48–56px, top bar 48–56px, Windows title bar 32px (48px with tabs).
- **Alignment:** pick one left edge per column and stick to it; right-align numbers and row actions.

## 2. Typography

**Rule:** one family (two at most), few sizes, tight tracking on large text, loose on tiny caps, tabular numbers in data.

| Role | Size / line-height | Weight | Tracking |
|---|---|---|---|
| Display (landing H1) | 48–72px / 1.0–1.1 (96px for one short line) | 600–700 (or 400 for editorial) | -0.02 to -0.05em |
| Page title (app H1) | 20–28px / 1.2 | 600 | -0.01 to -0.02em |
| Section / card title | 14–16px / 1.4 | 600 | 0 |
| Body | 14px app, 16–18px marketing / 1.5 | 400 | 0 |
| Secondary / meta | 12–13px / 1.4 | 400 | 0 |
| Eyebrow / small caps label | 10–11px / 1.2 | 500–600 uppercase | +0.06 to +0.12em |
| Code / IDs | 12–13px mono | 400 | 0 |

**Proven pairings (all from the references):**

| Pairing | Feel | Seen in |
|---|---|---|
| Inter / Inter Display only | Neutral, precise | Linear, Attio, Height, many |
| Geist + Geist Mono | Technical, crisp | Vercel |
| Grotesk + mono eyebrows | Developer | Neon, Sanity, Attio developers, Context.dev |
| Grotesk UI + serif headlines | Editorial, premium | Resend (sections), Dia content, exe.dev |
| Heavy geometric (Cal Sans, GT Walsheim-like) + Inter | Bold consumer SaaS | Cal.com, Framer, Pitch |
| Segoe UI Variable (system) | Native Windows | All Fluent apps |
| SF Pro (system) | Native macOS | Things, Ice, 1Password |

- Numbers that change or line up: `font-variant-numeric: tabular-nums` (XAML `Typography.NumeralAlignment="Tabular"`).
- Money: big number, smaller cents (Mercury): `$19,408,987<sup>.68</sup>`.
- Two-tone headings: claim in full colour, explanation in muted grey in the same line (Linear sections, Context.dev).
- Licences: Inter (OFL), Geist (OFL), JetBrains Mono (OFL); check before bundling any other font. See [[Fonts & Typography]].

## 3. Colour: neutrals plus one accent

**Rule:** 90% of pixels are neutrals; one accent marks primary actions, selection and focus; semantic colours (green/amber/red) only for status.

**Neutral ramp (light):** `#FFFFFF` card · `#FAFAFA` page · `#F4F4F5` hover/subtle fill · `#E4E4E7` border · `#D4D4D8` strong border · `#A1A1AA` placeholder · `#71717A` muted text · `#3F3F46` secondary text · `#18181B` text.

**Neutral ramp (dark):** `#0A0A0A` page · `#111111`/`#141414` panel · `#1A1A1A`/`#1F1F1F` card · `#262626` border · `#333333` strong border · `#525252` disabled · `#8F8F8F` muted text · `#A1A1A1` secondary · `#EDEDED` text.

**Warm variant (Cursor, Plain, Superlist):** page `#F7F7F4` or `#FCFAF8`, cards `#F0EFEA`, text `#26251E`.

**Accent choice:** saturated mid-tone that passes 4.5:1 with its button text. Examples from the references: Linear indigo `#5E6AD2`, Mercury periwinkle `#5266EB`, Supabase green `#3ECF8E` (with dark text), Clerk purple `#6C47FF`, Windows accent `#005FB8` light / `#60CDFF` dark (est.), or **no accent at all** (white button on dark, black on light: Vercel, Cursor, Resend).

**Dark mode depth:** raise surfaces by lightening 4–8 L* steps per level; avoid pure `#000` except for OLED-first apps (Clay) or marketing backdrops. Reduce accent saturation slightly in dark mode and use tinted fills (`accent/10–15%`) for selected states instead of solid accent blocks.

**Contrast minimums (WCAG 2.2):** body text 4.5:1; large text (24px, or 18.66px bold) 3:1; UI component boundaries and focus indicators 3:1 against neighbours. See [[Accessibility Checklist]].

**Contrast trap seen in practice (2026-12-02):** muted `#71717A` is only just above 4.5:1 on `#FAFAFA` (4.63:1). On a tinted surface such as a glass header over an accent glow it dropped to **4.32:1** and failed axe in the [[Examples Gallery]] landing page. Use the secondary text colour (`#3F3F46`) for nav links and any text on tinted or translucent surfaces, and run axe in both themes.

## 4. Borders vs shadows

*(Screenshot `what-makes-a-ui-feel-sleek-patterns-and-recipes-01-windows-11-layering-diagram-with-base-window-conte.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/images/layering_elevation_hero_1880.png -->

> [!example]- Spec: Windows 11 layering and elevation (Microsoft Learn)
> **What:** Official diagram of the two-layer model plus a raised flyout.
> **Layout:** Base window (Mica), lighter content layer with cards and a button, flyout menu overlapping the edge with a soft shadow.
> **Palette:** `#F9F9F9` base, `#FDFDFD` content layer, `#E5E5E5` strokes (est.), `#A0BFD6` wallpaper.
> **Type:** Segoe UI Variable 12–14px.
> **Components:** Flat layers separated by tone and 1px strokes; shadow only on the flyout.
> **Why it works:** Shows the rule in one picture: flat things get strokes, floating things get shadows.
> **Rebuild:** Base `#F3F3F3`, layer `rgb(255 255 255/.5)` + `1px rgb(0 0 0/.06)`, flyout `box-shadow:0 8px 16px rgb(0 0 0/.14)`, radius 8px.

Source: [Microsoft Learn: Layering and elevation](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/layering)

| Surface | Border | Shadow |
|---|---|---|
| Page sections, table rows | 1px at 6–8% (`#E4E4E7` / `rgb(255 255 255/.06)`) | none |
| Cards in a grid | 1px subtle OR a tone step | none, or `0 1px 2px rgb(0 0 0/.04)` |
| Inputs | 1px `#D4D4D8` (dark `#333`) | none; focus ring instead |
| Dropdowns, popovers, menus | 1px `rgb(0 0 0/.08)` | `0 8px 24px -4px rgb(0 0 0/.12)` |
| Dialogs | 1px subtle | `0 24px 48px -12px rgb(0 0 0/.25)` |
| Toasts | 1px subtle | `0 8px 24px rgb(0 0 0/.15)` |

- **Dark mode:** shadows are nearly invisible; use a lighter surface + 1px `white/8–10%` border, and optionally an inner top highlight `inset 0 1px 0 rgb(255 255 255/.06)`.
- **Hairline trick:** a `0 0 0 1px` shadow instead of a border avoids layout shift and composes with other shadows.

## 5. Radius

**Rule:** 2–3 radii, applied by level; nested radius = outer radius − padding.

| Level | Web (sleek SaaS) | Windows 11 Fluent | macOS |
|---|---|---|---|
| Controls (buttons, inputs, chips) | 6–8px (pills 999px) | 4px | 6px (est.) |
| Cards, popovers | 8–12px | 8px | 10px (est.) |
| Dialogs, large panels, hero frames | 12–16px (24px for marketing panels) | 8px | 12–16px (est.) |

- Windows numbers are from Microsoft Learn (8px top-level containers, 4px in-page controls, checked 2026-11-30).
- Nested: a card with 12px radius and 4px padding holds an image with 8px radius. Mismatched nesting is a top "cheap" signal.

## 6. Density

| Density | Row height | Body size | Padding | Fits |
|---|---|---|---|---|
| Compact | 28–32px | 12–13px | 8–12px | Data tools, IDEs, CRMs (Attio, Trigger.dev) |
| Default | 36–40px | 14px | 12–16px | Most SaaS, Windows apps (Fluent list items 40px est.) |
| Comfortable | 44–52px | 15–16px | 16–24px | Consumer, mobile-first, touch |

Offer a density toggle only for data-heavy apps; otherwise pick one.

## 7. Motion timings

**Rule:** fast, decelerating in, quicker out, nothing over ~400ms in an app, and no motion when the user asked for less.

| What | Duration | Easing |
|---|---|---|
| Hover colour, press | 100–150ms | `ease-out` or linear for colour |
| Toggle, checkbox, small state | 120–180ms | `cubic-bezier(.2,0,0,1)` |
| Menu / popover open | 150–200ms (close 100–150ms) | open `cubic-bezier(0,0,0,1)`, close `cubic-bezier(.4,0,1,1)` |
| Dialog / sheet | 200–250ms | `cubic-bezier(.32,.72,0,1)` (sheet-like) |
| Page/section transition | 250–350ms | decelerate |
| Windows 11 (Microsoft Learn) | entrance & point-to-point 167 / 250 / 333ms; direct exit 167ms; fade 83ms linear | entrance `cubic-bezier(0,0,0,1)`, point-to-point `cubic-bezier(.55,.55,0,1)`, gentle exit `cubic-bezier(1,0,1,1)` |

- Animate `transform` and `opacity` only (GPU-friendly). Avoid animating `height`/`box-shadow` on large lists.
- Stagger lists by 20–40ms per item, cap total at ~300ms.
- Reduced motion: `@media (prefers-reduced-motion: reduce)` → swap slides for fades or none; Windows: `UISettings.AnimationsEnabled`; macOS: `accessibilityDisplayShouldReduceMotion`.

## 8. Glass and blur

*(Screenshot `what-makes-a-ui-feel-sleek-patterns-and-recipes-02-acrylic-menu-flyout-over-a-windows-11-bloom-wallpa.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/images/materials_acrylic_hero_1880.png -->

> [!example]- Spec: Windows 11 Acrylic flyout (Microsoft Learn)
> **What:** Acrylic on a transient menu over window and wallpaper.
> **Layout:** Window edge with caption buttons; 4-item menu flyout with a selection pill on the second item.
> **Palette:** `#F9F9F9` window, frosted tint ~`#FCFCFC` 60–80% (est.), `#2F5FAB` bloom, `#005FB8` pill.
> **Type:** Segoe UI Variable 14px.
> **Components:** Flyout 8px radius, shadow, selection pill 3px x 16px.
> **Why it works:** Glass is reserved for temporary surfaces, so it carries meaning.
> **Rebuild:** `backdrop-filter:blur(30px) saturate(150%);background:rgb(252 252 252/.72);border:1px solid rgb(0 0 0/.06);border-radius:8px`.

Source: [Microsoft Learn: Materials](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/materials)

- **Where glass works:** sticky headers over scrolling content, menus, popovers, tray flyouts, command palettes over busy backgrounds.
- **Where it fails:** large static panels on a plain background (nothing to blur → looks grey), text-heavy cards (contrast varies with what is behind).
- **Recipe:** blur 16–40px, background alpha 60–80%, 1px border at 6–10%, optional `saturate(150–180%)`; provide an opaque fallback for `prefers-reduced-transparency` and for browsers without `backdrop-filter`.
- **Desktop:** Mica for windows, Acrylic for flyouts (WinUI `MicaBackdrop`, `DesktopAcrylicBackdrop`); macOS `NSVisualEffectView` / SwiftUI `.background(.regularMaterial)`.

## 9. Keyboard-first UX

*(Screenshot `what-makes-a-ui-feel-sleek-patterns-and-recipes-03-files-app-command-palette-with-matched-text-and-ke.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://files.community/screenshots/home/feature-palette-dark.webp -->

> [!example]- Spec: Files command palette (dark)
> **What:** Command palette in a Windows file manager.
> **Layout:** Address bar becomes the input (typed "toggle"); command list with bold match and keycaps on the right; selected row has an accent bar.
> **Palette:** `#2C2C2C` list, `#303337` rows, `#60CDFF` accent (est.), `#6D797E` keycap borders.
> **Type:** Segoe UI Variable 14px; keycaps 12px.
> **Components:** Keycaps joined by "+", bold match, selection bar.
> **Why it works:** Search and shortcut-teaching in one place.
> **Rebuild:** List item = `TextBlock` with bold `Run` for the match + `ItemsControl` of 4px-radius bordered keycaps.

Source: [Files: homepage](https://files.community)

- **⌘K / Ctrl+K palette:** opens instantly, fuzzy search, groups (context actions first, then navigation, then settings), shortcuts on the right, Enter runs, Esc closes, remembers the last query. Libraries: `cmdk` (React), `kbar`; WinUI `AutoSuggestBox` in the title bar.
- **Single-key shortcuts** for top actions (C create, / search, E edit) when focus is not in a text field; `?` opens a shortcut sheet.
- **Print shortcuts** in buttons (Dub "Create link C"), menus (File Explorer), tooltips and palettes. Use `<kbd>` with `aria-keyshortcuts`.
- **Focus:** visible ring on every interactive element (`:focus-visible`, 2px accent, 2px offset); logical tab order; arrow keys inside lists, menus and grids.
- **Windows:** `KeyboardAccelerator` on commands, `AccessKey` for Alt navigation; macOS: standard menu shortcuts (⌘, for settings).

## 10. Loading, skeletons and feedback

- **Timing thresholds (classic response-time guidance):** under ~100ms feels instant (no indicator); 100ms–1s show subtle feedback (button spinner, disabled state); over ~1s show a skeleton or progress; over ~10s show progress with an estimate or let the user leave.
- **Skeletons in the real layout:** same card frame, grey bars where text goes, circles for avatars (Plane). Shimmer optional; use `animate-pulse` at low contrast (`#F4F4F5` light, `#1F1F1F`→`#262626` dark).
- **Optimistic updates:** apply the change immediately, roll back with a toast on failure.
- **Toasts:** top-right or bottom-right, 4–6s, pause on hover, include Undo for reversible deletes (Supabase-style confirmation for irreversible ones).
- **Empty states:** benefit sentence + one action (+ one alternative), in the frame where data will appear.

## 11. Micro-interactions

| Element | Interaction | Recipe |
|---|---|---|
| Button | Hover: 4–8% lighter/darker; press: `scale(.98)` 100ms | `active:scale-[.98] transition` |
| Primary button (marketing) | Inner top highlight + subtle bottom shade | `shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_1px_2px_rgba(0,0,0,.2)]` |
| Switch | Thumb slides 150ms; track colour 150ms | see code below |
| Copy button | Icon swaps to check for 1.5s | state + `aria-live="polite"` "Copied" |
| List row | Hover background, actions fade in on hover/focus | `opacity-0 group-hover:opacity-100 group-focus-within:opacity-100` |
| Input | Border to accent + 3px ring at 15–20% | `focus:ring-4 focus:ring-indigo-500/15` |
| Numbers | Animate counts only on first reveal; tabular digits | `tabular-nums` |
| Nav selection | Moving indicator (pill or bar) slides 200ms | shared layout animation (Motion `layoutId`) |

## 12. Icons and imagery

- One icon set, one stroke width (1.5px at 16–20px for Lucide/Heroicons outline; Fluent System Icons on Windows; SF Symbols on macOS).
- Icon sizes: 16px in dense UI, 20px default, 24px in nav rails and touch.
- Real product screenshots over stock illustrations; when illustrating, one consistent style (line art + one colour: Notion, Front).

## Sleek vs cheap

| Area | Sleek | Cheap |
|---|---|---|
| Colour | Neutrals + 1 accent; semantic colours only for status | Every section a different colour; gradients on buttons, cards and text |
| Backgrounds | `#FAFAFA`/`#0A0A0A`, warm off-white, one soft glow | Pure `#FFFFFF` + pure `#000000` text, busy patterns, stock photos |
| Borders | 1px at 6–10% contrast | 2px dark grey borders on everything |
| Shadows | Only on floating layers, soft and large-blur | Hard dark shadows on every card (`0 4px 8px rgba(0,0,0,.5)`) |
| Radius | 2–3 values by level, nested correctly | Random 3/5/10/20px, pills next to square cards |
| Type | 1 family, 6–8 sizes, tight display tracking, tabular numbers | 3+ fonts, centred everything, all-caps body, default tracking on 64px |
| Spacing | 4px grid, generous section gaps | Uneven gaps, cramped cards, content touching edges |
| Hierarchy | One primary button per view | Three equally loud buttons |
| Icons | One set, one stroke | Mixed filled/outline/emoji sets |
| Motion | 100–250ms ease-out, purposeful | 600ms+ bounces, parallax everywhere, no reduced-motion |
| Loading | Skeletons in layout, optimistic updates | Full-page spinner, layout jumps |
| Empty states | Benefit + action in context | "No data" in grey |
| Keyboard | ⌘K, shortcuts printed, focus rings | Mouse-only, `outline:none` |
| Copy | Short, literal, verbs on buttons ("Create project") | "Submit", "Click here", jargon |
| Dark mode | Tone ladder, desaturated accent | Inverted colours, pure black cards, neon text |

## Recipes

### CSS tokens (light + dark)
Not run — check before use.
```css
:root {
  --font-sans: "Inter", ui-sans-serif, system-ui, "Segoe UI Variable", "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, "Cascadia Code", monospace;
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-6: 24px; --space-8: 32px; --space-12: 48px;
  --radius-control: 6px; --radius-card: 10px; --radius-dialog: 14px;
  --bg: #FAFAFA; --panel: #FFFFFF; --subtle: #F4F4F5; --border: #E4E4E7; --border-strong: #D4D4D8;
  --text: #18181B; --text-2: #3F3F46; --muted: #71717A;
  --accent: #5E6AD2; --accent-fg: #FFFFFF; --accent-soft: rgb(94 106 210 / .12);
  --ok: #16A34A; --warn: #D97706; --danger: #DC2626;
  --shadow-pop: 0 8px 24px -4px rgb(0 0 0 / .12), 0 0 0 1px rgb(0 0 0 / .06);
  --shadow-dialog: 0 24px 48px -12px rgb(0 0 0 / .25), 0 0 0 1px rgb(0 0 0 / .06);
  --ease-out: cubic-bezier(0, 0, 0, 1); --ease-in: cubic-bezier(.4, 0, 1, 1);
  --dur-fast: 120ms; --dur-med: 200ms; --dur-slow: 300ms;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #0A0A0A; --panel: #141414; --subtle: #1C1C1C; --border: #262626; --border-strong: #333333;
    --text: #EDEDED; --text-2: #A1A1A1; --muted: #8F8F8F;
    --accent: #7C86FF; --accent-fg: #0A0A0A; --accent-soft: rgb(124 134 255 / .14);
    --shadow-pop: 0 8px 24px -4px rgb(0 0 0 / .5), 0 0 0 1px rgb(255 255 255 / .08);
    --shadow-dialog: 0 24px 48px -12px rgb(0 0 0 / .6), 0 0 0 1px rgb(255 255 255 / .08);
    color-scheme: dark;
  }
}
body { background: var(--bg); color: var(--text); font: 14px/1.5 var(--font-sans);
       -webkit-font-smoothing: antialiased; font-feature-settings: "cv11", "ss01"; }
h1, .display { letter-spacing: -0.02em; line-height: 1.1; }
.num { font-variant-numeric: tabular-nums; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.glass { background: color-mix(in srgb, var(--panel) 72%, transparent);
         backdrop-filter: blur(24px) saturate(160%); -webkit-backdrop-filter: blur(24px) saturate(160%);
         border: 1px solid var(--border); }
@supports not (backdrop-filter: blur(1px)) { .glass { background: var(--panel); } }
@media (prefers-reduced-transparency: reduce) { .glass { background: var(--panel); backdrop-filter: none; } }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition-duration: .01ms !important; animation-duration: .01ms !important; } }
```

### Tailwind CSS v4 theme
Not run — check before use (Tailwind v4 uses CSS-first `@theme`; see [[Tailwind CSS v4 and Component Libraries]]).
```css
@import "tailwindcss";
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
  --color-canvas: #FAFAFA; --color-panel: #FFFFFF; --color-line: #E4E4E7;
  --color-ink: #18181B; --color-muted: #71717A;
  --color-accent: #5E6AD2; --color-accent-soft: rgb(94 106 210 / .12);
  --radius-control: 6px; --radius-card: 10px; --radius-dialog: 14px;
  --shadow-pop: 0 8px 24px -4px rgb(0 0 0 / .12), 0 0 0 1px rgb(0 0 0 / .06);
  --ease-snappy: cubic-bezier(0, 0, 0, 1);
}
[data-theme="dark"] {
  --color-canvas: #0A0A0A; --color-panel: #141414; --color-line: #262626;
  --color-ink: #EDEDED; --color-muted: #8F8F8F; --color-accent: #7C86FF;
}
```
Usage: `<button class="h-8 rounded-control bg-accent px-3 text-sm font-medium text-white transition duration-150 ease-snappy hover:bg-accent/90 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">Create project</button>` and cards `rounded-card border border-line bg-panel`.

### Switch (accessible, 150ms)
Not run — check before use.
```html
<button role="switch" aria-checked="false" class="switch" onclick="this.setAttribute('aria-checked', this.getAttribute('aria-checked') !== 'true')">
  <span class="sr-only">Email alerts</span>
</button>
<style>
.switch{position:relative;width:36px;height:20px;border-radius:999px;background:var(--border-strong);transition:background var(--dur-fast) var(--ease-out)}
.switch::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:999px;background:#fff;box-shadow:0 1px 2px rgb(0 0 0/.2);transition:transform var(--dur-fast) var(--ease-out)}
.switch[aria-checked="true"]{background:var(--accent)}
.switch[aria-checked="true"]::after{transform:translateX(16px)}
</style>
```

### Skeleton row
Not run — check before use.
```html
<div class="flex items-center gap-3 rounded-card border border-line bg-panel p-3" aria-hidden="true">
  <div class="size-8 animate-pulse rounded-full bg-black/5 dark:bg-white/10"></div>
  <div class="flex-1 space-y-2">
    <div class="h-3 w-1/3 animate-pulse rounded bg-black/5 dark:bg-white/10"></div>
    <div class="h-3 w-2/3 animate-pulse rounded bg-black/5 dark:bg-white/10"></div>
  </div>
</div>
<span class="sr-only" role="status">Loading projects…</span>
```

### XAML resource dictionary (WinUI 3 / WPF)
Not run — check before use. WinUI already ships Fluent resources; override only what you need.
```xml
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <ResourceDictionary.ThemeDictionaries>
    <ResourceDictionary x:Key="Light">
      <Color x:Key="AppCanvasColor">#FAFAFA</Color>
      <Color x:Key="AppPanelColor">#FFFFFF</Color>
      <Color x:Key="AppLineColor">#E4E4E7</Color>
      <Color x:Key="AppMutedColor">#71717A</Color>
      <SolidColorBrush x:Key="AppPanelBrush" Color="{StaticResource AppPanelColor}"/>
      <SolidColorBrush x:Key="AppLineBrush" Color="{StaticResource AppLineColor}"/>
      <SolidColorBrush x:Key="AppMutedBrush" Color="{StaticResource AppMutedColor}"/>
    </ResourceDictionary>
    <ResourceDictionary x:Key="Dark">
      <Color x:Key="AppCanvasColor">#0A0A0A</Color>
      <Color x:Key="AppPanelColor">#141414</Color>
      <Color x:Key="AppLineColor">#262626</Color>
      <Color x:Key="AppMutedColor">#8F8F8F</Color>
      <SolidColorBrush x:Key="AppPanelBrush" Color="{StaticResource AppPanelColor}"/>
      <SolidColorBrush x:Key="AppLineBrush" Color="{StaticResource AppLineColor}"/>
      <SolidColorBrush x:Key="AppMutedBrush" Color="{StaticResource AppMutedColor}"/>
    </ResourceDictionary>
  </ResourceDictionary.ThemeDictionaries>

  <!-- Fluent geometry: 4px controls, 8px overlays -->
  <CornerRadius x:Key="ControlCornerRadius">4</CornerRadius>
  <CornerRadius x:Key="OverlayCornerRadius">8</CornerRadius>
  <Thickness x:Key="CardPadding">16,12,16,12</Thickness>
  <x:Double x:Key="CardSpacing">4</x:Double>

  <Style x:Key="AppCardStyle" TargetType="Border">
    <Setter Property="Background" Value="{ThemeResource CardBackgroundFillColorDefaultBrush}"/>
    <Setter Property="BorderBrush" Value="{ThemeResource CardStrokeColorDefaultBrush}"/>
    <Setter Property="BorderThickness" Value="1"/>
    <Setter Property="CornerRadius" Value="{StaticResource OverlayCornerRadius}"/>
    <Setter Property="Padding" Value="{StaticResource CardPadding}"/>
  </Style>
</ResourceDictionary>
```
WPF note: `ThemeDictionaries` is a WinUI/UWP feature; in WPF swap merged dictionaries at runtime (or use the .NET 9+ Fluent theme / WPF UI's `ApplicationThemeManager`). Fluent motion in XAML: `CubicBezierEase ControlPoint1="0,0" ControlPoint2="0,1"`, `Duration="0:0:0.167"`. More: [[Cookbook - WPF and WinUI UI Recipes]].

## Worked example
**Diagnose and fix a "cheap-looking" dashboard for an example habit-tracking web app.** Chosen because most real requests are "make this look better", not greenfield.

| Found | Rule broken | Fix |
|---|---|---|
| 5 brand colours on cards | §3 one accent | Cards neutral; keep green only for "streak kept", red for "missed" |
| `box-shadow:0 4px 10px rgba(0,0,0,.4)` on every card | §4 | 1px `#E4E4E7` border, no shadow; shadow only on the add-habit popover |
| Radii 4/12/20px mixed | §5 | Controls 6px, cards 10px, dialog 14px |
| Headline 40px Poppins, body Roboto, numbers Lobster | §2 | Inter everywhere; H1 24px/600/-0.02em; numbers `tabular-nums` |
| Gaps 10/15/22px | §1 | 8/16/24 on the 4px grid |
| 3 filled buttons in header | hierarchy | "New habit" filled; "Export" ghost; "Settings" icon button |
| Full-page spinner on load | §10 | Skeleton cards in the grid |
| No keyboard support | §9 | `N` new habit, `⌘K` palette, visible focus rings |
| Bounce animation 700ms on check | §7 | 150ms scale 0.9→1 + colour fill; none under reduced motion |

Result: same content and features, but the page reads as calm and expensive, because almost everything now follows one system.

## Checklist
- [ ] All spacing on the 4px scale; section gaps larger than in-card gaps.
- [ ] ≤ 2 font families; ≤ 8 sizes; tight tracking on ≥ 32px text; tabular numbers.
- [ ] Neutral ramp + one accent; semantic colours only for status; contrast checked (4.5:1 text, 3:1 UI).
- [ ] Dark mode uses a tone ladder, not inverted colours.
- [ ] 1px subtle borders; shadows only on floating layers.
- [ ] 2–3 radii; nested radii correct.
- [ ] One primary button per view.
- [ ] Motion 100–250ms (Windows 167/250/333ms); reduced-motion honoured.
- [ ] Glass only on transient/sticky surfaces with opaque fallback.
- [ ] ⌘K / Ctrl+K palette or at least search; shortcuts printed; focus rings visible.
- [ ] Skeletons in layout; optimistic updates; toasts with undo.
- [ ] Empty states with benefit + action.

## FAQ
**What single change helps most?** Remove colour. Make everything neutral, then add the accent back only on the primary action and selection.

**Inter or system fonts?** Web apps: Inter or Geist are safe. Native desktop: system fonts (Segoe UI Variable, SF Pro).

**How do I pick an accent?** From the brand; then test white text on it at 4.5:1. If it fails (light greens, yellows), use dark text on the accent (Supabase does).

**Are gradients cheap?** Not when limited to one phrase, one glow or one hero background. They look cheap on buttons, cards and body text all at once.

**Should every card have a shadow?** No. Flat cards with 1px borders; shadows for menus, dialogs and toasts.

**How long should a hover transition be?** 100–150ms. Longer feels laggy.

**Do I need a design system library?** No, but you need tokens. Start with the CSS/Tailwind/XAML tokens above or the [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].

## Pitfalls
- **"Sleek" mistaken for "low contrast".** Muted text still needs 4.5:1. Fix: check every grey against its background.
- **Glass on everything.** Fix: only transient or sticky surfaces.
- **Copying a dark palette into light mode by inverting.** Fix: design both ramps separately.
- **Motion added last and everywhere.** Fix: pick 3 durations and 2 easings, apply consistently.
- **Shortcuts that fire while typing.** Fix: ignore single-key shortcuts when focus is in an input or contenteditable.
- **Skeletons that do not match the final layout** cause layout shift. Fix: same dimensions as real content.
- **Hiding focus outlines for looks.** Fix: `:focus-visible` rings that match the accent.

## Unverified / changes fast
- Windows radius and motion numbers were read from Microsoft Learn on 2026-11-30; other web timings and shadow values are common-practice defaults distilled from the references, not standards.
- macOS radii marked "(est.)".
- `prefers-reduced-transparency` works in Chromium browsers only; caniuse listed Firefox and Safari as unsupported on 2026-12-01. Keep the opaque fallback for `backdrop-filter` regardless.
- Tailwind v4 `@theme` / `@custom-variant` syntax: confirm against current Tailwind docs before use.
- The 100ms / 1s / 10s response-time thresholds are long-standing usability guidance (Nielsen Norman Group), not a formal standard.

## Real-world references
- Microsoft Learn Windows design (Geometry, Materials, Layering, Motion, Typography, Color): https://learn.microsoft.com/en-us/windows/apps/design/ (checked 2026-11-30).
- Apple Human Interface Guidelines (Materials, Typography, Motion): https://developer.apple.com/design/human-interface-guidelines/ (checked 2026-11-30).
- WCAG 2.2 contrast and focus: https://www.w3.org/TR/WCAG22/ (checked 2026-11-30).
- Open-source UIs to study: Plane, Cal.com, Dub, Supabase Studio (web); WinUI Gallery, Files, DevToys (Windows); Ice, Stats (macOS).
- Component libraries that encode many of these rules: shadcn/ui, Radix Primitives, React Aria (web); CommunityToolkit SettingsControls, WPF UI (XAML). See [[Tailwind CSS v4 and Component Libraries]].

## Sources
- The three image notes linked at the top (screens checked 2026-11-30) — patterns and hex values.
- Microsoft Learn Geometry page — 8px top-level / 4px in-page radius (checked 2026-11-30).
- Microsoft Learn Motion page — 167/250/333ms, 83ms fade, cubic-bezier curves (checked 2026-11-30).
- Microsoft Learn Mica and Acrylic pages — when to use each material (checked 2026-11-30).

## Related
- [[UI References MOC]] · [[Sleek SaaS and Web App UI References]] · [[Sleek Landing Page and Marketing Site References]] · [[Sleek Desktop App UI References]]
- [[Visual Design Fundamentals]] · [[Design Systems and Tokens]] · [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] · [[Motion and Micro-interactions]]
- [[Dark Mode, Glass and Neon Styles Done Right]] · [[Modern Windows Look and Fluent Design]] · [[Accessibility Checklist]] · [[UI Trends 2025-2026]] · [[UI Patterns That Keep Users]]
