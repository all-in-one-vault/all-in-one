---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, design-systems, tokens, starter-kit]
source: claude-chat
cssclasses: [sec-uidesign]
type: template
summary: "Paste-ready design tokens (OKLCH palette, semantic light/dark colours, type, spacing, radius, shadows, motion) as CSS custom properties, Tailwind v4 @theme, a Tailwind v3 config, DTCG 2025.10 JSON, WinUI 3 and WPF resource dictionaries, and a Roblox Luau theme table."
use-when: ["starting a new app, site, tool or game UI and you need tokens on day one", "adding dark mode to an existing CSS/Tailwind or WPF/WinUI app", "giving an AI coding assistant a fixed palette and scale to build with", "porting one design between web, Windows and Roblox"]
stack: [css, tailwind, json, wpf, winui, xaml, csharp, luau]
level: intermediate
verified: 2026-11-27
---

# Design Tokens Starter Kit (CSS, Tailwind and XAML)

One token set, written for every stack this vault builds with. The values come from [[Visual Design Fundamentals]] (scales) and were contrast-checked on 2026-11-27. Swap the brand hue and everything else keeps working.

> [!summary] TL;DR
> - **Three tiers:** primitives (`--indigo-700`) → semantic roles (`--color-primary`) → optional component tokens. Components only use semantic roles.
> - **Light primary** = indigo 700 `#3654CF` with white text (6.3:1). **Dark primary** = indigo 400 `#99B5FE` with near-black text (9.6:1).
> - **Dark surfaces** step up in lightness: `#0A0D13` → `#0F1217` → `#15181E` → `#1C1F25` → `#23272C`.
> - Theme switch = swap the semantic layer only (`:root` / `[data-theme=dark]`, WinUI `ThemeDictionaries`, WPF merged dictionary swap).
> - Every code block below is **not run** — paste, then check contrast and build output.

## Use this note when
- You need concrete values right now and don't want to invent a palette.
- You want the same look in a web dashboard, a WPF/WinUI tray app and a Roblox menu.
- Read instead: [[Design Systems and Tokens]] for theory and governance; [[Dark Mode, Glass and Neon Styles Done Right]] for neon/glass variants of this kit; [[Modern Windows Look and Fluent Design]] if you'd rather use Windows' own system brushes.

## 1. Primitive palette (computed OKLCH ramps)

Fixed lightness per step, chroma tapered at the ends, gamut-clipped to sRGB. Hue angles: neutral 262 (tinted grey), indigo 268, green 150, amber 70, red 25, cyan 210, pink 350.

| Step | L | Neutral | Indigo | Green | Amber | Red |
|---|---|---|---|---|---|---|
| 50 | 0.985 | `#FAFAFB` | `#F8FAFF` | `#F3FDF5` | `#FEF9F3` | `#FEF9F8` |
| 100 | 0.967 | `#F3F4F5` | `#F0F4FE` | `#E7FAEA` | `#FFF2E4` | `#FEF0EF` |
| 200 | 0.925 | `#E5E6E9` | `#DCE6FF` | `#CAF3D1` | `#FEE1C0` | `#FEDDDA` |
| 300 | 0.869 | `#D1D4D8` | `#C2D3FF` | `#A2E8B0` | `#FCCA90` | `#FEC3BD` |
| 400 | 0.78 | `#B4B7BE` | `#99B5FE` | `#66D282` | `#EEA74B` | `#FF958E` |
| 500 | 0.68 | `#9498A0` | `#6C91FE` | `#07B655` | `#D08506` | `#FF5352` |
| 600 | 0.58 | `#767A82` | `#466BF4` | `#079343` | `#A86B06` | `#DF202E` |
| 700 | 0.50 | `#60636A` | `#3654CF` | `#037835` | `#8A5600` | `#BB011D` |
| 800 | 0.43 | `#4D5055` | `#2A43AA` | `#016129` | `#6F4502` | `#990116` |
| 900 | 0.37 | `#3D4044` | `#223687` | `#014E20` | `#5A3702` | `#7A0913` |
| 950 | 0.28 | `#27292C` | `#13225C` | `#003312` | `#3C2200` | `#530309` |

Extra accents (same method): cyan 400 `#3ECCE2`, cyan 700 `#02707E`, pink 400 `#FE8CC5`, pink 700 `#B00473`. Dark-mode surfaces (neutral hue, chroma 0.012): L 0.16 `#0A0D13`, 0.18 `#0F1217`, 0.21 `#15181E`, 0.24 `#1C1F25`, 0.27 `#23272C`, 0.30 `#2B2E34`.

## 2. Semantic roles and their contrast

| Role | Light | Dark | Checked pair |
|---|---|---|---|
| `bg` (page) | neutral 50 `#FAFAFB` | `#0A0D13` | — |
| `surface` (cards) | `#FFFFFF` | `#0F1217` | — |
| `surface-2` (raised, hover) | neutral 100 `#F3F4F5` | `#15181E` | — |
| `surface-3` (menus, popovers) | `#FFFFFF` + shadow | `#1C1F25` | — |
| `text` | neutral 950 `#27292C` | neutral 50 `#FAFAFB` | 14.6:1 on white; ≈ 18:1 on `#0F1217` |
| `text-muted` | neutral 700 `#60636A` | neutral 400 `#B4B7BE` | 6.0:1 on white, 5.5:1 on `#F3F4F5`; 9.3:1 on `#0F1217` |
| `text-disabled` | neutral 500 `#9498A0` | neutral 700 `#60636A` | Exempt, but keep ≥ 2.5:1 |
| `border` (decorative) | neutral 200 `#E5E6E9` | `#23272C` | Decorative only |
| `border-strong` (inputs) | neutral 600 `#767A82` | neutral 600 `#767A82` | 4.3:1 on white; 4.5:1 on `#0A0D13` (≥ 3:1 needed) |
| `primary` | indigo 700 `#3654CF` | indigo 400 `#99B5FE` | — |
| `on-primary` | `#FFFFFF` | `#0A0D13` | 6.3:1 / 9.6:1 |
| `primary-hover` | indigo 800 `#2A43AA` | indigo 300 `#C2D3FF` | — |
| `primary-subtle` (tonal bg) | indigo 100 `#F0F4FE` | indigo 950 `#13225C` | primary text on it: 5.7:1 (light) |
| `success` | green 700 `#037835` | green 400 `#66D282` | white on it 5.6:1; dark text on it 10.3:1 |
| `warning` | amber 400 fill `#EEA74B` + dark text; amber 700 `#8A5600` as text | amber 400 `#EEA74B` | dark text on fill 9.5:1; amber 700 on white 6.2:1 |
| `danger` | red 700 `#BB011D` | red 400 `#FF958E` | white on it 6.7:1; dark text on it 9.2:1 |
| `focus-ring` | indigo 700 `#3654CF` | indigo 400 `#99B5FE` | ≥ 3:1 vs both neighbours |
| `scrim` | `rgb(0 0 0 / 0.4)` | `rgb(0 0 0 / 0.6)` | — |

