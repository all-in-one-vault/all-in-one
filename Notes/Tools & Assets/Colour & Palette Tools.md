---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, colour]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "Palette generators (Coolors, Realtime Colors, Huemint, Adobe Color, uicolors, Radix Colors, OKLCH tools), contrast and colour-blindness checkers (WebAIM, APCA, Colour Contrast Analyser, Stark), the WCAG numbers, and how to turn a palette into tokens for WPF, WinUI, CSS/Tailwind and Roblox."
use-when: ["choosing a colour palette for an app, website or game", "checking text and icon contrast", "building light and dark themes", "making rarity or status colours readable for colour-blind players", "turning a palette into code tokens"]
stack: [wpf, winui, css, tailwind, roblox, figma]
level: beginner
verified: 2026-11-27
---

# Colour & Palette Tools

Tools for generating palettes, previewing them on real layouts, building tonal scales, and checking text stays readable — plus how to get the result into code.

> [!summary] TL;DR
> - **Generate:** Coolors (fast, lock-and-spacebar), Huemint (palette fitted to a layout), Adobe Color (harmony rules, extract from image).
> - **Preview:** Realtime Colors shows your palette on a live sample site and exports CSS variables.
> - **Scales for UI:** don't hand-pick 10 shades — use **Radix Colors** (12-step scales designed for contrast, MIT), **uicolors.app** / Tailwind palette generators, or an **OKLCH** picker so lightness steps are even.
> - **Check:** WebAIM (WCAG 2), APCA (WCAG 3 draft), **Colour Contrast Analyser** (free desktop app — samples any pixel, great for WPF/WinUI/games), Stark in Figma.
> - **Numbers:** AA = **4.5:1** body text, **3:1** large text (≥ 24 px or ≥ 18.66 px bold) and UI graphics/icons. Don't round up.
> - **Games:** never rely on colour alone (rarity, team, status) — add icon, label, shape or pattern.

## Use this note when
- Picking a brand or UI palette, or a set of rarity/status colours for a game.
- Building light/dark themes for a desktop app or site.
- Checking contrast before shipping.
- Wrong note? For colour *theory* and hierarchy see [[Visual Design Fundamentals]]; for tokens architecture see [[Design Systems and Tokens]]; for display colour science (saturation, gamma, HDR) see [[Display Colour and Vibrance APIs]] and [[HDR, Monitors and Multi-Monitor]].

## Palette generators and previewers

| Name | What it's for | Free/Paid | Licence / terms | Link |
|---|---|---|---|---|
| **Coolors** | Press space to generate a palette and lock the colours you like. Also has palette explore, image picker, contrast checker, visualiser, gradients, Tailwind colours. Figma and Adobe plugins, mobile apps | Free (limits: about 10 saved palettes, 1 project, 5-colour palettes). Pro unlocks more | Proprietary. The colours themselves aren't copyrightable | https://coolors.co/ |
| **Realtime Colors** | Previews your text, background, primary, secondary and accent colours on a live sample website. Exports CSS variables (and Tailwind config) | Free, no sign-up | Proprietary | https://realtimecolors.com/ |
| **Huemint** | Machine-learning palettes generated for a *specific* layout (logo, site, graphic). You can upload flat-colour designs | Free | Proprietary | https://huemint.com/about/ |
| **Coolors Palette Visualizer** | Shows a palette on sample designs (accepts SVG upload) | Free | Proprietary | https://coolors.co/visualizer |
| **Adobe Color** | Colour wheel with harmony rules (analogous, triadic…), extract palette/gradient from a photo, accessibility tools (CVD conflict checker) | Free with Adobe ID | Proprietary | https://color.adobe.com |
| **Khroma** | Learns your taste from 50 picks, then generates pairings | Free | Proprietary | https://www.khroma.co |
| **Paletton** | Classic colour-scheme designer | Free | Proprietary | https://paletton.com |
| **uicolors.app** | Generate a full Tailwind-style 50–950 scale from one hex value; exports Tailwind/CSS/SCSS | Free + paid extras (**unverified**) | Proprietary | https://uicolors.app |
| **Tailwind CSS default palette** | Tested 50–950 scales for 22 hues; v4 defines them in **OKLCH** | Free | MIT | https://tailwindcss.com/docs/colors |
| **Radix Colors** | 12-step light and dark scales per hue with defined roles (1–2 backgrounds, 3–5 component, 6–8 borders, 9–10 solid, 11–12 text). Designed so step 11/12 text passes contrast on steps 1–2 | Free | MIT | https://www.radix-ui.com/colors |
| **Open Color** | Simple 10-step palette for UI | Free | MIT | https://yeun.github.io/open-color/ |
| **Adobe Leonardo** | Generate colours by **target contrast ratio** against a background, for adaptive themes | Free, open source | Apache 2.0 | https://leonardocolor.io |
| **Huetone / OKLCH.com** | Build perceptually even scales in LCH/OKLCH; check APCA as you go | Free | Open source (Huetone MIT — **unverified**) | https://huetone.ardov.me , https://oklch.com |
| **Material Theme Builder** | Generate a full Material 3 light/dark scheme from a seed colour (exports Compose, Flutter, CSS) | Free | Apache 2.0 | https://material-foundation.github.io/material-theme-builder/ |

