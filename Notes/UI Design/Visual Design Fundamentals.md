---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, fundamentals]
source: claude-chat
cssclasses: [sec-uidesign]
type: reference
summary: "Buildable rules for hierarchy, 4/8 pt spacing, layout grids, type scales (web, Windows 11, Material 3, iOS), OKLCH colour ramps, contrast pairs, elevation, radius and icon sizing, with exact numbers."
use-when: ["starting the look of any new app, site, tool or game menu", "picking spacing, type sizes and colours before writing UI code", "a screen looks messy and you need to know why", "checking that colour pairs pass contrast"]
stack: [css, tailwind, wpf, winui, swiftui, compose]
level: beginner
verified: 2026-11-27
---

# Visual Design Fundamentals

The core craft rules that apply to every screen, whether it is an app settings page, a tray popup or a game pause menu. This note gives the numbers; [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] turns them into paste-ready code.

> [!summary] TL;DR
> - Hierarchy comes from **size, weight, spacing and contrast first, colour last**. One primary action per view.
> - Spacing: a **4 px base, 8 px rhythm** scale `0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96`. Inside a group < between groups.
> - Type: body **16 px web / 14 px Windows / 17 pt iOS / 14 sp M3 body-medium**, line height **1.4–1.6** for body and **1.1–1.25** for headings, 45–80 characters per line.
> - Colour: build **11-step OKLCH ramps (50–950)**, pick semantic roles from them, and pair every surface with an "on" colour. Text **4.5:1**, large text and UI parts **3:1**.
> - Elevation: light mode uses shadows, dark mode uses **lighter surfaces** (plus a faint border). Radius 4/8/12/16 with nested radius = outer − padding.
> - Icons: 16/20/24 px grid, 1.5–2 px stroke, always with a label or accessible name.

## Use this note when
- You are about to build a UI and need defaults for spacing, type, colour, radius and shadows.
- A design "feels off" and you want a checklist of the usual causes (inconsistent spacing, too many sizes, weak contrast).
- Read instead: [[Design Systems and Tokens]] for how to organise these values, [[Component State Matrix]] for hover/pressed/focus details, [[Dark Mode, Glass and Neon Styles Done Right]] for dark and gaming looks, [[App Layout Patterns - Dashboards, Settings and Tray Popups]] for whole-screen layouts, [[Game UI Types and HUD Design]] for HUDs.

## 1. Visual hierarchy

- **Order by importance.** People scan top-to-bottom and leading-to-trailing (left-to-right in LTR languages), so the most important item goes near the top/leading edge (Apple HIG Layout).
- **Levers for emphasis** (strongest first): size, weight, colour/contrast, position, whitespace. Use one or two per element, not all of them.
- **Design in greyscale first, add colour last.** That forces hierarchy to come from spacing, size and contrast instead of colour (a Refactoring UI tip, via secondary summaries).
- **De-emphasise instead of over-emphasising.** To make primary text stand out, mute the secondary text (lighter grey, smaller) instead of making the primary text huge.
- **One primary action per view.** Secondary actions get less prominent styles (outline, tonal or text buttons). Destructive actions get the danger colour only at the moment of confirmation, not everywhere.
- **Progressive disclosure.** Hide rarely used options behind menus, expanders or nested views (Apple HIG). Windows 11 Settings uses expandable cards for this.
- **Separate controls from content.** Apple's 2025+ approach puts controls on a floating Liquid Glass layer above content (see [[Platform Design Languages]]).

**Three text levels are usually enough.** Primary (full-contrast text colour), secondary (muted, about 60–70 % of the way to the background but still ≥ 4.5:1), and disabled/placeholder (exempt from contrast rules, but keep it ≥ 3:1 if users need to read it).

**Squint / blur test.** Blur a screenshot by about 8 px (or squint). You should still see one clear focal point, 2–4 groups and the primary button. If everything melts into one grey block, hierarchy is too flat.

## 2. Spacing and the 4/8 pt grid

- Use a **constrained spacing scale**, not arbitrary values. The common base is **8 pt**, with a **4 pt half-step** for small internal details (icon gaps, chip padding, badge offsets).
- Why 8: it divides cleanly at 1×/1.5×/2×/3× densities, matches Material's density units and cuts down on decisions. It's a convention, not a law. Images and line heights can sit off-grid as long as the surrounding spacing stays on it.
- **Proximity = relationship.** Space inside a group should be clearly smaller than the space between groups (Law of Proximity, see [[Laws of UX]]). A good rule is **at least 2× more space between groups than inside them**.
- Start with too much whitespace and remove it, not the other way round.
- Tailwind's default spacing unit is `0.25rem` (4 px), so `p-2` = 8 px and `p-4` = 16 px.

### Spacing scale (copy this)

| Token | px | rem | Typical use |
|---|---|---|---|
| `space-0` | 0 | 0 | Reset |
| `space-1` | 4 | 0.25 | Icon-to-label gap, badge offset |
| `space-2` | 8 | 0.5 | Gap between related controls, chip padding |
| `space-3` | 12 | 0.75 | Button horizontal padding (small), list item vertical padding |
| `space-4` | 16 | 1 | Card padding (compact), form field gap, mobile page margin |
| `space-5` | 20 | 1.25 | Button horizontal padding (large) |
| `space-6` | 24 | 1.5 | Card padding (comfortable), section gap inside a card |
| `space-8` | 32 | 2 | Gap between sections, desktop page margin |
| `space-10` | 40 | 2.5 | Large section gap |
| `space-12` | 48 | 3 | Page section separation |
| `space-16` | 64 | 4 | Hero/landing spacing |
| `space-20` | 80 | 5 | Landing page section padding |
| `space-24` | 96 | 6 | Very large hero padding |

### Component sizing defaults

| Thing | Compact (desktop/dense) | Default | Touch |
|---|---|---|---|
| Control height (button, input, select) | 28–32 px | 32–36 px (Windows 11 buttons are 32 px) | 44–48 px |
| Icon button | 28×28 px | 32×32 px | 44×44 pt / 48×48 dp |
| List row | 32 px | 40 px (Windows 11 nav item 36–40 px, unverified exact) | 48–56 px |
| Card padding | 12–16 px | 16–24 px | 16 px |
| Page margin | 16–24 px | 24–32 px | 16 px phone, 24 px tablet |
| Gap in a form | 12 px | 16 px | 16–24 px |