Note: green 600 `#079343` with white is only **3.99:1** and red 600 `#DF202E` with white is 4.79:1, so the kit uses the 700 steps for filled status colours in light mode.

## 3. Non-colour scales

| Group | Tokens |
|---|---|
| Spacing | 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 px |
| Type size / line height | 12/16, 14/20, 16/24, 18/28, 20/28, 24/32, 30/36, 36/40, 48/48 |
| Weights | 400 regular, 500 medium, 600 semibold, 700 bold |
| Radius | 4 (sm), 8 (md), 12 (lg), 16 (xl), 24 (2xl), 9999 (full) |
| Elevation | 1 card, 2 raised, 3 menu/flyout, 4 dialog, 5 toast |
| Duration | 100 fast, 150, 200 base, 250, 300 slow, 400 slower |
| Easing | standard `cubic-bezier(0.2, 0, 0, 1)`, enter `cubic-bezier(0.05, 0.7, 0.1, 1)`, exit `cubic-bezier(0.3, 0, 0.8, 0.15)` (Material 3), Windows enter `cubic-bezier(0, 0, 0, 1)` |
| Z-index | base 0, sticky 100, dropdown 1000, overlay 1100, modal 1200, toast 1300, tooltip 1400 |
| Breakpoints | 640, 768, 1024, 1280, 1536 px (Tailwind) or 600/840/1200/1600 dp (Material) |

## 4. Plain CSS custom properties

Not run — check before use.
```css
/* tokens.css — primitives + semantic roles, light default, dark via OS or [data-theme] */
:root {
  /* primitives */
  --neutral-50:#FAFAFB; --neutral-100:#F3F4F5; --neutral-200:#E5E6E9; --neutral-300:#D1D4D8;
  --neutral-400:#B4B7BE; --neutral-500:#9498A0; --neutral-600:#767A82; --neutral-700:#60636A;
  --neutral-800:#4D5055; --neutral-900:#3D4044; --neutral-950:#27292C;
  --indigo-100:#F0F4FE; --indigo-300:#C2D3FF; --indigo-400:#99B5FE; --indigo-700:#3654CF;
  --indigo-800:#2A43AA; --indigo-950:#13225C;
  --green-400:#66D282; --green-700:#037835;
  --amber-400:#EEA74B; --amber-700:#8A5600;
  --red-400:#FF958E;   --red-700:#BB011D;
  --dark-0:#0A0D13; --dark-1:#0F1217; --dark-2:#15181E; --dark-3:#1C1F25; --dark-4:#23272C;

  /* semantic (light) */
  color-scheme: light;
  --color-bg: var(--neutral-50);
  --color-surface: #FFFFFF;
  --color-surface-2: var(--neutral-100);
  --color-surface-3: #FFFFFF;
  --color-text: var(--neutral-950);
  --color-text-muted: var(--neutral-700);
  --color-text-disabled: var(--neutral-500);
  --color-border: var(--neutral-200);
  --color-border-strong: var(--neutral-600);
  --color-primary: var(--indigo-700);
  --color-on-primary: #FFFFFF;
  --color-primary-hover: var(--indigo-800);
  --color-primary-subtle: var(--indigo-100);
  --color-success: var(--green-700);
  --color-warning: var(--amber-400);
  --color-on-warning: var(--neutral-950);
  --color-danger: var(--red-700);
  --color-on-danger: #FFFFFF;
  --color-focus: var(--indigo-700);
  --color-scrim: rgb(0 0 0 / 0.4);

  /* scales */
  --space-1:4px; --space-2:8px; --space-3:12px; --space-4:16px; --space-5:20px;
  --space-6:24px; --space-8:32px; --space-10:40px; --space-12:48px; --space-16:64px;
  --radius-sm:4px; --radius-md:8px; --radius-lg:12px; --radius-xl:16px; --radius-full:9999px;
  --font-sans: "Inter Variable", "Inter", "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", "Cascadia Code", ui-monospace, monospace;
  --shadow-1: 0 1px 2px rgb(0 0 0 / .06), 0 1px 3px rgb(0 0 0 / .10);
  --shadow-2: 0 4px 6px -1px rgb(0 0 0 / .10), 0 2px 4px -2px rgb(0 0 0 / .10);
  --shadow-3: 0 10px 15px -3px rgb(0 0 0 / .10), 0 4px 6px -4px rgb(0 0 0 / .10);
  --shadow-4: 0 20px 25px -5px rgb(0 0 0 / .10), 0 8px 10px -6px rgb(0 0 0 / .10);
  --dur-fast:100ms; --dur-base:200ms; --dur-slow:300ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-enter: cubic-bezier(0.05, 0.7, 0.1, 1);
  --ease-exit: cubic-bezier(0.3, 0, 0.8, 0.15);
}

/* dark: follow the OS unless the user picked light */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
    --color-bg: var(--dark-0);
    --color-surface: var(--dark-1);
    --color-surface-2: var(--dark-2);
    --color-surface-3: var(--dark-3);
    --color-text: var(--neutral-50);
    --color-text-muted: var(--neutral-400);
    --color-text-disabled: var(--neutral-700);
    --color-border: var(--dark-4);
    --color-border-strong: var(--neutral-600);
    --color-primary: var(--indigo-400);
    --color-on-primary: var(--dark-0);
    --color-primary-hover: var(--indigo-300);
    --color-primary-subtle: var(--indigo-950);
    --color-success: var(--green-400);
    --color-warning: var(--amber-400);
    --color-danger: var(--red-400);
    --color-on-danger: var(--dark-0);
    --color-focus: var(--indigo-400);
    --color-scrim: rgb(0 0 0 / 0.6);
    --shadow-1: 0 0 0 1px rgb(255 255 255 / .06);
    --shadow-3: 0 0 0 1px rgb(255 255 255 / .08), 0 8px 24px rgb(0 0 0 / .5);
  }
}
/* explicit user choice wins */
:root[data-theme="dark"] {
  color-scheme: dark;
  --color-bg: var(--dark-0); --color-surface: var(--dark-1); --color-surface-2: var(--dark-2);
  --color-surface-3: var(--dark-3); --color-text: var(--neutral-50); --color-text-muted: var(--neutral-400);
  --color-text-disabled: var(--neutral-700); --color-border: var(--dark-4);
  --color-border-strong: var(--neutral-600); --color-primary: var(--indigo-400);
  --color-on-primary: var(--dark-0); --color-primary-hover: var(--indigo-300);
  --color-primary-subtle: var(--indigo-950); --color-success: var(--green-400);
  --color-danger: var(--red-400); --color-on-danger: var(--dark-0); --color-focus: var(--indigo-400);
  --color-scrim: rgb(0 0 0 / 0.6);
  --shadow-1: 0 0 0 1px rgb(255 255 255 / .06);
  --shadow-3: 0 0 0 1px rgb(255 255 255 / .08), 0 8px 24px rgb(0 0 0 / .5);
}
@media (prefers-reduced-motion: reduce) {
  :root { --dur-fast: 0ms; --dur-base: 0ms; --dur-slow: 0ms; }
}
body { background: var(--color-bg); color: var(--color-text); font-family: var(--font-sans); }
:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
```
The dark values appear twice on purpose: once for "follow the OS" and once for an explicit user choice (`data-theme="dark"`). Set `data-theme="light"` on `<html>` to force light. Write the user's choice to `localStorage` and apply it in a tiny inline script in `<head>` to avoid a flash of the wrong theme.

