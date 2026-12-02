---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, design-systems]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "How to build and run a small design system: the three token tiers, naming grammar, DTCG 2025.10 interchange, Figma variables to code with Style Dictionary, how Material 3, Fluent 2, shadcn/ui, Tailwind v4 and Radix structure theirs, and token setups for Unity, Godot, Unreal and Roblox."
use-when: ["setting up tokens and components for a new product", "deciding between using Fluent/Material/shadcn and building your own", "naming tokens so an AI or teammate can use them correctly", "sharing one look between a website, a desktop app and a game"]
stack: [css, tailwind, json, style-dictionary, figma, wpf, winui, unity, godot, roblox]
level: intermediate
verified: 2026-11-27
---

# Design Systems and Tokens

How to build a small, durable design system for an app or game, and how the popular kits do it. Paste-ready values are in [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]; this note is the *why* and the *how to organise it*.

> [!summary] TL;DR
> - A design system = **tokens + components (with every state) + patterns + docs**. For a solo dev, tokens and a state-complete component set are 90 % of the value.
> - Use **three tiers**: primitive (`indigo-700`) → semantic (`color.primary`) → component (`button.primary.bg`, optional). Components consume semantic tokens only, so themes swap one layer.
> - Name tokens `category.role.variant.state` (`color.text.muted`, `color.button.primary.bg.hover`). Name by **role**, never by look.
> - **DTCG Format 2025.10** (stable 2025-10-28) is the interchange JSON; Style Dictionary-type tools turn it into CSS, Tailwind, XAML, Swift, Kotlin and Luau.
> - Don't build from zero if a platform kit fits: **Fluent 2 / WinUI** for Windows utilities, **Material 3** for Android, **shadcn/ui + Radix + Tailwind v4** for web. Brand it through tokens.

## Use this note when
- You are starting a product and want consistent UI from day one (and want AI tools to stop inventing colours).
- You have 40 greys and 15 font sizes and need to clean up.
- Read instead: [[Visual Design Fundamentals]] for the actual scales, [[Component State Matrix]] for states, [[Platform Design Languages]] for Material/Apple rules, [[Modern Windows Look and Fluent Design]] for Fluent in WPF/WinUI.

## What a design system is

A design system has four parts:
1. **Tokens**: named design decisions (colour, type, spacing, radius, elevation, motion, z-index, breakpoints).
2. **Components**: buttons, inputs and cards built only from tokens, with every state defined.
3. **Patterns**: recipes made of components (forms, empty states, settings card, shop tile, HUD widget, tray flyout).
4. **Docs and governance**: usage rules, do/don't, a contribution process and a changelog.

For a solo developer: one `tokens` file, one components folder, and a single "kitchen sink" page/window that renders every component in every state in light and dark. That page is your visual regression test and the best thing to show an AI assistant.

## Token tiers (the standard three-layer model)

| Tier | Also called | Example | Rule |
|---|---|---|---|
| Reference / primitive | `ref`, palette, global | `blue-600 = oklch(0.55 0.2 260)` | Raw values. Components never use these directly |
| System / semantic | `sys`, alias | `color.primary → blue-600`, `color.on-primary → white` | Named by **role**. Theming swaps happen here |
| Component | – | `button.filled.container-color → color.primary` | Optional. Only for components that need overrides |

- **Material 3** uses exactly this: `--md-ref-*` → `--md-sys-*` → component tokens (e.g. `--md-filled-button-container-color`). Every colour role has an `on-` partner for accessible content colour (Material Web docs).
- **Fluent 2** uses global tokens (brand ramp `brand10`–`brand160`, neutral greys) → alias tokens named by role and rank: `colorNeutralForeground1/2/3`, `colorNeutralBackground1–6`, `colorBrandBackground`, `colorBrandBackgroundHover`, `colorBrandBackgroundPressed`, `colorNeutralStroke1`, `colorStrokeFocus2`, plus `shadow2…shadow64`, `borderRadiusMedium`, `spacingHorizontalM`, `durationNormal`, `curveEasyEase` (Fluent UI React v9 naming; **unverified** that every name is unchanged in 2026).
- **WinUI / Windows 11** exposes the same idea as XAML theme resources: `TextFillColorPrimaryBrush`, `ControlFillColorDefaultBrush`, `AccentFillColorDefaultBrush`, `CardBackgroundFillColorDefaultBrush`, etc.
- **shadcn/ui** keeps it to one semantic tier of pairs (`--primary` / `--primary-foreground`, `--muted` / `--muted-foreground`, `--border`, `--input`, `--ring`, `--radius: 0.625rem`), defined in `:root` and `.dark` using `oklch()`.

## Naming grammar

`[namespace.]category.role[.variant][.state]`

| Part | Examples |
|---|---|
| category | `color`, `space`, `size`, `radius`, `font`, `text`, `shadow`, `duration`, `ease`, `z` |
| role | `bg`, `surface`, `text`, `border`, `primary`, `success`, `focus` |
| variant | `muted`, `strong`, `subtle`, `inverse`, `on` |
| state | `hover`, `pressed`, `selected`, `disabled` |

Rules:
- **Role, not appearance:** `color.danger`, not `color.red`. `space.4`, not `space.medium-ish`.
- Numbered scales for things that are ordered (`space-1…24`, `shadow-1…5`, ramp `50…950`); words for things that are roles.
- Same name across platforms: `--color-text-muted` (CSS) = `TextMutedBrush` (XAML) = `Theme.Color.TextMuted` (Luau). Write a mapping table once.
- Never encode the theme in the name (`color.dark-bg`) — the theme is the *mode*, not the token.