### Layout grid

- **Web/desktop:** 12-column grid, gutter 16 px (compact) or 24 px (wide), max content width **1200–1440 px** for apps and **65–75ch** for reading columns.
- **Mobile:** 4 columns, 16 px margins and 16 px gutters (Material compact).
- **Tablet:** 8 columns, 24 px margins.
- **Material 3 window classes** (compact < 600 dp, medium 600–839, expanded 840–1199, large 1200–1599, extra-large ≥ 1600) decide when to change navigation, see [[Mobile Layout and Navigation]].
- **Tailwind v4 breakpoints:** `sm` 40rem (640 px), `md` 48rem (768 px), `lg` 64rem (1024 px), `xl` 80rem (1280 px), `2xl` 96rem (1536 px) (Tailwind docs, checked 2026-11).

## 3. Typography

- **Hand-pick a type scale.** A strict modular scale (base × ratio) gives too few useful sizes and fractional pixels for UI work (Refactoring UI, via secondary summaries). Example app scale: `12, 14, 16, 18, 20, 24, 30, 36, 48, 60`.
- **Limit sizes:** about 2–3 text sizes per component and 5–7 across the whole product. Two weights (400 and 600) cover most UI; add 700 only for display text.
- **Body text defaults (Apple HIG):** iOS 17 pt (min 11), macOS 13 pt (min 10), tvOS 29 pt (min 23), visionOS 17 pt (min 12), watchOS 16 pt (min 12). On the web, 16 px is the usual body default.
- **Line height:** around 1.4–1.6 for body text, tighter (1.1–1.25) for big headings. Line height goes down as size goes up. Snap line heights to the 4 px grid (16/20/24/28/32…).
- **Line length:** about 45–80 characters. Xbox XAG 101 caps it at 80, or 40 for CJK. Windows guidance says 50–60 characters per line and never more than 60 for body copy.
- **Letter spacing:** slightly negative (−0.01 to −0.02 em) on large display text, 0 for body, slightly positive (+0.02 to +0.05 em) for small caps labels.
- Left-align body text. Centre only short blocks of 2–3 lines (Windows: centre only in rare cases such as text under icons).
- Thin weights need larger sizes to stay legible (Apple HIG). Windows sets minimums of **12 px Regular** and **14 px Semibold**.
- Let text scale: support Dynamic Type or OS font scaling up to **200 %** (Apple HIG, WCAG 1.4.4).
- Use **tabular (monospaced) numerals** for anything that updates or lines up in columns: FPS counters, prices, timers, stats (`font-variant-numeric: tabular-nums`).
- Fonts and licences live in [[Fonts & Typography]].

### Web app type scale (16 px root)

| Token | px | rem | Line height | Weight | Use |
|---|---|---|---|---|---|
| `text-xs` | 12 | 0.75 | 16 px (1.33) | 400/500 | Captions, badges, timestamps |
| `text-sm` | 14 | 0.875 | 20 px (1.43) | 400 | Secondary text, dense tables, labels |
| `text-base` | 16 | 1 | 24 px (1.5) | 400 | Body |
| `text-lg` | 18 | 1.125 | 28 px (1.56) | 400/500 | Lead paragraph, card titles |
| `text-xl` | 20 | 1.25 | 28 px (1.4) | 600 | Section titles |
| `text-2xl` | 24 | 1.5 | 32 px (1.33) | 600 | Page titles in apps |
| `text-3xl` | 30 | 1.875 | 36 px (1.2) | 600/700 | Dashboard headline numbers |
| `text-4xl` | 36 | 2.25 | 40 px (1.11) | 700 | Marketing H2 |
| `text-5xl` | 48 | 3 | 48 px (1.0) | 700 | Hero |
| `text-6xl` | 60 | 3.75 | 60 px (1.0) | 700/800 | Big hero / game title |

These match Tailwind's default `--text-*` sizes.

### Windows 11 type ramp (Segoe UI Variable, effective pixels)

| Style (XAML resource) | Size / line height | Weight |
|---|---|---|
| Caption (`CaptionTextBlockStyle`) | 12 / 16 | Regular ("Small" optical size) |
| Body (`BodyTextBlockStyle`) | 14 / 20 | Regular |
| Body Strong (`BodyStrongTextBlockStyle`) | 14 / 20 | Semibold |
| Body Large | 18 / 24 | Regular |
| Subtitle (`SubtitleTextBlockStyle`) | 20 / 28 | Semibold ("Display" optical size) |
| Title (`TitleTextBlockStyle`) | 28 / 36 | Semibold |
| Title Large (`TitleLargeTextBlockStyle`) | 40 / 52 | Semibold |
| Display (`DisplayTextBlockStyle`) | 68 / 92 | Semibold |

Windows rules: sentence case everywhere, Semibold instead of Bold, no italics in the ramp, Segoe UI Variable has `wght` 100–700 and automatic `opsz` (Microsoft Learn, checked 2026-11). The full Windows look is in [[Modern Windows Look and Fluent Design]].

### Material 3 type scale (Roboto / Roboto Flex)

| Role | Size / line height | Weight | Tracking |
|---|---|---|---|
| Display L / M / S | 57/64, 45/52, 36/44 | 400 | −0.25 px, 0, 0 |
| Headline L / M / S | 32/40, 28/36, 24/32 | 400 | 0 |
| Title L / M / S | 22/28, 16/24, 14/20 | 400, 500, 500 | 0, 0.15, 0.1 px |
| Body L / M / S | 16/24, 14/20, 12/16 | 400 | 0.5, 0.25, 0.4 px |
| Label L / M / S | 14/20, 12/16, 11/16 | 500 | 0.1, 0.5, 0.5 px |

Tokens look like `--md-sys-typescale-body-medium-size` (Material Web token file, checked 2026-11). M3 Expressive adds "emphasized" variants with heavier weights.

### iOS Dynamic Type (default "Large" size)