## 5. Tailwind CSS v4 (CSS-first config)

Tailwind v4.3 is current (docs checked 2026-11). Theme variables live in CSS. `@theme inline` maps utilities to the runtime variables above, so `bg-surface` follows the theme switch.

Not run — check before use.
```css
/* app.css */
@import "tailwindcss";
@import "./tokens.css";

/* dark: variant driven by data-theme as well as the OS */
@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));

@theme inline {
  --color-bg: var(--color-bg);
  --color-surface: var(--color-surface);
  --color-surface-2: var(--color-surface-2);
  --color-surface-3: var(--color-surface-3);
  --color-fg: var(--color-text);
  --color-muted: var(--color-text-muted);
  --color-border: var(--color-border);
  --color-border-strong: var(--color-border-strong);
  --color-primary: var(--color-primary);
  --color-on-primary: var(--color-on-primary);
  --color-primary-hover: var(--color-primary-hover);
  --color-success: var(--color-success);
  --color-warning: var(--color-warning);
  --color-danger: var(--color-danger);
  --color-ring: var(--color-focus);
  --font-sans: var(--font-sans);
  --font-mono: var(--font-mono);
  --radius-sm: 4px; --radius-md: 8px; --radius-lg: 12px; --radius-xl: 16px;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-enter: cubic-bezier(0.05, 0.7, 0.1, 1);
  --ease-exit: cubic-bezier(0.3, 0, 0.8, 0.15);
}
```
Use: `<button class="h-9 px-4 rounded-md bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring transition-colors duration-150 ease-standard">Save</button>`.

If you use shadcn/ui, keep its variable names (`--background`, `--foreground`, `--primary`, `--primary-foreground`, `--muted-foreground`, `--border`, `--input`, `--ring`, `--radius: 0.625rem`) and point them at these values instead of renaming.

## 6. Tailwind v3 (legacy `tailwind.config.js`)

Not run — check before use.
```js
// tailwind.config.js (Tailwind 3.x) — semantic colours read CSS variables from tokens.css
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./src/**/*.{html,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--color-bg)', surface: 'var(--color-surface)', 'surface-2': 'var(--color-surface-2)',
        fg: 'var(--color-text)', muted: 'var(--color-text-muted)', border: 'var(--color-border)',
        primary: { DEFAULT: 'var(--color-primary)', fg: 'var(--color-on-primary)', hover: 'var(--color-primary-hover)' },
        success: 'var(--color-success)', warning: 'var(--color-warning)', danger: 'var(--color-danger)',
        ring: 'var(--color-focus)',
      },
      borderRadius: { sm: '4px', md: '8px', lg: '12px', xl: '16px' },
      transitionTimingFunction: { standard: 'cubic-bezier(0.2, 0, 0, 1)', enter: 'cubic-bezier(0.05, 0.7, 0.1, 1)' },
    },
  },
};
```

## 7. DTCG 2025.10 token file (interchange with Figma / Style Dictionary)

Colour values use the 2025.10 object form (`colorSpace`, `components`, optional `alpha` and `hex`); dimensions and durations are `{ value, unit }`; aliases use `{group.token}`. File extension `.tokens.json`, media type `application/design-tokens+json` (designtokens.org, checked 2026-11).

Not run — check before use.
```json
{
  "color": {
    "$type": "color",
    "indigo": {
      "400": { "$value": { "colorSpace": "srgb", "components": [0.6, 0.7098, 0.9961], "hex": "#99b5fe" } },
      "700": { "$value": { "colorSpace": "srgb", "components": [0.2118, 0.3294, 0.8118], "hex": "#3654cf" } }
    },
    "role": {
      "primary": { "$value": "{color.indigo.700}", "$description": "Filled buttons, links, focus ring (light theme)" },
      "on-primary": { "$value": { "colorSpace": "srgb", "components": [1, 1, 1], "hex": "#ffffff" } }
    }
  },
  "space": {
    "$type": "dimension",
    "2": { "$value": { "value": 8, "unit": "px" } },
    "4": { "$value": { "value": 16, "unit": "px" } }
  },
  "motion": {
    "duration-fast": { "$type": "duration", "$value": { "value": 100, "unit": "ms" } },
    "ease-standard": { "$type": "cubicBezier", "$value": [0.2, 0, 0, 1] }
  },
  "shadow": {
    "menu": {
      "$type": "shadow",
      "$value": [
        { "color": { "colorSpace": "srgb", "components": [0, 0, 0], "alpha": 0.1 }, "offsetX": { "value": 0, "unit": "px" }, "offsetY": { "value": 10, "unit": "px" }, "blur": { "value": 15, "unit": "px" }, "spread": { "value": -3, "unit": "px" } }
      ]
    }
  }
}
```
Light/dark contexts belong in the DTCG **Resolver** module (separate file); check that your build tool supports it before relying on it.

## 8. WinUI 3 resource dictionary (theme-aware)

WinUI picks `Light`, `Dark` or `HighContrast` from `ThemeDictionaries` automatically. Use `{ThemeResource}` (not `StaticResource`) so brushes update when the theme changes.