## Contrast and accessibility checkers

| Name | What it's for | Free/Paid | Notes | Link |
|---|---|---|---|---|
| **WebAIM Contrast Checker** | The standard WCAG 2 checker. Pass/fail for AA and AAA on normal text, large text and graphics, with lightness sliders | Free | Uses WCAG 2.x ratios | https://webaim.org/resources/contrastchecker/ |
| WebAIM Link Contrast Checker | Tests link text, body text and background together | Free | | https://webaim.org/articles/contrast/ |
| **Colour Contrast Analyser (TPGi)** | Desktop app (Windows/macOS) with an eyedropper that samples **any pixel on screen** — ideal for WPF/WinUI apps, Roblox and game screenshots | Free | WCAG 2 ratios; includes CVD simulation | https://www.tpgi.com/color-contrast-checker/ |
| **shadcn contrast checker** | Shows the **APCA** score next to the WCAG ratio | Free | APCA is the proposed WCAG 3 method and not yet required | https://www.shadcn.io/tools/contrast-checker |
| **APCA calculator (Myndex)** | Official APCA Lc values (e.g. Lc 75 for body, Lc 60 for large) | Free | Draft method | https://apcacontrast.com |
| **Chrome DevTools** | Built-in contrast info, with an experimental APCA option; **Rendering → Emulate vision deficiencies** (protanopia, deuteranopia, tritanopia, achromatopsia, blurred vision) | Free | Works for Electron apps too | https://web.dev/articles/color-and-contrast-accessibility?hl=en |
| **Stark** (Figma/Sketch/browser) | Contrast, CVD simulation, focus order annotations | Freemium | | https://www.getstark.co |
| **Color Oracle** | Full-screen colour-blindness simulator for Windows/macOS/Linux | Free | | https://colororacle.org |
| **Windows colour filters** | Settings → Accessibility → Color filters (greyscale, red-green, blue-yellow) | Built in | Quick test of any app or game | — |
| **Accessibility Insights for Windows** | Automated checks for WPF/WinUI incl. contrast | Free (Microsoft) | | https://accessibilityinsights.io |

## WCAG numbers to remember

| Level | Normal text | Large text (≥ 24 px, or ≥ 18.66 px bold) / UI graphics and icons |
|---|---|---|
| AA | **4.5:1** | 3:1 |
| AAA | 7:1 | 4.5:1 |

No rounding up: `#777777` on white is 4.47:1 and **fails** AA. `#767676` on white is about 4.54:1 and passes — the lightest grey that passes on pure white.

Also: **focus indicators** and **non-text contrast** (input borders, toggle tracks, chart lines) need 3:1 against adjacent colours (WCAG 2.2 SC 1.4.11 / 2.4.13 — 2.4.13 is AAA).

## How the contrast ratio is calculated (so an AI can check in code)

WCAG 2 contrast = `(L1 + 0.05) / (L2 + 0.05)`, where L1 is the lighter colour's relative luminance. Relative luminance linearises each sRGB channel, then weights them `0.2126 R + 0.7152 G + 0.0722 B`. Useful as a unit test over your theme tokens so a token change can't silently break AA.

Not run — check before use.