## The W3C DTCG format (stable since October 2025)

- The Design Tokens Community Group published **Format Module 2025.10**, its first stable spec, on 28 Oct 2025, plus **Color** and **Resolver** modules. The Resolver module handles contexts such as light and dark themes, brands and platforms.
- It is a **Community Group report, not a W3C Standard**. Tools can cite "2025.10" to claim compliance.
- Use it as the interchange format between Figma variables, Style Dictionary-type build tools and code. Shape (simplified). Not run — check before use.
  ```json
  { "color": { "primary": { "$type": "color", "$value": "{color.blue.600}" } } }
  ```
- Confirmed 2025.10 syntax (designtokens.org, checked 2026-11):
  - colour values are objects: `{ "colorSpace": "srgb", "components": [0, 0.4, 0.8], "alpha": 0.5, "hex": "#0066cc" }` (other colour spaces such as `oklch` are defined in the Color module);
  - dimensions and durations are `{ "value": 8, "unit": "px" }` (units `px`/`rem`, `ms`/`s`);
  - `cubicBezier` is `[x1, y1, x2, y2]`; `shadow` and `typography` are composite objects;
  - aliases use curly braces `{group.token}`; JSON Pointer `$ref` can target sub-values;
  - groups can carry `$type`, `$description`, `$deprecated`, `$extensions`; `$extends` lets a group inherit another;
  - file extension `.tokens.json`, media type `application/design-tokens+json`.

## Minimum token set to define first

- **Colour roles:** background, surface (and 2–3 surface levels), on-surface, on-surface-variant (muted), primary, on-primary, secondary, accent, outline/border, border-strong, error, success, warning, info, focus ring, scrim/overlay, selection.
- **Type:** 6–8 sizes with paired line heights, 2–3 weights, 1–2 families (+ mono for numbers/code).
- **Space:** a 4/8-based scale (see [[Visual Design Fundamentals]]).
- **Radius:** a base value plus derived sizes. shadcn/ui derives `--radius-sm…4xl` from one `--radius` with `calc()` (sm = ×0.6, md = ×0.8, lg = ×1, xl = ×1.4, 2xl = ×1.8, 3xl = ×2.2, 4xl = ×2.6).
- **Elevation/shadow:** 3–5 levels (and their dark-mode equivalents).
- **Motion:** durations (fast/medium/slow) and easings (standard, enter, exit). See [[Motion and Micro-interactions]].
- **Z-index:** sticky, dropdown, overlay, modal, toast, tooltip.
- **Breakpoints:** see the window size classes in [[Mobile Layout and Navigation]].
- **Game extras:** rarity colours (always paired with a shape or label), team colours, damage-type colours, HUD safe-zone insets, glyph sizes, focus scale, UI sound IDs.

## How to build one (practical order)