Not run — check before use.
```xml
<!-- Themes/AppTokens.xaml — merge into App.xaml MergedDictionaries -->
<ResourceDictionary
    xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">

  <ResourceDictionary.ThemeDictionaries>
    <ResourceDictionary x:Key="Light">
      <Color x:Key="AppPrimaryColor">#FF3654CF</Color>
      <Color x:Key="AppOnPrimaryColor">#FFFFFFFF</Color>
      <Color x:Key="AppSurfaceColor">#FFFFFFFF</Color>
      <Color x:Key="AppTextMutedColor">#FF60636A</Color>
      <Color x:Key="AppDangerColor">#FFBB011D</Color>
      <SolidColorBrush x:Key="AppPrimaryBrush" Color="{ThemeResource AppPrimaryColor}"/>
      <SolidColorBrush x:Key="AppOnPrimaryBrush" Color="{ThemeResource AppOnPrimaryColor}"/>
      <SolidColorBrush x:Key="AppSurfaceBrush" Color="{ThemeResource AppSurfaceColor}"/>
      <SolidColorBrush x:Key="AppTextMutedBrush" Color="{ThemeResource AppTextMutedColor}"/>
      <SolidColorBrush x:Key="AppDangerBrush" Color="{ThemeResource AppDangerColor}"/>
    </ResourceDictionary>
    <ResourceDictionary x:Key="Dark">
      <Color x:Key="AppPrimaryColor">#FF99B5FE</Color>
      <Color x:Key="AppOnPrimaryColor">#FF0A0D13</Color>
      <Color x:Key="AppSurfaceColor">#FF0F1217</Color>
      <Color x:Key="AppTextMutedColor">#FFB4B7BE</Color>
      <Color x:Key="AppDangerColor">#FFFF958E</Color>
      <SolidColorBrush x:Key="AppPrimaryBrush" Color="{ThemeResource AppPrimaryColor}"/>
      <SolidColorBrush x:Key="AppOnPrimaryBrush" Color="{ThemeResource AppOnPrimaryColor}"/>
      <SolidColorBrush x:Key="AppSurfaceBrush" Color="{ThemeResource AppSurfaceColor}"/>
      <SolidColorBrush x:Key="AppTextMutedBrush" Color="{ThemeResource AppTextMutedColor}"/>
      <SolidColorBrush x:Key="AppDangerBrush" Color="{ThemeResource AppDangerColor}"/>
    </ResourceDictionary>
    <ResourceDictionary x:Key="HighContrast">
      <!-- In high contrast, defer to the user's system colours -->
      <SolidColorBrush x:Key="AppPrimaryBrush" Color="{ThemeResource SystemColorHighlightColor}"/>
      <SolidColorBrush x:Key="AppOnPrimaryBrush" Color="{ThemeResource SystemColorHighlightTextColor}"/>
      <SolidColorBrush x:Key="AppSurfaceBrush" Color="{ThemeResource SystemColorWindowColor}"/>
      <SolidColorBrush x:Key="AppTextMutedBrush" Color="{ThemeResource SystemColorWindowTextColor}"/>
      <SolidColorBrush x:Key="AppDangerBrush" Color="{ThemeResource SystemColorHighlightColor}"/>
    </ResourceDictionary>
  </ResourceDictionary.ThemeDictionaries>

  <x:Double x:Key="AppSpace2">8</x:Double>
  <x:Double x:Key="AppSpace4">16</x:Double>
  <x:Double x:Key="AppSpace6">24</x:Double>
  <Thickness x:Key="AppCardPadding">16</Thickness>
  <CornerRadius x:Key="AppCardCornerRadius">8</CornerRadius>
  <!-- Override WinUI defaults globally if wanted: ControlCornerRadius (4) and OverlayCornerRadius (8) -->
</ResourceDictionary>
```
Prefer the built-in Fluent brushes where they exist (`TextFillColorPrimaryBrush`, `TextFillColorSecondaryBrush`, `CardBackgroundFillColorDefaultBrush`, `CardStrokeColorDefaultBrush`, `AccentFillColorDefaultBrush`, `ControlFillColorDefaultBrush`, `LayerFillColorDefaultBrush`) and only add `App*` brushes for brand colours — that keeps Mica, high contrast and accent colour working (see [[Modern Windows Look and Fluent Design]]).

## 9. WPF (.NET 8/9) light/dark dictionaries with runtime switch

WPF has no `ThemeDictionaries`, so keep two dictionaries with **identical keys** and swap one merged dictionary. Every consumer must use `{DynamicResource}`.

Not run — check before use.
```xml
<!-- Themes/Dark.xaml (Light.xaml has the same keys with light values) -->
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <SolidColorBrush x:Key="BgBrush"          Color="#0A0D13"/>
  <SolidColorBrush x:Key="SurfaceBrush"     Color="#0F1217"/>
  <SolidColorBrush x:Key="Surface2Brush"    Color="#15181E"/>
  <SolidColorBrush x:Key="TextBrush"        Color="#FAFAFB"/>
  <SolidColorBrush x:Key="TextMutedBrush"   Color="#B4B7BE"/>
  <SolidColorBrush x:Key="BorderBrush"      Color="#23272C"/>
  <SolidColorBrush x:Key="BorderStrongBrush" Color="#767A82"/>
  <SolidColorBrush x:Key="PrimaryBrush"     Color="#99B5FE"/>
  <SolidColorBrush x:Key="OnPrimaryBrush"   Color="#0A0D13"/>
  <SolidColorBrush x:Key="PrimaryHoverBrush" Color="#C2D3FF"/>
  <SolidColorBrush x:Key="DangerBrush"      Color="#FF958E"/>
  <SolidColorBrush x:Key="FocusBrush"       Color="#99B5FE"/>
  <CornerRadius x:Key="ControlRadius">4</CornerRadius>
  <CornerRadius x:Key="CardRadius">8</CornerRadius>
</ResourceDictionary>
```

Not run — check before use.
```csharp
// ThemeService.cs — swaps the theme dictionary; follows Windows "apps use light/dark" by default
using System;
using System.Linq;
using System.Windows;
using Microsoft.Win32;

public enum AppTheme { System, Light, Dark }

public static class ThemeService
{
    private const string PersonalizeKey = @"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";

    public static bool SystemUsesLightTheme()
    {
        using var key = Registry.CurrentUser.OpenSubKey(PersonalizeKey);
        return key?.GetValue("AppsUseLightTheme") is int v ? v != 0 : true;
    }

    public static void Apply(AppTheme choice)
    {
        bool dark = choice == AppTheme.Dark || (choice == AppTheme.System && !SystemUsesLightTheme());
        var uri = new Uri(dark ? "Themes/Dark.xaml" : "Themes/Light.xaml", UriKind.Relative);
        var dicts = Application.Current.Resources.MergedDictionaries;
        var old = dicts.FirstOrDefault(d => d.Source is not null &&
                                            (d.Source.OriginalString.EndsWith("Dark.xaml") ||
                                             d.Source.OriginalString.EndsWith("Light.xaml")));
        var fresh = new ResourceDictionary { Source = uri };
        if (old is null) dicts.Add(fresh); else dicts[dicts.IndexOf(old)] = fresh;
    }

    // Call once at startup to react when the user flips Windows' theme
    public static void WatchSystem(Func<AppTheme> currentChoice) =>
        SystemEvents.UserPreferenceChanged += (_, e) =>
        {
            if (e.Category == UserPreferenceCategory.General && currentChoice() == AppTheme.System)
                Application.Current.Dispatcher.Invoke(() => Apply(AppTheme.System));
        };
}
```
If you use WPF-UI or .NET 9's built-in Fluent theme (`ThemeMode`), let that library own the system brushes and keep this dictionary for brand colours only.