```csharp
static double Channel(byte c)
{
    double s = c / 255.0;
    return s <= 0.04045 ? s / 12.92 : Math.Pow((s + 0.055) / 1.055, 2.4);
}

static double Luminance(byte r, byte g, byte b) =>
    0.2126 * Channel(r) + 0.7152 * Channel(g) + 0.0722 * Channel(b);

static double ContrastRatio((byte r, byte g, byte b) a, (byte r, byte g, byte b) b)
{
    double la = Luminance(a.r, a.g, a.b), lb = Luminance(b.r, b.g, b.b);
    double hi = Math.Max(la, lb), lo = Math.Min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
}

// Example test: text token on surface token must be >= 4.5
// Assert.True(ContrastRatio((0xF2,0xF2,0xF2), (0x1E,0x1E,0x1E)) >= 4.5);
```

WCAG 2.x uses the 0.04045 threshold in current wording (older text said 0.03928; the difference never changes a pass/fail in practice).

## Colour-blind-safe palettes for games and charts

| Palette | Colours (hex) | Licence | Use |
|---|---|---|---|
| **Okabe–Ito** (8 colours) | `#000000` `#E69F00` `#56B4E9` `#009E73` `#F0E442` `#0072B2` `#D55E00` `#CC79A7` | Published research palette; free to use | Team colours, chart series, map markers |
| **Paul Tol "bright"** | `#4477AA` `#EE6677` `#228833` `#CCBB44` `#66CCEE` `#AA3377` `#BBBBBB` | Free to use (from Tol's technical note) | Charts and status sets (**unverified** exact hexes — check Tol's page) |
| **IBM Carbon categorical** | 14-colour sequence ordered for distinguishability | Apache 2.0 (Carbon) | Dashboards |
| **Viridis / Cividis** | Continuous ramps | CC0 / BSD-style (matplotlib) | Heatmaps, damage gradients |

A practical rarity ramp that survives red-green colour blindness when paired with labels and frame shapes:

| Rarity | Fill | Frame / shape cue | Label |
|---|---|---|---|
| Common | `#9CA3AF` grey | Plain square frame | "Common" |
| Uncommon | `#22C55E` green | Rounded frame | "Uncommon" |
| Rare | `#3B82F6` blue | Frame + 1 gem | "Rare" |
| Epic | `#A855F7` purple | Frame + 2 gems | "Epic" |
| Legendary | `#F59E0B` amber | Frame + rays/sunburst | "Legendary" |
| Mythic | `#EF4444` red + gradient to `#F59E0B` | Animated rays + sparkles | "Mythic" |

In greyscale, green and amber land close together; the gem count and animation keep them apart.

## Palette licensing (yes, it comes up)

- **Colour values are not copyrightable.** A hex code, or a set of five, isn't protected; you can use any palette you find on Coolors or Adobe Color.
- **Colour can be a trademark** in narrow cases (a specific brand colour in a specific trade context). Don't build a store page that copies a famous brand's colour + layout combination as trade dress.
- **Pantone** colour *libraries* in design apps are licensed. Adobe removed the free Pantone books from Creative Cloud in 2022; Pantone Connect is a paid plugin (**unverified** 2026 price). You don't need Pantone for screen work — it's for print.
- **Palette tools' exports** (Tailwind config, CSS) are yours to ship; Radix Colors and Tailwind palettes are MIT.

## Turning a palette into code

Snippets below follow each platform's documented pattern; not compiled.

**CSS / Tailwind v4 (OKLCH tokens):**

```css
@theme {
  --color-brand-500: oklch(0.65 0.20 145);   /* e.g. a green near #58CC02 */
  --color-brand-600: oklch(0.57 0.19 145);
  --color-surface: oklch(0.98 0 0);
  --color-text: oklch(0.21 0 0);
}
@media (prefers-color-scheme: dark) {
  :root { --color-surface: oklch(0.18 0 0); --color-text: oklch(0.95 0 0); }
}
```

**WPF** — theme dictionaries you swap at runtime:

```xml
<!-- Themes/Dark.xaml -->
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation">
  <Color x:Key="BrandColor">#FF58CC02</Color>
  <SolidColorBrush x:Key="BrandBrush" Color="{StaticResource BrandColor}"/>
  <SolidColorBrush x:Key="SurfaceBrush" Color="#FF1E1E1E"/>
  <SolidColorBrush x:Key="TextBrush" Color="#FFF2F2F2"/>
</ResourceDictionary>
```