| Style | Size / leading (pt) | Weight |
|---|---|---|
| Large Title | 34 / 41 | Regular |
| Title 1 | 28 / 34 | Regular |
| Title 2 | 22 / 28 | Regular |
| Title 3 | 20 / 25 | Regular |
| Headline | 17 / 22 | Semibold |
| Body | 17 / 22 | Regular |
| Callout | 16 / 21 | Regular |
| Subheadline | 15 / 20 | Regular |
| Footnote | 13 / 18 | Regular |
| Caption 1 | 12 / 16 | Regular |
| Caption 2 | 11 / 13 | Regular |

(The HIG page renders with JavaScript and could not be re-read on 2026-11-27. These are the long-standing published values, so treat them as **unverified for iOS 27**.)

## 4. Colour systems and contrast

- **Build palettes as ramps.** Each hue gets 9–11 shades (50–950). Pick semantic roles from the ramps: primary, surface, on-surface, error, success, warning, outline.
- **Pair every surface with an "on" colour.** Material uses `primary` / `on-primary`, shadcn/ui uses `primary` / `primary-foreground`. Contrast is then guaranteed per pair (see [[Design Systems and Tokens]]).
- **Contrast minimums (WCAG 2.2 AA):** body text **4.5:1**, large text (24 px regular, or 18.66 px / 14 pt bold) **3:1**, and UI components or meaningful graphics **3:1** (WCAG 1.4.11). AAA is 7:1 for text (4.5:1 for large).
- Apple's Accessibility Inspector uses WCAG AA values: up to 17 pt needs 4.5:1, 18 pt+ or bold needs 3:1. Check both light and dark appearances.
- **Never rely on colour alone.** Add an icon, shape, label or pattern too, because red/green and blue/orange pairs fail for colour-blind users (Apple HIG).
- Prefer system/semantic colours, which adapt to dark mode and Increase Contrast automatically.
- Use one accent colour for interactive elements. Too many accents dilute the Von Restorff effect (see [[Laws of UX]]).
- Modern palettes are often written in **OKLCH**, which makes lightness steps perceptually even. shadcn/ui and Tailwind v4 use it.

### Building an OKLCH ramp (method)

1. Pick a hue angle `h` (e.g. 268 for indigo, 150 for green, 25 for red, 70 for amber).
2. Use fixed lightness steps for every hue so all ramps line up: 50 = 0.985, 100 = 0.967, 200 = 0.925, 300 = 0.869, 400 = 0.78, 500 = 0.68, 600 = 0.58, 700 = 0.50, 800 = 0.43, 900 = 0.37, 950 = 0.28.
3. Chroma peaks in the middle (500–600) and tapers at both ends (about 8 % of max at 50, 50 % at 950). Reduce chroma until the colour fits the sRGB gamut.
4. Because lightness is aligned, **the same step number gives similar contrast across hues**: step 700 on white is about 5.6–6.7:1 for every hue, step 600 is about 4–4.9:1 (borderline), step 400 on near-black is about 9–10:1.
5. Neutrals: same lightness steps, chroma 0.005–0.012 toward the brand hue (a "tinted grey" looks more designed than pure grey).

Example ramp computed with this method (indigo, h = 268). Values were computed with the OKLCH→sRGB formulas on 2026-11-27:

| Step | OKLCH | Hex | vs white | vs `#0B0D12` |
|---|---|---|---|---|
| 100 | `oklch(0.967 0.014 268)` | `#F0F4FE` | 1.1 | 17.7 |
| 300 | `oklch(0.869 0.063 268)` | `#C2D3FF` | 1.5 | 13.0 |
| 400 | `oklch(0.78 0.11 268)` | `#99B5FE` | 2.0 | **9.6** |
| 500 | `oklch(0.68 0.166 268)` | `#6C91FE` | 2.95 | 6.6 |
| 600 | `oklch(0.58 0.21 268)` | `#466BF4` | 4.5 (borderline) | 4.3 |
| 700 | `oklch(0.50 0.193 268)` | `#3654CF` | **6.3** | 3.1 |
| 900 | `oklch(0.37 0.137 268)` | `#223687` | 10.8 | 1.8 |

Rule that falls out of this: **light mode primary = step 700 with white text; dark mode primary = step 400 with near-black text.** The full multi-hue palette is in [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].

### Known contrast pairs (computed 2026-11-27)

| Foreground | Background | Ratio | Verdict |
|---|---|---|---|
| `#767676` | `#FFFFFF` | 4.54 | Lightest grey that passes AA body text on white |
| `#595959` | `#FFFFFF` | 7.0 | Lightest grey for AAA |
| `#949494` | `#FFFFFF` | 3.03 | Only OK for large text / borders |
| `#6B7280` (Tailwind gray-500) | `#FFFFFF` | 4.83 | Passes AA |
| `#9CA3AF` (Tailwind gray-400) | `#FFFFFF` | 2.54 | **Fails** — common mistake for placeholder/secondary text |
| `#FFFFFF` | `#0078D4` (Windows default accent) | 4.53 | Just passes AA |
| `#FFFFFF` | `#58CC02` (Duolingo-style green) | 2.09 | **Fails** — use dark text or darker green |
| `#000000` | `#58CC02` | 10.05 | Passes |
| `#FFFFFF` | `#FFD700` (gold) | 1.4 | **Fails badly** — gold needs dark text |
| `#FFFFFF` | `#E53935` (Material red 600) | 4.23 | Fails body text, OK for large text |
| `#FFFFFF` | `#2E7D32` (Material green 800) | 5.13 | Passes |
| `#B3B3B3` | `#121212` | 8.93 | Good muted text on dark |

## 5. Elevation, borders and radius

**Elevation tells people what is on top.** Use 4–6 levels, never more.