## 10. Roblox (Luau) theme table

Roblox has no CSS variables; a shared ModuleScript that every UI script reads acts as the token file (see [[UI Development]]).

Not run — check before use.
```lua
--!strict
-- ReplicatedStorage/Shared/Theme.lua
local Theme = {}

Theme.Color = {
	Bg = Color3.fromHex("0A0D13"),
	Surface = Color3.fromHex("0F1217"),
	Surface2 = Color3.fromHex("15181E"),
	Text = Color3.fromHex("FAFAFB"),
	TextMuted = Color3.fromHex("B4B7BE"),
	Primary = Color3.fromHex("99B5FE"),
	OnPrimary = Color3.fromHex("0A0D13"),
	Success = Color3.fromHex("66D282"),
	Warning = Color3.fromHex("EEA74B"),
	Danger = Color3.fromHex("FF958E"),
}

Theme.Space = { S1 = 4, S2 = 8, S3 = 12, S4 = 16, S6 = 24, S8 = 32 }
Theme.Radius = { Sm = UDim.new(0, 4), Md = UDim.new(0, 8), Lg = UDim.new(0, 12), Full = UDim.new(1, 0) }
Theme.Text = { Caption = 14, Body = 18, Title = 24, Display = 36 } -- larger than web: phones + TV
Theme.Motion = {
	Fast = TweenInfo.new(0.1, Enum.EasingStyle.Quad, Enum.EasingDirection.Out),
	Base = TweenInfo.new(0.2, Enum.EasingStyle.Quint, Enum.EasingDirection.Out),
	Pop  = TweenInfo.new(0.25, Enum.EasingStyle.Back, Enum.EasingDirection.Out),
}

return table.freeze(Theme)
```

## 11. Galaxy-neon brand layer (optional)

Gaming tools often use a neon variant of the dark theme. It changes **only the semantic layer**; the surfaces stay the same. Values and contrast from [[Dark Mode, Glass and Neon Styles Done Right]] (computed on `#0B0D12`).

| Role | Kit dark | Galaxy-neon | Contrast note |
|---|---|---|---|
| `primary` | `#99B5FE` | cyan `#03EDF7` | `#0A0D13` text on it ≈ 13:1; white on it fails |
| `primary-hover` | `#C2D3FF` | `#5FF4FA` (cyan lightened by eye) | dark text ≈ 14.6:1 (computed 2026-12-01) |
| `accent-2` | — | magenta `#FF40D0` | 6.4:1 on `#0B0D12`: OK for text and icons |
| `brand` | — | violet `#9C6BFF` | 5.5:1: OK for text on `#0A0D13`, re-check on `#1C1F25` |
| `success` | `#66D282` | lime `#8CF834` | 14.4:1 |
| `warning` | `#EEA74B` | orange `#FF8A3F` | 8.3:1 |
| `danger` | `#FF958E` | `#FF958E` (unchanged) | ≈ 9:1 |
| `focus` | `#99B5FE` | cyan `#03EDF7` | ≥ 3:1 against every surface step |
| `glow` (new) | — | `0 0 12px rgb(3 237 247 / 0.45)` | decoration only, never the only state cue |

Not run — check before use.
```css
/* tokens.neon.css — load after tokens.css; activates with data-brand="neon" */
:root[data-brand="neon"][data-theme="dark"],
:root[data-brand="neon"]:not([data-theme="light"]) {
  --color-primary: #03EDF7;
  --color-on-primary: #0A0D13;
  --color-primary-hover: #5FF4FA;
  --color-accent-2: #FF40D0;
  --color-brand: #9C6BFF;
  --color-success: #8CF834;
  --color-warning: #FF8A3F;
  --color-focus: #03EDF7;
  --shadow-glow: 0 0 12px rgb(3 237 247 / 0.45);
}
@media (prefers-contrast: more) {
  :root[data-brand="neon"] { --shadow-glow: none; }
}
```

WinUI equivalent: add a second merged dictionary `Themes/Neon.xaml` that redefines only `AppPrimaryColor`, `AppOnPrimaryColor` and adds `AppAccent2Color` inside the `Dark` theme dictionary; merge it after `AppTokens.xaml` so its keys win.

## Worked example

**Theming the recipe list of a desktop recipe manager (WPF, .NET 9) with this kit — dark theme, kit primary (calm, not neon: list-heavy apps read better without glow).**

Layout: left nav 240 px (`SurfaceBrush` `#0F1217`), list pane 360 px (`BgBrush` `#0A0D13`), detail pane fills the rest (`SurfaceBrush`). Rows 56 px: 32 px thumbnail tile (radius 8, `Surface2Brush` `#15181E`), recipe name 14/20 Semibold `TextBrush` `#FAFAFB`, cook time · servings 12/16 `TextMutedBrush` `#B4B7BE`, 12 px left/right padding, 12 px gap between icon and text.

| Row state | Background | Left indicator | Text | Token(s) |
|---|---|---|---|---|
| Default | transparent | none | text / text-muted | `TextBrush`, `TextMutedBrush` |
| Hover | `#15181E` | none | same | `Surface2Brush` |
| Pressed | `#1C1F25` | none | same | `Surface3Brush` (add to Dark.xaml) |
| Selected | `#13225C` (indigo 950) | 3 × 16 px pill `#99B5FE`, radius 2 | `#FAFAFB` | `PrimarySubtleBrush`, `PrimaryBrush` |
| Keyboard focus | as state + 2 px `#99B5FE` inset ring, radius 4 | — | — | `FocusBrush` |
| Missing-ingredients flag | — | 16 px warning icon `#EEA74B` + text "Missing 2" | — | `WarningBrush` (never colour alone) |