Use `DynamicResource` in controls so swapping the merged dictionary re-themes live. .NET 9+ WPF also ships a Fluent theme (`ThemeMode`) that follows the system light/dark setting. See [[Modern Windows Look and Fluent Design]].

**WinUI 3** — put brushes in `ThemeDictionaries` (`Light`, `Dark`, `HighContrast`) and read the user's accent colour with `new UISettings().GetColorValue(UIColorType.Accent)`. Always support **High Contrast** by using system brushes in that dictionary.

**Roblox (Luau):**

```lua
local Palette = {
    Brand   = Color3.fromHex("58CC02"),
    Gold    = Color3.fromHex("FFC800"),
    Danger  = Color3.fromHex("FF4B4B"),
    Ink     = Color3.fromHex("1F2937"), -- text stroke colour
}
return Palette
```

## Applying this to Roblox and game UI
- Chunky simulator UI (bright fills, thick dark strokes, white text) usually passes contrast easily **if** the text has a dark `UIStroke`. Check the text against the fill colour.
- Use a CVD (colour-blindness) simulator or just a greyscale screenshot. Never use colour alone to mark rarity: add an icon, a label or a border style too.
- Common rarity ramp (grey → green → blue → purple → gold → red) fails for red-green colour blindness between green and gold/red — add names ("Rare", "Epic") and distinct frames.
- Small phone screens make low-contrast secondary text unreadable, so aim for AA on everything players need to read.
- Bright game worlds change the background behind HUD elements every second: put HUD text on a solid or semi-opaque panel, not bare.
- Get a base palette from Coolors or Huemint, test it on a real layout with Realtime Colors (apps) or a Studio mock-up (games), then confirm the numbers in WebAIM or Colour Contrast Analyser.

## Applying this to desktop utilities (tray tools, security apps)
- Follow the **system theme** (light/dark) and **accent colour** by default; offer an override.
- For a gaming utility, a dark theme with one saturated accent reads "gamer" without hurting readability. Keep body text near-white on near-black (not pure `#000000`).
- Security apps: reserve red for destructive/danger and amber for warnings; don't use red as a brand colour or alerts lose meaning. See [[Accessibility and UX of Security Apps]].
- Test in **Windows High Contrast / Contrast themes**; custom colours must yield to system colours there.

## Decision guide

| Need | Tool |
|---|---|
| A quick brand palette | Coolors → Realtime Colors preview |
| A palette that fits an existing logo/layout | Huemint or Adobe Color "extract from image" |
| Full UI scales with light/dark | Radix Colors or Tailwind palette (or uicolors from your brand hex) |
| Colours guaranteed to meet a contrast target | Adobe Leonardo |
| Check a native app or game screenshot | Colour Contrast Analyser |
| Check in Figma | Stark or Contrast plugin |
| Material/Android theme | Material Theme Builder |

## Worked example — palette for a screenshot tool and its promo art

Product: a dark-first WinUI screenshot and annotation tool; the same palette also drives the website and store art.

1. **Pick the accent.** The product should feel lively next to grey screenshots, so one vivid accent: magenta `#FF3D7F` to violet `#7C4DFF` gradient for brand art only; a single solid accent `#7C4DFF` for UI.
2. **Build scales, not single colours.** Put `#7C4DFF` into uicolors.app → 50–950 scale. Neutral greys from Radix "Slate" (MIT) dark scale.
3. **Assign roles (dark theme):**

| Token | Value | Check |
|---|---|---|
| `Surface` | `#101018` | — |
| `SurfaceRaised` | `#1A1A26` | — |
| `TextPrimary` | `#F2F2F7` on `#101018` | about 17:1, AAA |
| `TextSecondary` | `#A1A1B5` on `#101018` | about 7.6:1, AAA (**re-check** with WebAIM) |
| `Accent` (fills, toggles) | `#7C4DFF` on `#101018` | about 4.3:1 — passes 3:1 for UI graphics, **fails 4.5:1 for small text** |
| `AccentText` (links on dark) | `#B39DFF` on `#101018` | about 8:1, passes |
| `Danger` | `#FF5C5C` | Only for "delete all captures" |

The trap caught here: the brand violet is fine for a toggle track but not for small link text, so a lighter `AccentText` token is added. Exact ratios above are estimates — run the C# check or WebAIM before shipping.