| Level | Use | Light mode recipe (CSS) | Dark mode recipe |
|---|---|---|---|
| 0 | Page background | none | base surface |
| 1 | Cards, list containers | `0 1px 2px rgb(0 0 0 / 0.06), 0 1px 3px rgb(0 0 0 / 0.10)` | surface +1 step lighter, 1 px border `rgb(255 255 255 / 0.06)` |
| 2 | Raised cards, sticky headers, dropdowns | `0 4px 6px -1px rgb(0 0 0 / 0.10), 0 2px 4px -2px rgb(0 0 0 / 0.10)` | +2 steps, border 0.08 |
| 3 | Popovers, menus, tray flyouts | `0 10px 15px -3px rgb(0 0 0 / 0.10), 0 4px 6px -4px rgb(0 0 0 / 0.10)` | +3 steps, shadow `0 8px 24px rgb(0 0 0 / 0.5)` |
| 4 | Dialogs, sheets | `0 20px 25px -5px rgb(0 0 0 / 0.10), 0 8px 10px -6px rgb(0 0 0 / 0.10)` | +4 steps + scrim `rgb(0 0 0 / 0.6)` |
| 5 | Toasts, drag ghost | `0 25px 50px -12px rgb(0 0 0 / 0.25)` | +4 steps, strong shadow |