Not run — check before use.
```xml
<!-- Add to Themes/Dark.xaml (and matching keys to Light.xaml) -->
<SolidColorBrush x:Key="Surface3Brush"      Color="#1C1F25"/>
<SolidColorBrush x:Key="PrimarySubtleBrush" Color="#13225C"/>
<SolidColorBrush x:Key="WarningBrush"       Color="#EEA74B"/>

<!-- RecipeRowStyle.xaml -->
<Style x:Key="RecipeRowStyle" TargetType="ListBoxItem">
  <Setter Property="Height" Value="56"/>
  <Setter Property="Padding" Value="12,0"/>
  <Setter Property="FocusVisualStyle" Value="{x:Null}"/>
  <Setter Property="Template">
    <Setter.Value>
      <ControlTemplate TargetType="ListBoxItem">
        <Grid>
          <Border x:Name="Bg" Background="Transparent" CornerRadius="4"/>
          <Border x:Name="Pill" Width="3" Height="16" CornerRadius="2" HorizontalAlignment="Left"
                  Background="{DynamicResource PrimaryBrush}" Visibility="Collapsed"/>
          <Border x:Name="Ring" BorderThickness="2" CornerRadius="4"
                  BorderBrush="{DynamicResource FocusBrush}" Visibility="Collapsed"/>
          <ContentPresenter Margin="{TemplateBinding Padding}" VerticalAlignment="Center"/>
        </Grid>
        <ControlTemplate.Triggers>
          <Trigger Property="IsMouseOver" Value="True">
            <Setter TargetName="Bg" Property="Background" Value="{DynamicResource Surface2Brush}"/>
          </Trigger>
          <Trigger Property="IsSelected" Value="True">
            <Setter TargetName="Bg" Property="Background" Value="{DynamicResource PrimarySubtleBrush}"/>
            <Setter TargetName="Pill" Property="Visibility" Value="Visible"/>
          </Trigger>
          <Trigger Property="IsKeyboardFocused" Value="True">
            <Setter TargetName="Ring" Property="Visibility" Value="Visible"/>
          </Trigger>
        </ControlTemplate.Triggers>
      </ControlTemplate>
    </Setter.Value>
  </Setter>
</Style>
```
Contrast checks for this screen: title `#FAFAFB` on selected `#13225C` ≈ 14.3:1; muted `#B4B7BE` on `#13225C` ≈ 7.4:1 (both computed 2026-12-01); focus ring `#99B5FE` vs `#0A0D13` 9.6:1. Switching to Light swaps the same keys to `#F0F4FE` selected / `#3654CF` pill and nothing in the template changes — the test that the tiers are right.

## What great looks like (starter kit acceptance)

- [ ] Tokens pasted into the project as **one file per stack** (`tokens.css`, `AppTokens.xaml`, `Theme.lua`…) and nothing else defines colours.
- [ ] **All `on-*` pairs re-checked** after any brand change (script in [[Accessibility Checklist]]); results written in a comment at the top of the token file.
- [ ] **Theme switch test passes:** System → Light → Dark → High contrast with no leftover colours on any screen.
- [ ] **Only 2–3 radii, 3 durations and 3–4 shadows actually used** in components (grep the code), even though the kit defines more.
- [ ] **Size tokens used for controls** (heights 28/36/44 or touch 44/48/56), not per-component pixel values.
- [ ] **Preset chosen on purpose:** kit indigo (calm), sleek neutral (SaaS/dev tools), or galaxy-neon (gaming) — never a mix.

## Preset B: sleek neutral (zinc) mapping onto the kit's roles

The kit's own palette is a tinted indigo system. For SaaS/dev-tool products that should look like Linear/Vercel, map the same semantic roles to the neutral ramp from [[What Makes a UI Feel Sleek - Patterns and Recipes]]. Component code stays unchanged.

| Role | Light | Dark | Checked pair (computed 2026-12-01) |
|---|---|---|---|
| `bg` | `#FAFAFA` | `#0A0A0A` | — |
| `surface` | `#FFFFFF` | `#141414` | — |
| `surface-2` | `#F4F4F5` | `#1C1C1C` | — |
| `surface-3` (popover) | `#FFFFFF` + shadow | `#1F1F1F` + border | — |
| `text` | `#18181B` | `#EDEDED` | 17.7:1 on white |
| `text-muted` | `#71717A` | `#8F8F8F` | 4.6:1 on `#FAFAFA`; 5.7:1 on `#141414` |
| `border` | `#E4E4E7` | `#262626` | decorative |
| `border-strong` (inputs) | `#D4D4D8` (+ filled bg) or `#8E8E96` for strict 3:1 | `#333333` / `#525252` | see the 1.4.11 note in [[Accessibility Checklist]] |
| `primary` | `#5E6AD2` | `#7C86FF` | white on light primary 4.7:1; `#0A0A0A` on dark primary 6.3:1 |
| `focus` | `#5E6AD2` | `#7C86FF` | ≥ 3:1 on page and surface |

```css
/* tokens.preset-neutral.css — load instead of the kit's semantic block */
:root { --color-bg:#FAFAFA; --color-surface:#FFFFFF; --color-surface-2:#F4F4F5; --color-surface-3:#FFFFFF;
        --color-text:#18181B; --color-text-muted:#71717A; --color-border:#E4E4E7; --color-border-strong:#D4D4D8;
        --color-primary:#5E6AD2; --color-on-primary:#FFFFFF; --color-primary-hover:#4F5BC4; --color-focus:#5E6AD2; }
:root[data-theme="dark"] { --color-bg:#0A0A0A; --color-surface:#141414; --color-surface-2:#1C1C1C; --color-surface-3:#1F1F1F;
        --color-text:#EDEDED; --color-text-muted:#8F8F8F; --color-border:#262626; --color-border-strong:#333333;
        --color-primary:#7C86FF; --color-on-primary:#0A0A0A; --color-primary-hover:#959DFF; --color-focus:#7C86FF; }
```
Not run — check before use (`--color-primary-hover` values estimated; check contrast of text on hover).

## Size and density tokens (missing from most kits)

| Token | Compact | Default | Comfortable / touch |
|---|---|---|---|
| `size.control.sm` | 24 | 28 | 36 |
| `size.control.md` | 28 | 36 | 44 |
| `size.control.lg` | 36 | 44 | 52 |
| `size.row` (lists/tables) | 32 | 40 | 52 |
| `size.icon` | 16 | 16–20 | 24 |
| `space.inset.card` | 12 | 16 | 24 |