4. **Test with real screens.** Colour Contrast Analyser on the running app (eyedropper on actual pixels, since Mica/acrylic backgrounds change the real colour). Windows colour filters → greyscale: the "enabled" state must still read (it also has a check icon and the word "On").
5. **High Contrast.** In `ThemeDictionaries`, the `HighContrast` dictionary maps every token to `SystemColor*` brushes. Turn on a Contrast theme and click through every page.
6. **Export tokens.** One `tokens.json` → generated `Colors.xaml` (WinUI), `tokens.css` (website, OKLCH), and a Luau `Palette` module if the brand appears in a Roblox promo game.
7. **Store art.** The gradient goes on the super hero art and website hero only — screenshots show the real UI with the real tokens.

## What great looks like (acceptance checklist)

- [ ] **Roles, not raw colours:** every colour in the code is a token with a role (`surface`, `surface-raised`, `text`, `text-muted`, `border`, `accent`, `accent-text`, `success`, `warning`, `danger`, `focus`), defined once per theme.
- [ ] **Every text/background pair used in the UI passes WCAG 2 AA** (4.5:1 body, 3:1 large text and UI graphics) — proven by an automated test over the token pairs, not eyeballed.
- [ ] **Focus ring** visible on every surface (3:1 against neighbours).
- [ ] **Light, dark and high-contrast** all designed (high contrast = system colours on Windows; `forced-colors` media query on web).
- [ ] **State colours never alone:** success/warning/error also carry an icon and text; rarity/team colours also carry shape or label.
- [ ] **Scales are perceptually even** (built in OKLCH or from Radix/Tailwind), so hover/pressed steps look consistent across hues.
- [ ] **Brand accent has two forms** where needed: a fill accent and a text-safe accent.
- [ ] **Charts** use a categorical palette tested for colour-vision deficiency, with ≤ 7 series before grouping into "Other" ([[Data Visualisation and Chart Design]]).
- [ ] **One source of truth** (`tokens.json`) generates CSS, XAML, Luau, Swift/Kotlin — no hand-copied hex values drifting between platforms.
- [ ] **Checked on the running product** (eyedropper on real pixels) with Mica/acrylic/blur effects active.

## One tokens file → every platform (Node script, not run — check before use)

```json
{
  "light": {
    "surface": "#FFFFFF", "surfaceRaised": "#F6F7F9", "text": "#111827", "textMuted": "#4B5563",
    "border": "#D1D5DB", "accent": "#6D28D9", "accentText": "#5B21B6", "danger": "#B91C1C", "focus": "#2563EB"
  },
  "dark": {
    "surface": "#0F1115", "surfaceRaised": "#181B22", "text": "#F3F4F6", "textMuted": "#A1A7B3",
    "border": "#2B303B", "accent": "#8B5CF6", "accentText": "#C4B5FD", "danger": "#F87171", "focus": "#60A5FA"
  }
}
```

```js
// tools/build-tokens.mjs — node tools/build-tokens.mjs
import { readFile, writeFile, mkdir } from "node:fs/promises";

const tokens = JSON.parse(await readFile("design/tokens.json", "utf8"));
const kebab = (s) => s.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
await mkdir("generated", { recursive: true });

// CSS custom properties (light default, dark via media query and [data-theme])
const cssBlock = (t) => Object.entries(t).map(([k, v]) => `  --${kebab(k)}: ${v};`).join("\n");
await writeFile("generated/tokens.css",
`:root {\n${cssBlock(tokens.light)}\n}
@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n${cssBlock(tokens.dark)}\n  }\n}
:root[data-theme="dark"] {\n${cssBlock(tokens.dark)}\n}\n`);

// WinUI ThemeDictionaries
const xamlBrushes = (t) => Object.entries(t)
  .map(([k, v]) => `      <SolidColorBrush x:Key="${k[0].toUpperCase() + k.slice(1)}Brush" Color="${v}"/>`).join("\n");
await writeFile("generated/Colors.xaml",
`<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <ResourceDictionary.ThemeDictionaries>
    <ResourceDictionary x:Key="Light">\n${xamlBrushes(tokens.light)}\n    </ResourceDictionary>
    <ResourceDictionary x:Key="Dark">\n${xamlBrushes(tokens.dark)}\n    </ResourceDictionary>
  </ResourceDictionary.ThemeDictionaries>