1. **Audit:** screenshot every existing screen and list every colour, font size and spacing value in use. (Browser devtools "CSS overview" panel does this for websites.)
2. **Collapse:** merge near-duplicates into the scales. It's normal to go from about 40 greys to 10.
3. **Name by role**, not by look (`danger`, not `red`).
4. **Build core components with every state:** default, hover, focused, pressed, disabled, loading, error, selected. In games, **focused** is non-negotiable for controller support (see [[Game Input and Readability]] and [[Component State Matrix]]).
5. **Theme test:** switch to dark mode or a second brand. If anything breaks, a component is using a primitive.
6. **Contrast-check every on/surface pair** (see [[Accessibility Checklist]]).
7. **Document and version.** Add a changelog and deprecate before removing anything (`$deprecated` in DTCG).
8. **Give it to your AI.** Put the token file and a one-page "rules" summary in the repo (and reference them in your AI assistant's project instructions) so generated code uses `bg-surface` instead of `bg-gray-900`.

## Pipeline: Figma → tokens → code

```mermaid
flowchart LR
  F["Figma variables<br/>(modes: Light, Dark)"] -->|plugin / export| J["tokens.json<br/>(DTCG 2025.10)"]
  J --> SD["Style Dictionary<br/>or similar"]
  SD --> CSS["tokens.css<br/>(CSS variables)"]
  SD --> TW["Tailwind @theme"]
  SD --> X["Light.xaml / Dark.xaml"]
  SD --> L["Theme.lua (Roblox)"]
```

- Figma **variables** support modes (Light/Dark, Compact/Comfortable) that map to DTCG resolver contexts or to separate output files. Tool support is listed in [[Design & Prototyping Tools]].
- Keep code as the source of truth if you're solo and code-first; keep Figma as the source if a designer owns it. Never both.

Not run — check before use.
```js
// style-dictionary.config.mjs — outputs CSS variables and a WPF XAML dictionary from DTCG tokens
// Requires Style Dictionary v4+ (DTCG support). Check the current docs for format names.
export default {
  source: ['tokens/**/*.tokens.json'],
  platforms: {
    css: {
      transformGroup: 'css',
      buildPath: 'dist/css/',
      files: [{ destination: 'tokens.css', format: 'css/variables', options: { outputReferences: true } }],
    },
    js: {
      transformGroup: 'js',
      buildPath: 'dist/js/',
      files: [{ destination: 'tokens.js', format: 'javascript/es6' }],
    },
  },
};
// XAML has no built-in format: write a small custom format that emits
// <SolidColorBrush x:Key="{name}Brush" Color="{hex}"/> per colour token.
```

## Popular kits (web/app)

| Kit | What it is | Notes |
|---|---|---|
| **Tailwind CSS v4** (v4.3 current, 2026-11) | Utility CSS with tokens as CSS variables | `@theme { --color-*, --spacing, --font-*, --text-*, --font-weight-*, --leading-*, --tracking-*, --radius-*, --shadow-*, --ease-*, --animate-*, --breakpoint-*, --container-* }` generates utilities **and** `var(--…)` variables. Default `--spacing: 0.25rem`. Reset a namespace with `--color-*: initial` |
| **shadcn/ui** | Copy-in React components (you own the code) built on Tailwind + Radix | Tokens are semantic pairs: `primary` / `primary-foreground`, defined in `:root` and `.dark`, mapped with `@theme inline`. Examples use `oklch()` |
| **Radix Primitives** | Unstyled, accessible React primitives | Follows WAI-ARIA patterns. Handles focus management, keyboard nav and ARIA. Composable via `asChild`. Install piece by piece |
| **Fluent UI React v9 / Fluent 2** | Microsoft's web kit | Alias tokens per role and rank, `FluentProvider` with `webLightTheme` / `webDarkTheme`, `createLightTheme(brandRamp)` for brand colours |
| **WinUI 3 / WPF-UI / .NET 9 WPF Fluent** | Windows native | System brushes, Mica, accent colour; brand via a few overrides. See [[Modern Windows Look and Fluent Design]] |
| **Material 3 (Compose / Material Web / Flutter)** | Google's full system | Tonal palettes, dynamic colour, M3 Expressive components. See [[Platform Design Languages]] |
| **Apple SwiftUI/UIKit** | Apple's system | System colours, Dynamic Type text styles, SF Symbols, Liquid Glass. See [[Platform Design Languages]] |

## Game engines

There's no universal kit. Recreate the token idea in-engine and make every widget read from it:

| Engine | Token home | Notes |
|---|---|---|
| **Unity UI Toolkit** | USS custom properties in a theme `.tss` / `.uss` (`--color-primary: #3654CF;` then `color: var(--color-primary);`) | Swap theme style sheets at runtime for light/dark or colour-blind palettes |
| **Unity uGUI** | `ScriptableObject` theme asset read by small "ThemedImage/ThemedText" components | Raise an event on theme change |
| **Godot 4** | `Theme` resource (type variations, constants, colours, fonts, styleboxes) set on the root Control | Theme inherits down the tree |
| **Unreal (UMG/CommonUI)** | Data assets / style assets (`CommonButtonStyle`, `CommonTextStyle`) | CommonUI also standardises input routing and focus |
| **Roblox** | ModuleScript theme table in ReplicatedStorage, read by every UI script (see [[UI Development]]) | Freeze it; for theme switching, use attributes or a signal |

Implementation details per engine: [[Game UI Implementation in Engines]].

## Decision guide

| Situation | Do this |
|---|---|
| Windows tray/desktop utility | Fluent (WinUI 3 or WPF-UI) + 3–5 brand tokens |
| Web SaaS / dashboard | shadcn/ui + Tailwind v4 + your OKLCH palette |
| Android-first app | Material 3 (+ Expressive components), dynamic colour optional |
| iOS-first app | SwiftUI system styles, brand accent + custom illustrations |
| Game | Own theme asset per engine; borrow scales from this vault |
| Two products, one brand | Shared primitive + semantic JSON (DTCG), per-platform outputs |
| Fewer than ~10 screens | Tokens + components only; skip formal docs |

## Versioning and governance (solo scale)

- **Semver for tokens.** Patch = value tweak that keeps contrast (cyan `#03EDF7` → `#05E8F2`); minor = new token; major = rename or removal. Tag the tokens folder separately if two products consume it.
- **Deprecate, then remove.** Mark `"$deprecated": "Use color.text.secondary"` for one minor version; your build should warn when a deprecated token is referenced (Style Dictionary logs references, or a 20-line lint script that greps outputs).
- **Lint raw values.** CI step: fail if `#[0-9a-fA-F]{3,8}` or `rgb(` appears in component files outside `tokens/` (`.css`, `.tsx`, `.xaml`, `.lua`). Allow-list SVG files.
- **Kitchen sink = test.** Screenshot the kitchen-sink page/window in light, dark and high contrast and diff it in CI ([[Snapshot Testing with Verify]] for WPF/WinUI, Playwright `toHaveScreenshot` for web).
- **Budget:** about 20–30 semantic colour tokens, 8 type styles, 10 spacing steps, 4 radii, 4 shadows, 6 durations, 4 easings. If you need more, the system is drifting.

## Worked example

**One DTCG source → a clipboard-history tray tool (WinUI 3), its landing page (CSS) and a Roblox simulator game from the same studio (Luau).**

1. Primitive tier (`tokens/primitive.tokens.json`): galaxy ramp — `ink.0 #0A0D13`, `ink.1 #0F1217`, `ink.2 #15181E`, `ink.3 #1C1F25`, `ink.4 #23272C`; `neon.cyan #03EDF7`, `neon.magenta #FF40D0`, `neon.violet #9C6BFF`, `neon.lime #8CF834`, `neon.orange #FF8A3F`; `grey.50 #FAFAFB`, `grey.300 #B4B7BE`, `grey.400 #9498A0`; `red.300 #FF958E`.
2. Semantic tier, dark mode (`tokens/semantic.dark.tokens.json`): `color.bg → ink.0`, `color.surface → ink.1`, `color.surface.raised → ink.2`, `color.surface.overlay → ink.3`, `color.border → ink.4`, `color.text → grey.50`, `color.text.secondary → grey.300`, `color.text.tertiary → grey.400`, `color.accent → neon.cyan`, `color.on-accent → ink.0`, `color.focus → neon.cyan`, `color.danger → red.300`, `color.success → neon.lime`, `color.warning → neon.orange`, `color.brand → neon.violet`.
3. Component tier only where needed: `slider.track.fill → color.accent`, `pinned-chip.active.border → neon.magenta`.

Not run — check before use.
```json
{
  "color": {
    "$type": "color",
    "accent":    { "$value": "{neon.cyan}",  "$description": "Interactive accent, focus ring, slider fill" },
    "on-accent": { "$value": "{ink.0}",      "$description": "Text/icons on accent fills (≈ 13:1)" },
    "text": {
      "$value": "{grey.50}",
      "secondary": { "$value": "{grey.300}" },
      "tertiary":  { "$value": "{grey.400}" }
    }
  },
  "radius": {
    "$type": "dimension",
    "control": { "$value": { "value": 4, "unit": "px" } },
    "overlay": { "$value": { "value": 8, "unit": "px" } }
  },
  "duration": {
    "$type": "duration",
    "fast":   { "$value": { "value": 167, "unit": "ms" } },
    "normal": { "$value": { "value": 250, "unit": "ms" } }
  }
}
```
(DTCG allows a group token to have both `$value` and children only via the `$root` convention in 2025.10 — **unverified**; if your tool rejects it, rename to `text.primary`.)

Custom XAML output format (Style Dictionary v4+ API, **check before use**):

Not run — check before use.
```js
// sd.config.mjs
import StyleDictionary from 'style-dictionary';

StyleDictionary.registerFormat({
  name: 'xaml/resource-dictionary',
  format: ({ dictionary }) => {
    const rows = dictionary.allTokens
      .filter(t => (t.$type ?? t.type) === 'color')
      .map(t => {
        const key = t.path.map(p => p[0].toUpperCase() + p.slice(1).replace(/-(\w)/g, (_, c) => c.toUpperCase())).join('');
        const hex = String(t.$value ?? t.value).toUpperCase();
        return `  <Color x:Key="${key}Color">${hex}</Color>\n  <SolidColorBrush x:Key="${key}Brush" Color="{StaticResource ${key}Color}"/>`;
      }).join('\n');
    return `<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"\n  xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">\n${rows}\n</ResourceDictionary>\n`;
  },
});

export default {
  source: ['tokens/primitive.tokens.json', 'tokens/semantic.dark.tokens.json'],
  platforms: {
    css:  { transformGroup: 'css', buildPath: 'web/src/styles/',
            files: [{ destination: 'tokens.dark.css', format: 'css/variables',
                      options: { selector: ':root[data-theme="dark"]', outputReferences: true } }] },
    xaml: { transforms: ['attribute/cti', 'name/pascal', 'color/hex'], buildPath: 'app/Themes/',
            files: [{ destination: 'Dark.xaml', format: 'xaml/resource-dictionary' }] },
  },
};
```

Outputs consumed:
- WinUI: `Dark.xaml` merged into `ThemeDictionaries` key `Dark` (and a `Light.xaml` from the light semantic file); controls use `{ThemeResource ColorAccentBrush}` — never a hex.
- CSS: `--color-accent: #03EDF7;` → Tailwind v4 `@theme inline { --color-accent: var(--color-accent); }` → `bg-accent text-on-accent`.
- Luau: a third custom format emits `Theme.Color.Accent = Color3.fromHex("03EDF7")` into `ReplicatedStorage/Shared/Theme.lua` (`Color3.fromHex` accepts the hex without the hash).

Check: switch the landing page to `data-theme="light"` and the app to Light — if any surface keeps a dark value, a component referenced a primitive. Fix the component, not the token.

## What great looks like (acceptance checklist)

A design system is "done enough" for an AI to build polished UI from it when:

- [ ] **One token file per tier** exists and builds: `primitive`, `semantic.light`, `semantic.dark` (plus `semantic.hc` on Windows). Running the build produces every platform output with zero warnings.
- [ ] **Zero raw values in components.** `grep` for hex, `rgb(`, `px` literals outside `tokens/` returns only allow-listed files (SVGs, the token build itself).
- [ ] **Every semantic colour has an `on-` partner** and the pair passes 4.5:1 (text) or 3:1 (icons, borders, focus) in every mode.
- [ ] **Scales are short:** ≤ 10 spacing steps, ≤ 8 type styles, ≤ 4 radii, ≤ 4 shadows, ≤ 3 durations used in practice, matching [[What Makes a UI Feel Sleek - Patterns and Recipes]].
- [ ] **The kitchen sink renders** every component × every state ([[Component State Matrix]]) × every mode, and is screenshot-tested.
- [ ] **Names are identical in meaning across stacks** (mapping table below filled in for each platform you ship).
- [ ] **A one-page rules file** (`DESIGN.md` or the project's CLAUDE.md section) lists: the semantic tokens, the "never raw values" rule, one-primary-button rule, radius-by-level rule, and links to the kitchen sink.
- [ ] **Changing the accent in one place** recolours buttons, links, focus rings, selection, sliders and charts' highlight series everywhere, with no leftovers.

## Cross-stack token mapping (one meaning, many spellings)

Fill this table once per product. The left column is the DTCG path; every other column must point at it.

| DTCG path | CSS variable | Tailwind v4 class | WinUI / WPF key | SwiftUI | Compose | Godot 4 | Unity UI Toolkit | Roblox Luau |
|---|---|---|---|---|---|---|---|---|
| `color.bg` | `--color-bg` | `bg-bg` | `AppBgBrush` | `Color("Bg")` | `colorScheme.background` | `theme.get_color("bg", "App")` | `var(--color-bg)` | `Theme.Color.Bg` |
| `color.surface` | `--color-surface` | `bg-surface` | `AppSurfaceBrush` | `Color("Surface")` | `colorScheme.surface` | StyleBox `panel` | `var(--color-surface)` | `Theme.Color.Surface` |
| `color.text` | `--color-text` | `text-text` / `text-fg` | `AppTextBrush` | `.primary` or `Color("Text")` | `colorScheme.onSurface` | `font_color` | `var(--color-text)` | `Theme.Color.Text` |
| `color.text.muted` | `--color-text-muted` | `text-muted` | `AppTextMutedBrush` | `.secondary` | `colorScheme.onSurfaceVariant` | `font_color` on `MutedLabel` variation | `var(--color-text-muted)` | `Theme.Color.TextMuted` |
| `color.accent` | `--color-accent` | `bg-accent` | `AppAccentBrush` (or system `AccentFillColorDefaultBrush`) | `.tint` / `Color.accentColor` | `colorScheme.primary` | `theme.set_color("accent")` | `var(--color-accent)` | `Theme.Color.Accent` |
| `color.on-accent` | `--color-on-accent` | `text-on-accent` | `AppOnAccentBrush` | `Color("OnAccent")` | `colorScheme.onPrimary` | `font_color` on `AccentButton` | `var(--color-on-accent)` | `Theme.Color.OnAccent` |
| `color.border` | `--color-border` | `border-border` | `AppBorderBrush` (`CardStrokeColorDefaultBrush`) | `Color("Border")` | `colorScheme.outlineVariant` | StyleBox `border_color` | `var(--color-border)` | `Theme.Color.Border` (UIStroke) |
| `color.focus` | `--color-focus` | `outline-focus` | `SystemControlFocusVisualPrimaryBrush` override | system focus ring | `Modifier.focusable` + border | `focus` StyleBox | `:focus` rule | `Theme.Color.Focus` (selection image) |
| `space.4` (16 px) | `--space-4` | `p-4` | `x:Double Space4` = 16 | `16` constant in `Spacing.md` | `16.dp` in `Spacing` object | `theme constant margin_m` | `16px` | `UDim.new(0, 16)` / scale |
| `radius.control` | `--radius-control` | `rounded-control` | `ControlCornerRadius` | `.clipShape(.rect(cornerRadius: 8))` | `RoundedCornerShape(8.dp)` | StyleBox `corner_radius_*` | `border-radius` | `UICorner.CornerRadius` |
| `duration.fast` | `--duration-fast` | `duration-fast` | `x:Double` / `Duration` resource | `.easeOut(duration: 0.15)` | `tween(150)` | `Tween` 0.15 | `transition-duration` | `TweenInfo.new(0.15)` |

Rules for the table: same path → same meaning in every column; if a platform has a native equivalent (WinUI accent, SwiftUI `.secondary`), map to it rather than overriding it, so OS-level accent and high-contrast settings keep working.

## Modes beyond light and dark

| Mode axis | Values | What changes | Where it lives |
|---|---|---|---|
| Colour scheme | light, dark, high-contrast | Semantic colour tier only | DTCG resolver context / separate semantic files |
| Density | compact, default, comfortable | `size.control.height` (28/36/44), `space.inset.*`, row heights | Separate small token file; toggled by a class or `data-density` |
| Brand | brand A, brand B | Primitive accent ramp + 2–3 semantic remaps | `brand.*.tokens.json` |
| Colour-vision | default, deuteranopia/protanopia-safe, tritanopia-safe | Status and data-viz colours; add shape/label cues anyway | Game settings, chart palettes ([[Data Visualisation and Chart Design]]) |
| Motion | full, reduced | `duration.*` → 0 or fade-only, spring → linear | `prefers-reduced-motion`, OS setting, in-game option |
| Text size | 100–200 % | Type tokens multiply; layouts must reflow | Dynamic Type / `sp` / rem; game "UI scale" slider |

Never multiply axes into token names (`button-bg-dark-compact-brandB`). Each axis is a separate file or context; the resolver combines them.

## Component API conventions (so tokens stay the only source of look)

- **Variants are semantic:** `variant="primary | secondary | ghost | danger"`, never `color="blue"`.
- **Sizes are a short scale:** `sm | md | lg` mapping to control heights 28/36/44 px (web/desktop) or 44/48/56 for touch.
- **States are props or pseudo-classes, not variants:** `disabled`, `loading`, `selected`, `invalid`.
- **Slots over booleans:** `leadingIcon`, `trailingIcon`, `description` slots rather than `hasIcon`, `iconRight`.
- **No margin on components.** Spacing between components belongs to the layout (stack/gap), so the same component fits anywhere.
- **Style escape hatch is narrow:** allow `className`/`Style` for layout only; review any use that changes colour.

## Token setups for native mobile

SwiftUI (asset-catalog colours + a typed namespace). Not run — check before use.
```swift
import SwiftUI

enum AppColor {
    static let bg        = Color("Bg")        // Assets.xcassets colour set with Any/Dark appearances
    static let surface   = Color("Surface")
    static let text      = Color("Text")
    static let textMuted = Color("TextMuted")
    static let accent    = Color("Accent")
    static let onAccent  = Color("OnAccent")
}
enum Space { static let s1: CGFloat = 4, s2: CGFloat = 8, s3: CGFloat = 12, s4: CGFloat = 16, s6: CGFloat = 24, s8: CGFloat = 32 }
enum Radius { static let control: CGFloat = 8, card: CGFloat = 12, sheet: CGFloat = 20 }

struct PrimaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.body.weight(.semibold))
            .foregroundStyle(AppColor.onAccent)
            .frame(minHeight: 44)
            .padding(.horizontal, Space.s4)
            .background(AppColor.accent.opacity(configuration.isPressed ? 0.85 : 1),
                        in: .rect(cornerRadius: Radius.control))
            .scaleEffect(configuration.isPressed ? 0.98 : 1)
            .animation(.easeOut(duration: 0.12), value: configuration.isPressed)
    }
}
```

Jetpack Compose (wrap M3 tokens, add your extras). Not run — check before use.
```kotlin
@Immutable data class AppSpacing(val s1: Dp = 4.dp, val s2: Dp = 8.dp, val s3: Dp = 12.dp,
                                 val s4: Dp = 16.dp, val s6: Dp = 24.dp, val s8: Dp = 32.dp)
val LocalSpacing = staticCompositionLocalOf { AppSpacing() }

private val DarkColors = darkColorScheme(
    primary = Color(0xFF99B5FE), onPrimary = Color(0xFF0A0D13),
    background = Color(0xFF0A0D13), surface = Color(0xFF0F1217),
    onSurface = Color(0xFFFAFAFB), onSurfaceVariant = Color(0xFFB4B7BE),
    outlineVariant = Color(0xFF23272C),
)

@Composable fun AppTheme(dark: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    CompositionLocalProvider(LocalSpacing provides AppSpacing()) {
        MaterialTheme(colorScheme = if (dark) DarkColors else lightColorScheme(), content = content)
    }
}
// usage: Modifier.padding(LocalSpacing.current.s4)
```

Godot 4 theme from code (useful when tokens are generated). Not run — check before use.
```gdscript
# res://ui/build_theme.gd — run once as a tool script or at startup
extends Node
const TOKENS := {"surface": Color("#0F1217"), "border": Color("#23272C"), "accent": Color("#03EDF7"),
                 "text": Color("#FAFAFB"), "radius_control": 8, "space_3": 12}

func build() -> Theme:
    var t := Theme.new()
    var normal := StyleBoxFlat.new()
    normal.bg_color = TOKENS.surface
    normal.border_color = TOKENS.border
    normal.set_border_width_all(1)
    normal.set_corner_radius_all(TOKENS.radius_control)
    normal.content_margin_left = TOKENS.space_3
    normal.content_margin_right = TOKENS.space_3
    var focus := normal.duplicate()
    focus.border_color = TOKENS.accent
    focus.set_border_width_all(2)
    t.set_stylebox("normal", "Button", normal)
    t.set_stylebox("focus", "Button", focus)
    t.set_color("font_color", "Button", TOKENS.text)
    return t
```

## Raw-value lint (copy into CI)

Not run — check before use.
```python
#!/usr/bin/env python3
"""Fail the build if components contain raw colours or off-scale spacing."""
import pathlib, re, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "src")
HEX = re.compile(r"#[0-9a-fA-F]{3,8}\b")
FUNC = re.compile(r"\b(rgb|rgba|hsl|oklch)\(")
ARBITRARY_TW = re.compile(r"\b(?:bg|text|border|ring|fill|stroke)-\[#")   # Tailwind bg-[#123456]
ALLOWED_SPACING = {0, 1, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128}
PX = re.compile(r"\b(?:margin|padding|gap)[^;:]*:\s*(\d+)px")
EXTS = {".css", ".tsx", ".jsx", ".vue", ".svelte", ".xaml", ".lua", ".luau", ".gd", ".uss"}
bad = []
for f in ROOT.rglob("*"):
    if f.suffix not in EXTS or "tokens" in f.parts:
        continue
    for n, line in enumerate(f.read_text(encoding="utf-8", errors="ignore").splitlines(), 1):
        if HEX.search(line) or FUNC.search(line) or ARBITRARY_TW.search(line):
            bad.append(f"{f}:{n}: raw colour: {line.strip()[:100]}")
        for m in PX.finditer(line):
            if int(m.group(1)) not in ALLOWED_SPACING:
                bad.append(f"{f}:{n}: off-scale spacing {m.group(1)}px")
print("\n".join(bad) or "token lint: clean")
sys.exit(1 if bad else 0)
```

## Second worked example: a Discord bot's dashboard, website and in-Discord messages from one token set

**Product:** a moderation/levels bot with a web dashboard (Next.js + Tailwind v4 + shadcn/ui), a marketing site, and embeds/Components V2 messages inside Discord.

1. **Primitives:** neutral ramp tuned to sit next to Discord's own greys (dashboard page `#111214`, panel `#1A1B1E`, card `#232428`, border `#2E3035` — estimates, chosen to feel at home beside Discord's client, not copied); brand accent `#5B8CFF`; success `#3BA55C`-like green, warning `#F0B232`-like amber, danger `#ED4245`-like red (**est.** values; pick your own and contrast-check).
2. **Semantic:** `color.accent`, `color.on-accent` (`#0B0D12`, contrast ≈ 6:1 on `#5B8CFF` — check), `color.status.success/warning/danger`, `color.level.bar` (= accent), `color.embed.default` (= accent).
3. **Outputs:**
   - CSS variables + Tailwind `@theme inline` for the dashboard and site.
   - A generated `tokens.ts` for the bot code: Discord embed colours are **integers**, so the build emits `export const EmbedColor = { default: 0x5B8CFF, success: 0x3BA55C, danger: 0xED4245 } as const;`.
   - Level-card image generator (canvas/satori) reads the same `tokens.ts` so rank cards match the dashboard.
4. **Rules written into the bot repo's CLAUDE.md:** "Embeds use `EmbedColor.*` only; never inline `0x…`. Danger colour only for punishments/errors. One accent."

Not run — check before use.
```ts
// tokens.ts (generated) + usage in discord.js v14
export const EmbedColor = { default: 0x5b8cff, success: 0x3ba55c, warning: 0xf0b232, danger: 0xed4245 } as const;

import { EmbedBuilder } from "discord.js";
export const warnEmbed = (user: string, reason: string) =>
  new EmbedBuilder()
    .setColor(EmbedColor.warning)
    .setTitle("Warning issued")
    .setDescription(`${user} was warned.`)
    .addFields({ name: "Reason", value: reason.slice(0, 1024) });
```

Acceptance: changing `accent` in `primitive.tokens.json` and rebuilding recolours the dashboard buttons, the site CTA, the rank-card bar and default embeds in one commit. See [[Discord Bot Dashboard and Website UI References]], [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] and [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

## Common AI mistakes with design systems

| AI tends to… | Fix |
|---|---|
| Write `bg-gray-900`, `text-zinc-400`, `#1E1E1E` straight into components | Give it the semantic class list; lint with the script above |
| Invent a new token per screen (`--card-bg-settings`) | Reuse `surface`/`surface.raised`; add a token only with a role that recurs ≥ 3 times |
| Name tokens after colours (`--blue`, `--dark-grey`) | Role names; colour names live only in primitives |
| Create `*-dark` duplicates | Modes, same names |
| Override every WinUI/Fluent system brush | Override 3–5 brand brushes; leave the rest so OS accent/high contrast work |
| Hard-code spacing like 10/15/18 px | Only scale steps (4/8/12/16/24/32/48) |
| Generate dark mode by inverting light values | Separate dark ramp with raised surfaces lighter ([[Dark Mode, Glass and Neon Styles Done Right]]) |
| Forget motion and z-index tokens | Define `duration.*`, `ease.*`, `z.*` from day one |

## Pitfalls

| Mistake | Fix |
|---|---|
| Components use primitives (`blue-600`) | Semantic tokens only; lint for raw hex in components |
| Token names describe looks (`light-grey-2`) | Rename by role (`border-subtle`) |
| Too many semantic tokens (200 colours) | Start with ~20–30 roles, add when a real need appears |
| Dark mode tokens added later as `*-dark` names | Use modes/themes with identical names |
| No owner or changelog | One person (you) owns it; changelog in the repo |
| Figma and code both edited as source | Pick one source of truth |
| Missing `focused` state in game UI | Treat it as required |
| AI tools ignore the system | Put token file + rules in project instructions; review generated code for raw values |

## Checklist
- [ ] Primitive, semantic (and optional component) tiers exist; components only use semantic.
- [ ] Names follow one grammar and match across CSS/XAML/Luau.
- [ ] Every on/surface pair contrast-checked in light, dark and high contrast.
- [ ] Kitchen-sink page shows all components × states × themes.
- [ ] Token file exported as DTCG JSON (if you have more than one platform).
- [ ] Changelog and deprecation rules written down.

## FAQ

**Do I need a design system for one small app?**
You need tokens and a state-complete component set; skip formal docs and governance until a second product or person appears. The kitchen-sink page is the minimum.

**Should Figma or code be the source of truth?**
Code, when you are solo and code-first; export to Figma only if you mock screens there. Two sources always drift.

**Is DTCG 2025.10 a W3C standard?**
No — it is a stable Community Group report (published 2025-10-28). It is the format tools converge on, which is what matters.

**How many colour tokens should I have?**
Start with 20–30 semantic roles. If you are adding `text-muted-2`, a role is missing or the design is drifting.

**Can I share tokens between a WinUI app and a Roblox game?**
Yes: one DTCG source, three outputs (XAML, CSS, Luau). Only colour, spacing ratios and radius really transfer; game type sizes differ (see [[Game Input and Readability]]).

**How do I stop an AI assistant inventing colours?**
Put the semantic token list and "never use raw hex in components" in the project's CLAUDE.md, and lint for raw values in CI. See [[CLAUDE.md and AGENTS.md Templates per Project Type]].

**Fluent, shadcn/ui or my own components?**
Fluent (WinUI/WPF UI) for Windows apps, shadcn/ui for web, your own for games. Brand all of them through the semantic tier. See [[Tailwind CSS v4 and Component Libraries]].

**How do I handle high contrast on Windows?**
Don't map your tokens over it. Provide a `HighContrast` theme dictionary that points semantic brushes to system colours (`SystemColorWindowTextColor`, `SystemColorHighlightColor`).
**Should tokens include component sizes like button height?**
Yes, as a small `size.control.sm/md/lg` scale (28/36/44 px desktop, 44/48/56 touch). Component code reads them; density modes change them.

**How do I version tokens shared by a website and a Roblox game?**
Put `tokens/` in its own package or folder with a semver tag; each consumer pins a version. The Roblox output is a generated ModuleScript committed via Rojo, so the diff is reviewable.

**Can Tailwind arbitrary values (`bg-[#123456]`) ever be OK?**
Only in prototypes. Lint them out before merge; they bypass the system exactly like raw hex.

**What should an AI read first when building UI in a repo with tokens?**
The rules file and the semantic token list, then the kitchen sink. Point it at [[What Makes a UI Feel Sleek - Patterns and Recipes]] for the visual defaults behind the token values.

## Unverified / changes fast
- Style Dictionary custom-format API in the worked example (`registerFormat` with a `format` function, v4+) and the DTCG `$root` convention are **unverified** against current docs.
- Fluent UI React v9 token names are from the v9 docs as remembered; check the current `@fluentui/react-theme` package.
- Style Dictionary DTCG support details and format names change between major versions.
- DTCG Resolver module tool support is still uneven (2026-11).
- Discord client grey values in the second worked example are estimates for harmony, not official tokens.
- Compose `darkColorScheme` role names (`outlineVariant`, `onSurfaceVariant`) are stable M3 roles as of 2026-11; check the current material3 release notes for Expressive additions.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — shadcn/ui's `globals.css` and registry show the one-tier semantic pair approach.
- [[Reference Repos - Windows Desktop Apps]] — WPF UI and PowerToys theme dictionaries.
- [[UI Component Behaviour Specs - Inputs and Selection]] — which states each component token set must cover.
- [[Tailwind CSS v4 and Component Libraries]] — `@theme` and `@theme inline` in practice.
- Design Tokens Community Group format 2025.10 — https://www.designtokens.org/
- Style Dictionary — https://styledictionary.com/
- Fluent 2 design tokens — https://fluent2.microsoft.design/design-tokens
- Material 3 — https://m3.material.io/ · shadcn/ui theming — https://ui.shadcn.com/docs/theming
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — the default values these tokens should encode.
- [[Sleek SaaS and Web App UI References]] — real neutral ramps and accents (Linear, Vercel, Supabase) to seed a primitive tier.
- [[Discord Bot Dashboard and Website UI References]] — dashboards whose tokens must sit beside Discord's own UI.
- [[Sleek Game and Roblox UI References]] — game palettes to turn into a Roblox theme table.

## Sources
- W3C DTCG – Design Tokens spec reaches first stable version: https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/
- Design Tokens Format Module 2025.10 (syntax confirmed 2026-11): https://www.designtokens.org/tr/2025.10/format/
- Design Tokens Format Module 2025.10 (index): https://www.designtokens.org/tr/2025.10/
- Material Web – Theming (tokens): https://material-web.dev/theming/color
- Material Web – Typography: https://material-web.dev/theming/typography/
- Fluent 2 – Design tokens: https://fluent2.microsoft.design/design-tokens
- Microsoft Learn – XAML theme resources: https://learn.microsoft.com/en-us/windows/apps/develop/platform/xaml/xaml-theme-resources
- Tailwind CSS – Theme variables (v4.3 namespaces; checked 2026-11): https://tailwindcss.com/docs/theme
- shadcn/ui – Theming (variables, radius derivation; checked 2026-11): https://ui.shadcn.com/docs/theming
- Radix Primitives – Introduction: https://www.radix-ui.com/primitives/docs/overview/introduction
- Style Dictionary: https://styledictionary.com/
- Unity – UI Toolkit USS custom properties: https://docs.unity3d.com/Manual/UIE-USS-CustomProperties.html
- Godot – GUI skinning and themes: https://docs.godotengine.org/en/stable/tutorials/ui/gui_skinning.html
- Apple – Asset catalog colour sets / SwiftUI Color: https://developer.apple.com/documentation/swiftui/color
- Android Developers – Material Design 3 in Compose (colour scheme roles): https://developer.android.com/develop/ui/compose/designsystems/material3
- Godot – Theme class reference: https://docs.godotengine.org/en/stable/classes/class_theme.html
- discord.js – EmbedBuilder: https://discord.js.org/docs/packages/builders/main/EmbedBuilder:Class

## Related
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] — the paste-ready values
- [[Visual Design Fundamentals]] · [[Component State Matrix]] · [[Motion and Micro-interactions]]
- [[Platform Design Languages]] · [[Modern Windows Look and Fluent Design]]
- [[Game UI Implementation in Engines]] · [[UI Development]]
- [[Design & Prototyping Tools]] · [[Colour & Palette Tools]] · [[UI Review Checklist]]
- [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Discord Bot Dashboard and Website UI References]] · [[Sleek SaaS and Web App UI References]]