```css
:root { --size-control-sm:28px; --size-control-md:36px; --size-control-lg:44px; --size-row:40px; --inset-card:16px; }
:root[data-density="compact"] { --size-control-sm:24px; --size-control-md:28px; --size-control-lg:36px; --size-row:32px; --inset-card:12px; }
:root[data-density="comfortable"] { --size-control-sm:36px; --size-control-md:44px; --size-control-lg:52px; --size-row:52px; --inset-card:24px; }
.btn { height: var(--size-control-md); padding-inline: calc(var(--size-control-md) * .45); }
```
Windows Fluent controls default to 32 px tall; map `size.control.md` to 32 in XAML (`<x:Double x:Key="AppControlHeight">32</x:Double>`).

## Unity UI Toolkit and Godot versions of the kit

Unity UI Toolkit theme style sheet (USS variables). Not run — check before use.
```css
/* Assets/UI/Themes/KitDark.uss — referenced from KitDark.tss */
:root {
  --color-bg: #0A0D13; --color-surface: #0F1217; --color-surface-2: #15181E; --color-surface-3: #1C1F25;
  --color-text: #FAFAFB; --color-text-muted: #B4B7BE; --color-border: #23272C;
  --color-primary: #99B5FE; --color-on-primary: #0A0D13; --color-danger: #FF958E; --color-focus: #99B5FE;
  --radius-md: 8px; --space-4: 16px;
}
.kit-button { height: 44px; padding: 0 16px; border-radius: var(--radius-md); background-color: var(--color-primary);
              color: var(--color-on-primary); -unity-font-style: bold; border-width: 0; }
.kit-button:hover { background-color: #C2D3FF; }
.kit-button:focus { border-width: 2px; border-color: var(--color-text); }
.kit-button:disabled { opacity: 0.4; }
```
Godot: put the same values in one `Theme` resource (`res://ui/kit_dark.tres`) or generate it with the build script shown in [[Design Systems and Tokens]]; set it on the root Control so every child inherits.

## Flutter and Discord outputs of the same kit

Flutter (Material 3 `ColorScheme` from the kit's dark roles). Not run — check before use.
```dart
import 'package:flutter/material.dart';

const kitDark = ColorScheme(
  brightness: Brightness.dark,
  primary: Color(0xFF99B5FE), onPrimary: Color(0xFF0A0D13),
  secondary: Color(0xFFB4B7BE), onSecondary: Color(0xFF0A0D13),
  error: Color(0xFFFF958E), onError: Color(0xFF0A0D13),
  surface: Color(0xFF0F1217), onSurface: Color(0xFFFAFAFB),
  onSurfaceVariant: Color(0xFFB4B7BE), outline: Color(0xFF767A82), outlineVariant: Color(0xFF23272C),
);

final kitTheme = ThemeData(
  colorScheme: kitDark,
  scaffoldBackgroundColor: const Color(0xFF0A0D13),
  cardTheme: const CardThemeData(                    // CardTheme in older Flutter versions
    elevation: 0, color: Color(0xFF0F1217),
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(12)),
                                  side: BorderSide(color: Color(0xFF23272C))),
  ),
  filledButtonTheme: FilledButtonThemeData(style: FilledButton.styleFrom(minimumSize: const Size(0, 44),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)))),
);
```

Discord bot (embeds take integer colours; Components V2 containers take an `accent_color` integer too — **check** current API field names):
```ts
// generated from the kit: semantic → 0xRRGGBB
export const Kit = {
  primary: 0x99b5fe,   // dark-theme primary reads well on Discord's dark client
  success: 0x66d282, warning: 0xeea74b, danger: 0xff958e,
} as const;
```
Discord renders embeds on both its light and dark themes, so prefer mid-lightness colours that work on both and never put meaning only in the colour bar ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).

## Token decision table: which value to reach for

| You are styling… | Use | Not |
|---|---|---|
| Page background | `bg` | `surface` |
| A card, panel, sidebar | `surface` (+ `border`) | `bg-white`, shadows |
| Hovered row, selected-but-not-focused item | `surface-2` / `primary-subtle` | Accent fill |
| Menus, popovers, tooltips | `surface-3` + `shadow-3` | `surface` with no separation |
| Body text / secondary text | `text` / `text-muted` | `text-disabled` for real content |
| Input borders | `border-strong` | `border` (too faint for 1.4.11) |
| Filled primary button | `primary` + `on-primary` | Hex accent + white without checking |
| Destructive button | `danger` + `on-danger` | Red text on red tint without checking |
| Focus ring | `focus` (2 px, offset 2) | `primary` at low opacity |
| Status chips | Status colour + icon + label | Colour dot alone |

## Second worked example: indie game options menu themed with the kit (Unity UI Toolkit, PC + controller)

| Element | Token use |
|---|---|
| Background | Gameplay blurred/dimmed behind `--color-bg` at 85 % opacity (scrim) |
| Panel | `--color-surface`, radius 12, 1 px `--color-border`, padding 32 |
| Tabs (Gameplay, Video, Audio, Controls, Accessibility) | Text `--color-text-muted`; selected `--color-text` + 3 px `--color-primary` underline |
| Rows | Height 56 (`size.control.lg` + padding for 10-foot use), label 20 px `--color-text`, value right-aligned |
| Focus | Row background `--color-surface-2` + 2 px `--color-focus` left bar + scale 1.02 |
| Sliders | Track `--color-border`, fill `--color-primary`, value label tabular |
| Danger ("Reset all settings") | Ghost button with `--color-danger` text, opens a confirm with Cancel focused |
| Prompt bar | `--color-text-muted` 18 px labels, glyphs 28 px |

Swapping the menu to the galaxy-neon layer (`--color-primary: #03EDF7; --color-on-primary: #0A0D13;`) recolours tabs, sliders and focus without touching UXML. References: [[Sleek Game and Roblox UI References]] (Persona/Metaphor-style menus), [[Game Input and Readability]] (row sizes for controllers).

## Common AI mistakes with token kits

| AI tends to… | Fix |
|---|---|
| Paste the kit, then still write `bg-slate-900` | Use only the semantic utilities (`bg-surface`, `text-muted`) |
| Mix preset A (indigo) and preset B (neutral) values | One preset per product |
| Use the dark accent in light mode | Each mode has its own `primary`/`on-primary` pair |
| Copy shadows `--shadow-1..4` onto every card | Flat cards; shadows on floating layers only |
| Leave `color-scheme` unset | Set it so scrollbars and form controls follow the theme |
| Hard-code heights (`h-[38px]`) | Size tokens |
| Forget the HighContrast dictionary on Windows | Copy the kit's HighContrast block |

## Pitfalls