</ResourceDictionary>\n`);

// Roblox Luau module (dark theme only — most Roblox UI is single-theme)
const luau = Object.entries(tokens.dark)
  .map(([k, v]) => `\t${k} = Color3.fromHex("${v.slice(1)}"),`).join("\n");
await writeFile("generated/Palette.luau", `--!strict\nreturn table.freeze({\n${luau}\n})\n`);
console.log("tokens generated");
```

Add a `HighContrast` dictionary by hand that maps to `SystemColor*` resources — generated colours must not override high-contrast themes. Bigger systems can use **Style Dictionary** or **Tokens Studio** (Figma) instead of a hand-rolled script ([[Design Tokens Starter Kit - CSS, Tailwind and XAML]]).

## Contrast unit test over tokens (TypeScript + Vitest, not run — check before use)

```ts
// tests/contrast.test.ts
import { describe, expect, it } from "vitest";
import tokens from "../design/tokens.json";

const lin = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
};
const ratio = (a: string, b: string) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

const pairs: [fg: string, bg: string, min: number][] = [
  ["text", "surface", 4.5], ["text", "surfaceRaised", 4.5],
  ["textMuted", "surface", 4.5], ["accentText", "surface", 4.5],
  ["accent", "surface", 3], ["border", "surface", 1.5],   // decorative borders; inputs need 3:1 — use a stronger token
  ["focus", "surface", 3], ["danger", "surface", 4.5],
];

for (const theme of ["light", "dark"] as const) {
  describe(theme, () => {
    for (const [fg, bg, min] of pairs) {
      it(`${fg} on ${bg} >= ${min}`, () => {
        const t = tokens[theme] as Record<string, string>;
        expect(ratio(t[fg], t[bg])).toBeGreaterThanOrEqual(min);
      });
    }
  });
}
```

Run it in CI so a designer's token tweak that breaks contrast fails the build.

## Generating an even OKLCH scale in code (culori, not run — check before use)

```ts
// npm i culori
import { formatHex, oklch, clampChroma } from "culori";

/** 11-step scale (50..950) from one brand colour, keeping hue, easing chroma at the ends. */
export function scaleFrom(hex: string) {
  const base = oklch(hex)!;
  const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
  const L = [0.97, 0.94, 0.88, 0.80, 0.71, 0.62, 0.54, 0.46, 0.38, 0.30, 0.22];
  return Object.fromEntries(steps.map((s, i) => {
    const edge = Math.min(i, steps.length - 1 - i) / 5;          // 0 at ends, 1 in the middle
    const c = (base.c ?? 0) * (0.35 + 0.65 * Math.min(1, edge));
    return [s, formatHex(clampChroma({ mode: "oklch", l: L[i], c, h: base.h }, "oklch"))];
  }));
}
```

`clampChroma` keeps colours inside sRGB; without it, saturated blues and greens at mid lightness fall out of gamut and get clipped differently by each browser.

## Dark-mode colour rules (quick reference)

| Rule | Why |
|---|---|
| Surfaces from about `#0F1115` to `#1E2230`, lighter = higher elevation | Shadows don't read on dark; lightness does |
| Text `#E5E7EB`–`#F3F4F6`, not `#FFFFFF` | Reduces halation on OLED and for astigmatism |
| Desaturate and lighten accents ~10–20% vs light theme | Saturated colours vibrate on dark |
| Status colours lighter (red-400 not red-600) | Dark red on near-black fails contrast |
| Borders subtle (`#2B303B`), but inputs keep a 3:1 boundary | WCAG 1.4.11 non-text contrast |
| Images and illustrations get a dark variant or a soft surround | White-background PNGs glare |

More in [[Dark Mode, Glass and Neon Styles Done Right]].

## Palettes for games (beyond UI)