(The light recipes are Tailwind v4's default `--shadow-xs/sm/md/lg/xl/2xl` values, checked 2026-11.)

- **Fluent 2** uses a two-layer shadow (a soft ambient layer + a directional key layer) named by blur: `shadow2`, `shadow4`, `shadow8`, `shadow16`, `shadow28`, `shadow64`. Cards use 2–4, flyouts and tooltips 8–16, side panels 28, dialogs 64 (Fluent 2 Elevation page). Exact pixel values are in [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].
- **Material 3** uses tonal elevation: levels 0/1/2/3/4/5 = 0/1/3/6/8/12 dp, and in M3 higher surfaces get *surface-container* roles (lowest → highest) instead of relying on shadows (from memory of the M3 spec, **unverified** for 2026).
- **Borders:** decorative dividers can be faint (1.2–1.5:1). **Borders that define a control** (text input, checkbox, toggle track) must be **≥ 3:1** against the background (WCAG 1.4.11).
- **Radius scale:** `2, 4, 8, 12, 16, 24, full`. Windows 11: 4 px controls, 8 px windows/flyouts/cards. M3 shape scale: 0, 4, 8, 12, 16, 28 px, full (plus larger "increased" steps in M3 Expressive, unverified exact). shadcn/ui derives all radii from `--radius: 0.625rem` (10 px).
- **Nested radius rule:** inner radius = outer radius − padding. A 16 px card with 8 px padding holds children with 8 px corners. Same radius inside and out looks "off".

## 6. Icons

- **Sizes:** 16 px (dense desktop, menus, tray context menus), 20 px (Windows default, Fluent), 24 px (Material, web default), 28–32 px (touch toolbar), 48 px+ (empty states). Windows tray and title-bar icons render at **16 px at 100 % scale** (20 px at 125 %, 24 px at 150 %, 32 px at 200 %).
- **Stroke:** 1.5 px at 20–24 px for a modern look (Lucide, Fluent regular use ~1.5), 2 px for bolder UIs. Never mix stroke widths in one toolbar.
- **One family only.** Mixing Material Symbols with Lucide is visible. Libraries are listed in [[Icon Libraries]]; drawing your own set (grids, keylines, export pipeline) is in [[Icon Systems - Building a Custom Icon Set]].
- **Filled vs outlined:** use filled for the selected state of a tab/nav item and outlined for unselected (Material, Fluent and iOS tab bars all do this).
- **Material Symbols** is a variable font: `FILL` 0–1, `wght` 100–700, `GRAD` −50–200, `opsz` 20–48. Use `GRAD -25` for light icons on dark backgrounds to reduce glare (Google Fonts docs, checked 2026-11).
- **Optical alignment:** centre icons optically, not mathematically. Play triangles need nudging 1–2 px right.
- **Accessible name:** icon-only buttons need `aria-label` / `AutomationProperties.Name` and a tooltip on desktop.
- **Colour:** icons that carry meaning need **3:1** contrast (WCAG 1.4.11).

## 7. Consistency

- **Internal consistency:** the same component looks and behaves the same everywhere, which is why you need a design system.
- **External consistency:** follow platform conventions (Jakob's Law, NN/g heuristic 4 "Consistency and standards").
- Keep functionality the same when layout changes size. Only the amount of visible functionality should change (Apple HIG size classes).

## 8. Affordance and signifiers

- An element should **look like what it does**: buttons look pressable, fields look typeable, draggable things have grips. Hodent's game version of this is "form follows function".
- Interactive things need a distinct style (colour, shape, underline). Don't style non-interactive text like links.
- Disabled is not the same as hidden. Showing an action as unavailable (greyed out), with a reason, teaches more than hiding it. Apple says don't hide or disable tab bar items. Instead, explain empty states.
- Cursor signifiers on desktop web: `cursor: pointer` on links and clickable cards; native desktop apps (Windows) traditionally keep the arrow cursor on buttons.

## 9. Feedback and system status

- **Every input gets an immediate response.** Show a press state within about 100 ms, show progress for anything over about 1 s, and confirm when an action completes (NN/g heuristic 1 "Visibility of system status").
- Doherty Threshold: keep interaction responses under about **400 ms** (see [[Laws of UX]]).
- Use multiple channels: visual, plus sound and haptics where available. Don't use audio alone (Apple HIG).
- Error messages should say in plain language what went wrong and how to fix it (NN/g heuristic 9).
- Support undo instead of piling on confirmations. Confirm only destructive or irreversible actions (NN/g heuristics 3 and 5).
- Motion is part of feedback, see [[Motion and Micro-interactions]]. All states are listed in [[Component State Matrix]].

## NN/g's 10 usability heuristics (quick reference)

| No. | Heuristic | One-line use |
|---|---|---|
| 1 | Visibility of system status | Always show what's happening |
| 2 | Match with the real world | Users' words, not internal jargon |
| 3 | User control and freedom | Clear exits, undo/redo |
| 4 | Consistency and standards | Follow conventions |
| 5 | Error prevention | Constraints, good defaults, confirmations |
| 6 | Recognition over recall | Make options visible |
| 7 | Flexibility and efficiency | Shortcuts for experts |
| 8 | Aesthetic and minimalist design | Cut what competes with essentials |
| 9 | Help users recover from errors | Plain-language messages with a fix |
| 10 | Help and documentation | Searchable, task-focused, in context |

## Decision guide

| If… | Then… |
|---|---|
| Building a Windows desktop utility | Windows ramp (14 px body), 4/8 px radius, Fluent shadows, Segoe UI Variable. See [[Modern Windows Look and Fluent Design]] |
| Building a web app / SaaS dashboard | 16 px body (14 px in dense tables), Tailwind scale, 8–10 px radius, Inter or system font |
| Building an Android app | M3 type roles, 4 dp grid, 48 dp targets, tonal surfaces |
| Building an iOS app | Dynamic Type text styles, 44 pt targets, system colours |
| Building a game menu | Bigger everything: 18 px min at 1080p PC, 26 px console, bold weights, outlines on text over scenes. See [[Game Input and Readability]] |
| Two elements compete | Mute one (lighter colour, smaller) instead of enlarging the other |
| Unsure about spacing | Use the next bigger step on the scale |

## Code

Not run — check before use.
```css
/* Minimal foundation: spacing, type, radius, elevation as CSS custom properties */
:root {
  --space-1: 0.25rem; --space-2: 0.5rem; --space-3: 0.75rem; --space-4: 1rem;
  --space-6: 1.5rem;  --space-8: 2rem;   --space-12: 3rem;   --space-16: 4rem;

  --font-sans: "Inter", "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif;
  --text-sm: 0.875rem; --leading-sm: 1.25rem;
  --text-base: 1rem;   --leading-base: 1.5rem;
  --text-xl: 1.25rem;  --leading-xl: 1.75rem;
  --text-2xl: 1.5rem;  --leading-2xl: 2rem;

  --radius-sm: 4px; --radius-md: 8px; --radius-lg: 12px; --radius-xl: 16px;

  --shadow-1: 0 1px 2px rgb(0 0 0 / 0.06), 0 1px 3px rgb(0 0 0 / 0.10);
  --shadow-3: 0 10px 15px -3px rgb(0 0 0 / 0.10), 0 4px 6px -4px rgb(0 0 0 / 0.10);
}
body { font: var(--text-base)/var(--leading-base) var(--font-sans); }
.stat { font-variant-numeric: tabular-nums; }
.card { padding: var(--space-6); border-radius: var(--radius-xl); box-shadow: var(--shadow-1); }
.card > .inner { border-radius: calc(var(--radius-xl) - var(--space-2)); } /* nested radius */
```

## Worked example

**Laying out a clipboard-history tool's landing-page hero (web) and its main window (Windows) from first principles — same brand, each platform's type scale.**

### A. Landing page hero, 1440 px viewport (and 375 px phone)

Step 1 — **one job:** "Download the free app". Everything else is secondary.

Step 2 — **grid:** 12 columns, max content width 1200 px, gutter 24 px, side margin 120 px (≥ 1440) / 16 px (phone). Hero copy spans columns 1–6, product shot 7–12; on phones stacked, copy first.

Step 3 — **type** (web scale above, display sizes added):

| Element | Desktop | Phone | Weight / colour |
|---|---|---|---|
| Eyebrow | 14/20, letter-spacing 0.08em, uppercase | 12/16 | 600, cyan `#03EDF7` |
| H1 | 60/60 (`text-6xl`), max 14 words, max-width 12ch-ish (≈ 560 px) | 36/40 (`text-4xl`) | 800, `#FAFAFB` |
| Sub-head | 20/28 (`text-xl` size, regular weight), max 56ch | 18/28 | 400, `#B4B7BE` (9.3:1 on `#0F1217`, higher on `#0A0D13`) |
| CTA label | 16/24 | 16/24 | 700, `#0A0D13` on cyan |
| Trust line | 14/20 | 14/20 | 400, `#9498A0` (6.5:1) — "Free · Windows 10 and 11 · 4 MB" |

Step 4 — **spacing** (scale only): eyebrow → H1 16; H1 → sub-head 24; sub-head → CTAs 32; CTAs → trust line 16; hero top padding 96 (phone 48), bottom 80 (phone 48). Two CTAs 12 apart.

Step 5 — **hierarchy check (blur test):** only the H1 and the cyan button survive a 10 px blur. The secondary "See how it works" button is a 1 px `#23272C` outline — it must disappear in the blur.

Step 6 — **colour:** base `#0A0D13`, one violet glow behind the product shot, cyan used **only** on the eyebrow and the primary CTA (Von Restorff: one accent element of size). Contrast: `#0A0D13` text on `#03EDF7` ≈ 13:1.

Step 7 — **elevation and radius:** product screenshot radius 16 with 1 px `rgb(255 255 255 / 0.1)` border; no drop shadow on dark (use a faint cyan glow at 0.12 instead); buttons radius 12; nested screenshot frame radius 16 − padding 8 = 8 inside.

Not run — check before use.
```css
.hero { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 24px;
        max-width: 1200px; margin-inline: auto; padding: 96px 16px 80px; }
.hero .copy { grid-column: 1 / span 6; align-self: center; }
.hero .shot { grid-column: 7 / span 6; border-radius: 16px; border: 1px solid rgb(255 255 255 / 0.1);
              box-shadow: 0 24px 80px rgb(3 237 247 / 0.12); }
.hero .eyebrow { font: 600 14px/20px var(--font-sans); letter-spacing: .08em; text-transform: uppercase; color: #03EDF7; }
.hero h1 { font: 800 60px/60px var(--font-sans); letter-spacing: -0.02em; color: #FAFAFB; margin: 16px 0 24px; max-width: 560px; }
.hero .sub { font: 400 20px/28px var(--font-sans); color: #B4B7BE; max-width: 56ch; margin: 0 0 32px; }
.hero .ctas { display: flex; gap: 12px; flex-wrap: wrap; }
.hero .trust { font: 400 14px/20px var(--font-sans); color: #9498A0; margin-top: 16px; }
@media (max-width: 767px) {
  .hero { padding-block: 48px; }
  .hero .copy, .hero .shot { grid-column: 1 / -1; }
  .hero .shot { margin-top: 40px; }
  .hero h1 { font-size: 36px; line-height: 40px; }
  .hero .sub { font-size: 18px; }
}
```

### B. Clipboard-history main window, 1100 × 720 (Windows type ramp, not the web one)

| Decision | Value | Rule it follows |
|---|---|---|
| Page title "Home" | Title 28/36 Semibold | Windows ramp; no Bold |
| Card title "Today" | Body Strong 14/20 | Group headers are small and strong, not big |
| Hero number "128 clips" | Title Large 40/52 Semibold, tabular | The one number that matters is the biggest thing |
| Secondary info | Caption 12/16 `#B4B7BE` | Minimum 12 px Regular |
| Spacing | Page padding 32, card padding 24, card gap 24, row gap 8 | 4/8 scale; inside < between (8 vs 24) |
| Radius | Controls 4, cards 8 | Fluent; nested = outer − padding |
| Colour | Neutral surfaces, cyan for the pinned-clip chip + selected nav pill only | One accent role |
| Elevation | Lighter surface `#0F1217` on `#0A0D13` + 1 px border, no shadows | Dark mode elevation = lightness |

Result check: squint → page title, hero number and the primary "Paste" button read first; every spacing value is on the scale; four type styles in the window (Title, Title Large, Body Strong, Body/Caption).

## What great looks like (fundamentals acceptance)

Run this against any screenshot before calling a screen done:

- [ ] **Squint test:** one focal point, 2–4 groups, the primary button visible after an 8–10 px blur.
- [ ] **Spacing audit:** every gap is a scale step; between-group gaps ≥ 2× within-group gaps; outer padding ≥ inner gaps.
- [ ] **Type audit:** ≤ 2 families, ≤ 7 sizes product-wide (≤ 3 per component), headings ≥ 32 px tracked −0.01 to −0.02 em, body line height 1.4–1.6, line length 45–80 ch, tabular numbers in data.
- [ ] **Colour audit:** ~90 % neutrals, one accent for actions/selection/focus, semantic colours only for status; every text pair ≥ 4.5:1, UI boundaries and icons ≥ 3:1 — in both themes.
- [ ] **Depth audit:** in-page surfaces flat (border or tone step), shadows only on floating layers; 2–3 radii by level; nested radius = outer − padding.
- [ ] **Icon audit:** one family, one stroke, sizes 16/20/24, labels or accessible names.
- [ ] **Compared with one reference screen** of the same type from the UI References section and differences listed.

## Reconciling these numbers with the sleek defaults

[[What Makes a UI Feel Sleek - Patterns and Recipes]] distils the same principles from shipped products. Where the two notes differ, this is how to choose:

| Topic | This note (general default) | Sleek SaaS/desktop default | Choose sleek when… |
|---|---|---|---|
| Card elevation in light mode | Level 1 shadow `0 1px 2px … 0 1px 3px` | 1 px border `#E4E4E7`, no shadow (or `0 1px 2px rgb(0 0 0/.04)`) | Building dashboards, tools, settings — anything dense |
| Body size web app | 16 px | 14 px in app chrome, 16–18 px on marketing pages | The UI is a work tool viewed for hours at desktop distance |
| Radius | 4/8/12/16/24 | Controls 6–8, cards 8–12, dialogs 12–16 | Web SaaS (Windows stays 4/8) |
| Palette | Tinted OKLCH ramps (indigo kit) | Neutral zinc ramp + one accent, or no accent (black/white buttons) | Dev tools, B2B products, minimal brands |
| Page title in apps | 24 px | 20–28 px, 600, −0.01 to −0.02 em | Always fine |

Both are valid; never mix within one product.

## Fonts: loading, stacks and rendering

| Platform | Default stack | Notes |
|---|---|---|
| Web app | `"Inter Variable", "Inter", ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif` | Self-host WOFF2, `font-display: swap`, preload the one weight used above the fold; enable `cv11`/`ss01` only if the font supports them |
| Web, system-only (fastest) | `ui-sans-serif, system-ui, -apple-system, "Segoe UI Variable Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` | Zero download; looks native per OS |
| Code / numbers | `"JetBrains Mono", "Cascadia Code", ui-monospace, "SF Mono", Menlo, Consolas, monospace` | Or `tabular-nums` on the UI font |
| Windows (WinUI/WPF) | Segoe UI Variable (Text/Display optical sizes automatic in WinUI) | WPF needs `FontFamily="Segoe UI Variable Text"` explicitly; check Windows 10 fallback to Segoe UI |
| Apple | SF Pro via system font | Never bundle SF fonts in non-Apple products (licence) |
| Android | Roboto / Roboto Flex via theme | Brand display font for headlines only |
| Roblox | `Font.new("rbxasset://fonts/families/BuilderSans.json", Enum.FontWeight.Bold)` etc. | Builder Sans is Roblox's UI family; check the current family list |
| Godot / Unity | Bundle a variable or static TTF with fallbacks per script | Enable MSDF / SDF rendering for crisp scaling (Godot `multichannel_signed_distance_field`, TextMeshPro SDF) |

Not run — check before use.
```css
@font-face {
  font-family: "Inter Variable";
  src: url("/fonts/InterVariable.woff2") format("woff2");
  font-weight: 100 900; font-display: swap;
}
/* Fluid type for marketing headings only; app UI stays on fixed steps */
.display { font-size: clamp(2.25rem, 1.5rem + 3vw, 4rem); line-height: 1.05; letter-spacing: -0.025em; text-wrap: balance; }
p { text-wrap: pretty; }   /* avoids single-word last lines where supported */
```

## Colour ramps in code (no design tool needed)

Modern CSS can generate ramps from one hue at runtime, but ship computed hex for older engines (XAML, Luau). Not run — check before use.
```css
:root {
  --h: 268;                                   /* brand hue */
  --brand-100: oklch(0.967 0.014 var(--h));
  --brand-400: oklch(0.78  0.11  var(--h));
  --brand-700: oklch(0.50  0.19  var(--h));
  --brand-950: oklch(0.28  0.10  var(--h));
  --hover-on-light: color-mix(in oklab, var(--brand-700), black 12%);
  --selected-tint: color-mix(in oklab, var(--brand-700) 12%, transparent);
}
```
```js
// Node: compute hex values for non-CSS targets with culori (npm i culori)
import { formatHex, clampChroma } from "culori";
const steps = { 50: .985, 100: .967, 200: .925, 300: .869, 400: .78, 500: .68, 600: .58, 700: .50, 800: .43, 900: .37, 950: .28 };
const hue = 268, peak = 0.21;
for (const [k, l] of Object.entries(steps)) {
  const c = peak * Math.sin(Math.PI * Math.min(1, Math.max(0.08, (1 - Math.abs(l - 0.6) / 0.45))) / 2);
  console.log(k, formatHex(clampChroma({ mode: "oklch", l, c, h: hue }, "oklch")));
}
```
The chroma curve in the script is an illustrative taper, not the exact one used for the kit values; recompute contrast after generating.

## The fundamentals on other stacks

| Fundamental | SwiftUI | Compose | Godot 4 | Roblox |
|---|---|---|---|---|
| Spacing scale | `enum Space { 4, 8, 12, 16, 24, 32 }` constants | `Dp` constants in a `CompositionLocal` | Theme constants (`margin_*`) + `MarginContainer` | `UIPadding`, `UIListLayout.Padding` with `UDim.new(0, 8)` steps |
| Type scale | Text styles (`.body`, `.title2`) — Dynamic Type | `MaterialTheme.typography` roles | Theme font sizes per type variation | `TextSize` steps (14/18/24/32/48 at 1080p reference) |
| Hierarchy via weight | `.fontWeight(.semibold)` | `FontWeight.SemiBold` | Bold font variation | `FontFace` weight |
| Radius | `.clipShape(.rect(cornerRadius:))` (continuous) | `RoundedCornerShape` | StyleBox `corner_radius_*` | `UICorner` |
| Border vs shadow | `.overlay(RoundedRectangle().strokeBorder())` | `BorderStroke` / `tonalElevation` | StyleBox border / shadow | `UIStroke` (no real shadows; fake with offset Frame) |
| Tabular numbers | `.monospacedDigit()` | `fontFeatureSettings = "tnum"` | OpenType feature `tnum` on FontVariation | Use a font with even digits or monospace (RobotoMono) for counters |

## Second worked example: Roblox simulator shop panel from first principles

Goal: "Buy the best pet you can afford" in under 5 seconds on a phone.

| Step | Decision | Value |
|---|---|---|
| 1 Focal point | The affordable "Best value" tile | Only tile with an accent ribbon + glow stroke |
| 2 Grid | 3 columns at 1080p reference (2 on phones), gap 16, panel padding 24 | Offsets on a 4/8 scale, one root `UIScale` |
| 3 Type | Title 36, tile name 22, price 24 bold, labels 16 (×1.15 on phones) | 4 sizes in the panel; Builder Sans Bold/Regular |
| 4 Colour | Panel `#1B2333`, tiles `#25304A`, text `#FAFAFB`, muted `#B4B7BE`, accent lime `#8CF834` on Buy with `#0A0D13` text | One accent; rarity colours only on tile borders + labels |
| 5 Depth | Panel 3 px dark `UIStroke` `#0B0F17`; tiles 2 px; no fake shadows except a 4 px darker "lip" under buttons | Cartoon style = outlines, not soft shadows |
| 6 Radius | Panel 20, tiles 14 (= 20 − 6 padding), buttons 10 | Nested radius rule |
| 7 Spacing check | Tile inner gaps 8; between tiles 16; panel padding 24; title → grid 24 | Inside < between |
| 8 Contrast check | `#FAFAFB` on `#25304A` ≈ 12.6:1; `#0A0D13` on `#8CF834` ≈ 14.4:1 (computed 2026-12-01) | Both pass |

Squint test result: ribbon tile and lime Buy buttons read first, title second, everything else recedes. Reference look: [[Sleek Game and Roblox UI References]] and [[Roblox UI References]].

## Common AI mistakes with fundamentals

| AI tends to… | Fix |
|---|---|
| Use `p-[18px]`, `gap-[22px]` arbitrary values | Scale steps only |
| Mix 5–6 font sizes in one card | 2–3 per component |
| Bold everything that matters | Mute secondary content instead |
| Centre all text, including paragraphs and forms | Left-align (start-align) body and forms |
| Put shadows on every card *and* borders | Pick border or tone step; shadow only when floating |
| Use `#9CA3AF` for secondary text on white | `#6B7280` or darker (≥ 4.5:1) |
| Use pure black/white in dark mode | Near-black ladder, off-white text |
| Use multiple accent colours for "visual interest" | One accent; let space and type create interest |
| Set line-height 1 on paragraphs | 1.4–1.6 for body |

## Pitfalls

| Mistake | Fix |
|---|---|
| Random spacing values (13 px, 18 px, 22 px) | Snap everything to the 4/8 scale |
| Same gap inside and between groups | Double the gap between groups |
| 8+ font sizes on one screen | Cut to 3 per component, 5–7 per product |
| Light grey text (`#9CA3AF` on white = 2.54:1) | Use at least `#6B7280` (4.83:1) or the ramp's 700 step |
| White text on bright green, yellow or orange | Use near-black text, or darken the fill to the 700 step |
| Pure black `#000000` dark backgrounds with pure white text | Use `#0A0D13`–`#121212` surfaces and 87–95 % white text (see [[Dark Mode, Glass and Neon Styles Done Right]]) |
| Shadows in dark mode doing nothing | Use lighter surfaces + subtle border for elevation |
| Identical inner and outer radius | Inner = outer − padding |
| Icons from two libraries | Pick one family and one stroke width |
| Proportional numbers in a live counter jitter | `tabular-nums` / `FontVariants.Numeric` monospaced figures |

## Checklist
- [ ] Every spacing value is on the scale.
- [ ] One primary action, visible in a blurred screenshot.
- [ ] ≤ 7 type sizes in the product, line heights snapped to 4 px.
- [ ] All text pairs ≥ 4.5:1, control borders and icons ≥ 3:1, in light and dark.
- [ ] Nothing relies on colour alone.
- [ ] Elevation levels ≤ 6 and consistent between light and dark.
- [ ] One icon family, one stroke width, accessible names on icon buttons.

## FAQ

**What body size should I use?**
16 px on the web, 14 px in Windows apps (Segoe UI Variable Body), 17 pt on iOS, 14 sp (Body Medium) on Android; larger in games (18 px PC / 26 px console at 1080p).

**How many font sizes is too many?**
More than about 7 across the product, or more than 2–3 inside one component. Pick from the scale and stop.

**Do I really need an 8 pt grid?**
You need *a* scale. 4/8 works because it divides cleanly at 125/150/200 % display scaling and matches every platform kit.

**Shadows or borders in dark mode?**
Lighter surfaces plus a faint 1 px border. Shadows barely show on near-black; save them for light mode and floating overlays.

**How do I make one thing stand out?**
Size, weight and space first; colour last. Give the single primary action the only accent fill on the screen.

**Why does my screen look "off" even though colours pass contrast?**
Usually inconsistent spacing (off-scale values), too many type sizes, or equal spacing inside and between groups. Run the checklist above.

**Which scale do I use for a Windows app and its website?**
The Windows ramp in the app, the web scale on the site; share colours, spacing and radius tokens, not font sizes. See [[Platform Design Languages]].

**Where are these numbers as code?**
[[Design Tokens Starter Kit - CSS, Tailwind and XAML]] (CSS, Tailwind, XAML, Luau).
**Should my web app use 14 px or 16 px body text?**
16 px for content-heavy pages and anything read at length; 14 px is the common sleek-SaaS choice for dense app chrome (tables, sidebars, settings) at desktop distance. Never below 14 px for body; 16 px on mobile inputs.

**What makes a UI look "premium" fastest?**
Remove colour (neutrals + one accent), fix spacing to the scale, reduce type sizes, swap card shadows for 1 px borders, and tighten heading tracking. See [[What Makes a UI Feel Sleek - Patterns and Recipes]].

## Unverified / changes fast
- Hero spacing values in the worked example are design choices on the scale, not measured from a reference site.
- iOS Dynamic Type values are the long-standing HIG table; not re-read for iOS 27 (page needs JavaScript).
- M3 elevation dp values and M3 Expressive extra shape steps are from memory.
- Windows list row and navigation item heights are approximate.
- Refactoring UI tips come from secondary summaries, not the book.
- `text-wrap: balance`/`pretty` support varies by browser (progressive enhancement).
- Roblox Builder Sans asset path (`rbxasset://fonts/families/BuilderSans.json`) — check the current font families list.
- The culori chroma taper is illustrative, not the kit's exact algorithm.

## Real-world references
- [[Web and SaaS UI References]] — 17 landing pages and dashboards with hierarchy, palette and type specs.
- [[Desktop and Tray App UI References]] — Windows 11, Linear, Raycast and 1Password as calm-hierarchy examples.
- [[Screen Blueprints - Common App and Web Screens]] — whole-screen layouts with the same scales.
- [[UI Inspiration Galleries]] — where to find more references and how to turn them into specs.
- Fluent 2 — https://fluent2.microsoft.design/
- Material 3 — https://m3.material.io/
- Apple HIG — https://developer.apple.com/design/human-interface-guidelines/
- GOV.UK Design System (type scale and spacing for readable pages) — https://design-system.service.gov.uk/
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — distilled numbers from ~155 sleek screens; read before styling.
- [[Sleek SaaS and Web App UI References]] · [[Sleek Landing Page and Marketing Site References]] · [[Sleek Desktop App UI References]] · [[Sleek Mobile App UI References]] · [[Sleek Game and Roblox UI References]] — reference screens per platform.

## Sources
- Apple HIG – Layout: https://developer.apple.com/design/human-interface-guidelines/layout
- Apple HIG – Accessibility: https://developer.apple.com/design/human-interface-guidelines/accessibility
- Apple HIG – Typography (could not be rendered 2026-11-27): https://developer.apple.com/design/human-interface-guidelines/typography
- Microsoft Learn – Typography in Windows (type ramp, minimum 12 px Regular / 14 px Semibold, 50–60 chars per line; checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography
- Microsoft Learn – Construct your Windows app's icon (16/20/24/32 px tray sizes per scale; checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/iconography/app-icon-construction
- Fluent 2 – Elevation (shadow ramp and usage; checked 2026-11): https://fluent2.microsoft.design/elevation
- Material Web – typescale token file (sizes, line heights, tracking; checked 2026-11): https://github.com/material-components/material-web/blob/main/tokens/versions/v0_192/_md-sys-typescale.scss
- Material Web – Typography tokens: https://material-web.dev/theming/typography/
- Google Fonts – Material Symbols guide (variable axes; checked 2026-11): https://developers.google.com/fonts/docs/material_symbols
- Tailwind CSS – Theme variables (v4.3 breakpoints, shadows; checked 2026-11): https://tailwindcss.com/docs/theme
- NN/g – 10 Usability Heuristics: https://www.nngroup.com/articles/ten-usability-heuristics/
- W3C – Understanding SC 1.4.11 Non-text Contrast: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- Spec.fm – 8-Point Grid: https://spec.fm/specifics/8-pt-grid
- Xbox Accessibility Guideline 101 (text display): https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101
- Refactoring UI (book by Adam Wathan & Steve Schoger), main site https://www.refactoringui.com/. Tips above come from secondary summaries and were not checked against the book (unverified wording).
- Contrast ratios and OKLCH hex values: computed locally with the WCAG relative-luminance formula and the OKLab matrices, 2026-11-27.
- MDN – font-display, text-wrap, color-mix(), oklch(): https://developer.mozilla.org/en-US/docs/Web/CSS
- culori (colour library): https://culorijs.org/
- Roblox Creator Docs – Font and FontFace: https://create.roblox.com/docs/reference/engine/datatypes/Font

## Related
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] — paste-ready versions of every number here
- [[Design Systems and Tokens]] — how to organise tokens
- [[Component State Matrix]] — every state for every control
- [[Dark Mode, Glass and Neon Styles Done Right]]
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]]
- [[Laws of UX]] · [[Accessibility Checklist]] · [[UI Review Checklist]]
- [[Localisation Layout - RTL and Text Expansion]] — type and layout for translated and right-to-left UIs
- [[Icon Systems - Building a Custom Icon Set]] · [[Data Visualisation and Chart Design]]
- [[Modern Windows Look and Fluent Design]] · [[Colour & Palette Tools]] · [[Fonts & Typography]] · [[Icon Libraries]]
- [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Sleek SaaS and Web App UI References]] · [[Sleek Game and Roblox UI References]]