| Mistake | Fix |
|---|---|
| Components reference `--indigo-700` directly | Only semantic roles in components; primitives only in the theme layer |
| `StaticResource` for theme brushes in WPF/WinUI | `DynamicResource` (WPF) / `ThemeResource` (WinUI) |
| Dark theme = invert the light palette | Re-pick: lighter primary step, stepped surfaces, softer shadows |
| Same hex used as both text and fill without checking | Check each pairing; the table above lists safe ones |
| Forgetting high contrast on Windows | Add a `HighContrast` dictionary mapping to `SystemColor*` resources |
| Renaming shadcn variables | Keep shadcn names, remap values |
| Hard-coding durations in components | Use `--dur-*` so reduced motion can zero them in one place |

## Checklist
- [ ] Brand hue swapped and the 400/700 steps re-checked for contrast.
- [ ] Light, dark and (Windows) high-contrast themes all render every screen.
- [ ] No component uses a primitive token or a hex literal.
- [ ] Focus ring visible on every surface colour.
- [ ] Reduced motion zeroes the duration tokens.
- [ ] Token file committed and versioned; changes noted in a changelog.

## FAQ

**How do I change the brand colour?**
Pick a new hue, regenerate the 400 and 700 steps at the same OKLCH lightness (0.78 and 0.50), then re-check `on-primary` contrast: white on the 700 step (≥ 4.5:1), near-black on the 400 step. Everything else follows. See [[Colour & Palette Tools]].

**Why not use the neon cyan as the primary everywhere?**
Cyan is so light that white text on it fails; it also tires the eye over large areas. Use it for the gaming tools' accent and focus, and keep security apps on the calmer indigo primary.

**Can I use these tokens with shadcn/ui?**
Yes — keep shadcn's variable names (`--primary`, `--primary-foreground` and so on) and point them at the kit's values. Don't rename shadcn's variables or its components break.

**Why does the CSS define dark values twice?**
Once for "follow the OS" (`prefers-color-scheme`) and once for an explicit `data-theme="dark"` choice. Generate both from one source with Style Dictionary to avoid drift ([[Design Systems and Tokens]]).

**WPF or WinUI: which theme approach?**
WinUI: `ThemeDictionaries` + `{ThemeResource}`, free light/dark/high-contrast. WPF: two dictionaries with identical keys swapped at runtime + `{DynamicResource}`, or .NET 9 `ThemeMode` for Fluent system brushes.

**Do Roblox text sizes really differ from web?**
Yes — phones and TVs need larger text; the theme table starts body at 18 px. Use console targets from [[Game Input and Readability]].

**Where are the per-state values for each control?**
In [[Component State Matrix]]; expected keyboard and ARIA behaviour in [[UI Component Behaviour Specs - Inputs and Selection]].
**Which preset should a Discord bot dashboard use?**
Preset B (neutral) in dark, with a brand accent; it sits better beside Discord's client than the indigo-tinted kit. See [[Discord Bot Dashboard and Website UI References]].

**Can I use the kit in SwiftUI or Compose?**
Yes: map the semantic roles to asset-catalog colours (SwiftUI) or a `darkColorScheme`/`lightColorScheme` (Compose); code for both is in [[Design Systems and Tokens]].
**Why do inputs use `border-strong` but cards use `border`?**
Input boundaries identify a control and need 3:1 (WCAG 1.4.11); card borders are decorative grouping and can be subtle.

## Unverified / changes fast
- DTCG Resolver module tool support varies by tool (Style Dictionary, Tokens Studio); not tested here.
- WinUI system brush names are from the WinUI theme resources as of Windows App SDK 1.x/2.x; check `generic.xaml` for your version.
- Tailwind v4 `@custom-variant` syntax is as documented for v4.x; re-check if a v5 ships.
- **Updated 2026-12-01:** neon `primary-hover` `#5FF4FA` with `#0A0D13` text computed at ≈ 14.6:1, and the worked example's selected-row pairs at `#FAFAFB`/`#13225C` ≈ 14.3:1 and `#B4B7BE`/`#13225C` ≈ 7.4:1 (WCAG formula, 2026-12-01). The hover colour itself is still an eyeballed lightening of cyan.
- Preset B hover colours (`#4F5BC4`, `#959DFF`) are estimates.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — shadcn/ui `globals.css` as a live example of the semantic-pair pattern.
- [[Reference Repos - Windows Desktop Apps]] — WPF UI and PowerToys theme dictionaries for WPF/WinUI.
- [[UI Component Behaviour Specs - Inputs and Selection]] — what each themed control must do.
- [[Tailwind CSS v4 and Component Libraries]] — `@theme inline` and the dark variant in a real project.
- WinUI Gallery (theme resources browser) — https://github.com/microsoft/WinUI-Gallery
- Fluent 2 — https://fluent2.microsoft.design/
- shadcn/ui theming — https://ui.shadcn.com/docs/theming
- Design Tokens Community Group — https://www.designtokens.org/
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — source of preset B and the sleek CSS/Tailwind/XAML token recipes.
- [[Sleek SaaS and Web App UI References]] — products whose palettes preset B approximates.
- [[Sleek Game and Roblox UI References]] — game menus to theme with the kit.

## Sources
- Tailwind CSS – Theme variables (v4.3, namespaces, defaults; checked 2026-11): https://tailwindcss.com/docs/theme
- shadcn/ui – Theming (variable names, oklch defaults, `--radius: 0.625rem`; checked 2026-11): https://ui.shadcn.com/docs/theming
- Design Tokens Format Module 2025.10 (colour, dimension, duration, cubicBezier, shadow syntax; checked 2026-11): https://www.designtokens.org/tr/2025.10/format/
- Material Components Android – Motion (easing values; checked 2026-11): https://github.com/material-components/material-components-android/blob/master/docs/theming/Motion.md
- Microsoft Learn – XAML theme resources: https://learn.microsoft.com/en-us/windows/apps/develop/platform/xaml/xaml-theme-resources
- Microsoft Learn – Motion in Windows (`cubic-bezier(0,0,0,1)` entrance; checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/motion
- Palette hex and contrast values: computed locally 2026-11-27 (OKLab matrices, WCAG 2.x luminance).
- Unity – UI Toolkit USS custom properties (variables): https://docs.unity3d.com/Manual/UIE-USS-CustomProperties.html
- Contrast values in preset B and the updated unverified items: computed locally 2026-12-01 (WCAG 2.x formula).

## Related
- [[Visual Design Fundamentals]] — where the scales come from
- [[Design Systems and Tokens]] — tiers, naming, governance
- [[Component State Matrix]] — how each component uses these tokens per state
- [[Dark Mode, Glass and Neon Styles Done Right]]
- [[Modern Windows Look and Fluent Design]] · [[Desktop Starter Template]] · [[UI Development]]
- [[Colour & Palette Tools]] · [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Sleek SaaS and Web App UI References]]