| Approach | Tooling | When |
|---|---|---|
| **Limited palette** (8–32 colours) | Lospec palette list (e.g. PICO-8, Endesga 32, Resurrect 64 — check each palette's credit request) | Pixel art, strong identity, cheap consistency |
| **Value-first** (design in greyscale, then colour) | Krita/Photoshop greyscale filter, Windows colour filter | Readability of characters vs background |
| **Gradient-map / colour ramp per biome** | Engine colour grading (Godot Environment adjustments, Unity URP colour grading LUT, Roblox `ColorCorrectionEffect`) | 3D worlds that need mood changes without new textures |
| **Palette texture atlas** (one 64×64 image of swatches, UVs into it) | Blender + Imphenzia-style workflow | Low-poly Roblox/indie 3D: one material for all props |
| **Team/faction colours** | Okabe–Ito or Tol picks + shape cues | Multiplayer readability |

Contrast for gameplay: the player character and interactables should be the highest value contrast in the scene; background props lower contrast and less saturated ([[Game Input and Readability]]).

## Second worked example — colours for a Discord bot's embeds and web dashboard

1. **Constraints:** embeds render on Discord's dark (and light) themes; the embed's left colour bar is decorative, text colour inside embeds is controlled by Discord, not by the bot.
2. **Palette roles:** `info #5865F2`-adjacent blue was rejected to avoid looking like an official Discord message; instead brand teal `#14B8A6` for info, amber `#F59E0B` for warnings, red `#EF4444` for moderation actions, green `#22C55E` for success. Each embed **also** starts its title with an icon/emoji and a word ("Warning:", "Banned:") so colour isn't the only signal.
3. **Components V2 / buttons:** button styles are Discord-defined (Primary, Secondary, Success, Danger) — use the style that matches meaning; don't fight it with custom images. See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].
4. **Dashboard:** the same four status colours become tokens in the web dashboard's `tokens.json`, plus neutral Slate scales from Radix (MIT). The contrast test above runs in CI.
5. **Charts:** moderation stats use the Okabe–Ito palette, with direct labels on lines.
6. **Check:** screenshot embeds in Discord light and dark themes, run Colour Contrast Analyser on the dashboard, greyscale check for the status badges.
7. **Reference designs:** [[Discord Bot Dashboard and Website UI References]].

## Common AI mistakes with colour

| Mistake | Fix |
|---|---|
| Inventing contrast ratios ("about 4.6:1") without computing | Compute with the formula/test above or WebAIM |
| Using Tailwind `gray-400` text on white | Fails AA; `gray-600`+ for body text on white |
| One `primary` token for both buttons and links | Add a text-safe accent |
| Dark mode by inverting light colours | Re-derive surfaces by elevation; desaturate accents |
| Red/green as the only pass/fail indicator | Add icons and words |
| Hard-coded hex values in components | Tokens only; lint for raw hex in components |
| Ignoring `forced-colors` / Windows High Contrast | Test it; use system colours there |
| Writing bare hex codes in Obsidian notes | Wrap in backticks |

## Pitfalls
- **Rounding contrast ratios up** (4.47 is a fail).
- **Pure black on pure white everywhere** — causes glare and halation for some users; use near-black/near-white.
- **Dark mode = inverted light mode.** Desaturate accents and raise surface lightness for elevation instead.
- **Placeholder text too light** — often fails 4.5:1; never use placeholder as the only label.
- **Gradients behind text** — check contrast at the *worst* point of the gradient.
- **Colour-only status** (red/green dots for "connected").
- **Ignoring High Contrast mode** on Windows; hard-coded colours become invisible.
- **Writing hex codes bare in Obsidian notes** — `#FF4B4B` must be in backticks or it becomes a tag.
- **Checking contrast on the design file, not the app** — Mica, acrylic and transparency change the real background. Sample the running app.
- **One accent token for both fills and text** — saturated accents often pass 3:1 but fail 4.5:1. Keep a separate text-safe accent.

## FAQ

**Can I use a palette I found on Coolors in a paid app?** Yes. Colour values aren't copyrightable, and Coolors doesn't restrict use of the colours. Just don't copy a famous brand's colour-and-layout combination.

**Do I need WCAG AA in a game?** No law requires it for most indie games (UK, US or EU), but platform reviewers and players notice unreadable text. Aim for AA on anything players must read; see [[Game Input and Readability]].

**WCAG 2 or APCA?** Ship against WCAG 2 ratios (they are what audits and laws reference in 2026) and use APCA as a second opinion for dark themes, where WCAG 2 is known to be less accurate.

**How do I check contrast in Roblox UI?** Screenshot the Studio play-test on a phone emulator and use Colour Contrast Analyser's eyedropper on the text and its fill. Add a dark `UIStroke` to white text on bright fills.

**What's the lightest grey that passes on white?** `#767676` (about 4.54:1). `#777777` fails at 4.47:1.

**Is Pantone needed for my brand?** Only for print. For apps, websites and games, hex/OKLCH tokens are enough.

**How do I keep light and dark themes in sync?** Define roles (surface, text, accent, border) once, with a value per theme, in one tokens file that generates platform code. See [[Design Systems and Tokens]].

**How many colours does a UI really need?** One neutral scale (11–12 steps), one accent scale, and four status colours (success, warning, danger, info) — each with light and dark values. Everything else is a role mapped onto those.

**Is it fine to use Discord's or another platform's brand colour in my bot or app?** Using it to *match* their UI is common, but don't make your product look like an official message or app from that company (trademark and trust issues).

**Do I need P3 / wide-gamut colours?** Optional on the web (`color(display-p3 …)` or OKLCH values beyond sRGB with a fallback). Keep tokens in sRGB unless the brand specifically benefits; Windows desktop and Roblox are effectively sRGB.

## Unverified / changes fast
- Coolors free-tier limits; uicolors paid extras; Huetone licence.
- culori API names (`clampChroma` signature) and Style Dictionary/Tokens Studio formats — check current docs.
- Lospec palettes' individual credit requests.
- APCA thresholds (draft; may change before WCAG 3).
- WPF Fluent theme API details per .NET version.

## Real-world references
- [[UI Inspiration Galleries]] — real palettes in shipped apps and games.
- [[Standards, RFCs and Specs Every App Developer Meets]] — WCAG and colour-related specs.
- [[Dashboard and Settings Screen References]] — dark settings UIs to compare token choices against.
- WCAG 2.2 Understanding 1.4.3 (contrast minimum): https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- WebAIM contrast checker: https://webaim.org/resources/contrastchecker/
- Radix Colors (MIT scales): https://www.radix-ui.com/colors
- TPGi Colour Contrast Analyser: https://www.tpgi.com/color-contrast-checker/

## Sources
- Okabe–Ito palette, Paul Tol palettes, Pantone/Adobe 2022 change, WCAG luminance formula: from knowledge, not re-checked 2026-11-28
- Coolors: https://coolors.co/ , https://coolors.co/visualizer , https://coolors.co/pricing
- Realtime Colors: https://realtimecolors.com/ , https://producthunt.com/products/real-time-colors
- Huemint: https://huemint.com/about/ , https://toolradar.com/tools/huemint
- Roundups: https://www.shopify.com/partners/blog/69878531-the-ultimate-list-of-online-colour-palette-generators-for-web-design , https://htmlcolorcodes.com/blog/best-color-palette-generators/
- WebAIM: https://webaim.org/resources/contrastchecker/ , https://webaim.org/articles/contrast/ , https://webaim.org/articles/contrast/evaluating
- APCA and DevTools: https://web.dev/articles/color-and-contrast-accessibility?hl=en , https://www.shadcn.io/tools/contrast-checker , https://www.github.com/Myndex/SAPC-APCA/blob/master/documentation/WhyAPCA.md
- Radix Colors, Tailwind colours, Adobe Leonardo, Colour Contrast Analyser, Color Oracle, Material Theme Builder, Accessibility Insights: from knowledge, not re-checked 2026-11
- WCAG 2.2 understanding docs (1.4.3, 1.4.11): https://www.w3.org/WAI/WCAG22/Understanding/
- culori: https://culorijs.org ; Style Dictionary: https://styledictionary.com ; CSS `forced-colors`: https://developer.mozilla.org/docs/Web/CSS/@media/forced-colors ; Lospec palette list: https://lospec.com/palette-list (from knowledge, 2026-12)

## Related
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] · [[Dark Mode, Glass and Neon Styles Done Right]] · [[Data Visualisation and Chart Design]] · [[Discord Bot Dashboard and Website UI References]]
- [[Visual Design Fundamentals]] · [[Design Systems and Tokens]] · [[Accessibility Checklist]] · [[Accessibility Testing for Windows Apps]]
- [[Modern Windows Look and Fluent Design]] · [[Accessibility and UX of Security Apps]]
- [[Game Input and Readability]] · [[UI Development]]
- [[Design & Prototyping Tools]] · [[Fonts & Typography]] · [[Icon Libraries]] · [[Tools & Assets MOC]]
