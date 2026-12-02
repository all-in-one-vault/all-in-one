---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, dark-mode, glassmorphism, neon, gaming-ui]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "How to build dark themes, glass/acrylic surfaces and neon 'gamer' styles that stay readable: surface ladders, text opacities, desaturated accents, glass and glow CSS recipes, Windows Mica/Acrylic, Liquid Glass rules, fallbacks and contrast numbers."
use-when: ["adding dark mode to an app or site", "making a gaming utility look 'gamer' without hurting readability", "using glassmorphism, acrylic or Liquid Glass-style blur", "designing neon/cyberpunk menus for a game or overlay"]
stack: [css, tailwind, wpf, winui, swiftui, luau]
level: intermediate
verified: 2026-11-27
---

# Dark Mode, Glass and Neon Styles Done Right

Dark, glassy and neon looks sell gaming apps and games, and they are also the easiest way to ship unreadable UI. This note gives recipes that keep the look and pass contrast. Base colours come from [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].

> [!summary] TL;DR
> - **Dark mode:** near-black base (`#0A0D13`–`#121212`), **elevation = lighter surface** (+3–4 % lightness per level), text at ~95 % white, muted text ≥ 4.5:1, accents shifted to the **400 step** (lighter, less saturated).
> - **Glass:** blur 16–32 px + saturate 140–180 % + tint at 55–80 % opacity + 1 px light border. Only on floating chrome (nav bars, flyouts, HUD panels), never under body text without a strong tint. Always ship an opaque fallback.
> - **Neon:** neon colours as **accents on near-black** (cyan `#03EDF7` 13.4:1, lime `#8CF834` 14.4:1, magenta `#FF40D0` 6.4:1). Glow via 2–3 stacked shadows. Never neon body text, never glow on everything.
> - Respect **Reduce Transparency / Increase Contrast / high contrast** and `prefers-reduced-motion` for pulsing glows.
> - Offer **System / Light / Dark**; default to System. NN/g found light mode reads better for most people with normal vision.

## Use this note when
- You are designing the theme of a gaming utility (FPS overlay, launcher, mod manager), a game menu, or any dark-first app.
- You want blur/glass/acrylic or neon/RGB styling.
- Read instead: [[Visual Design Fundamentals]] for basic contrast rules, [[Modern Windows Look and Fluent Design]] for full Mica code, [[Platform Design Languages]] for Liquid Glass and Material rules, [[UI Trends 2025-2026]] for whether a style is still current.

## 1. Dark mode that works

### Evidence first
- NN/g: in people with normal vision, **light mode (positive polarity) gives better reading performance**, especially for small text; dark mode can help some low-vision users (for example cataracts). Users don't notice their own drop in performance in dark mode. So: offer both, follow the OS, and don't force dark on reading-heavy screens.
- Dark-first is still right for **games, media, overlays and night-use tools**, where content is visual and the screen sits next to a dark game.

### The surface ladder

| Level | Use | Lightness (OKLCH L) | Hex (kit) | Alternative (Material-style greys) |
|---|---|---|---|---|
| 0 | App background | 0.16 | `#0A0D13` | `#121212` |
| 1 | Cards, panels | 0.18 | `#0F1217` | `#1E1E1E` |
| 2 | Raised cards, hover | 0.21 | `#15181E` | `#232323` |
| 3 | Menus, flyouts, popovers | 0.24 | `#1C1F25` | `#2C2C2C` |
| 4 | Dialogs | 0.27 | `#23272C` | `#333333` |
| Border | Dividers | 0.27–0.30 | `#23272C` / `#2B2E34` | `rgb(255 255 255 / 0.08–0.12)` |

- Shadows barely show on dark backgrounds, so **elevation comes from lighter surfaces plus a hairline border** (`rgb(255 255 255 / 0.06–0.10)`). Keep a soft dark shadow (`0 8px 24px rgb(0 0 0 / 0.5)`) on floating layers for separation from busy content.
- **Pure black `#000000`** is only worth it for OLED "battery saver" or true-black overlay modes. On pure black, scrolling can smear on some OLED panels and high-contrast white text halates (glows) for people with astigmatism. Offer it as an option, not the default (common practice, **unverified** as a standard).

### Text on dark

| Role | Value | Contrast on `#0F1217` |
|---|---|---|
| Primary text | `#FAFAFB` (or `rgb(255 255 255 / 0.92)`) | ≈ 18:1 |
| Secondary | `#B4B7BE` (≈ 70 % white) | 9.3:1 |
| Tertiary / captions | `#9498A0` | 6.5:1 |
| Disabled | `#60636A` | exempt (≈ 3:1) |

- Avoid thin weights (100–300) on dark: light text spreads optically and thin strokes break up. Use 400+ for body, 500–600 for small labels.
- Material's old guidance used white at 87 % / 60 % / 38 % opacity for high / medium / disabled emphasis; it's still a good mental model.

### Accents on dark
- Saturated light-mode accents vibrate on black. Shift to a **lighter, slightly less saturated step** (the 300–400 step of the ramp) and use **dark text on accent fills**.
- Kit example: light primary `#3654CF` → dark primary `#99B5FE` with `#0A0D13` text (9.6:1).
- Status colours on dark: success `#66D282`, warning `#EEA74B`, danger `#FF958E` — all ≥ 9:1 against `#0B0D12`.
- **Charts:** re-pick series colours for dark (lighter steps), and lower gridline contrast to ~1.5:1.
- **Images:** optionally dim large photos (`filter: brightness(0.9)`) and swap logos/illustrations to dark variants; transparent PNG icons with dark strokes disappear.

### Theme switching rules
- Settings: **System (default) / Light / Dark**, applied instantly without restart.
- Web: set `color-scheme: light dark` so scrollbars and form controls match; apply saved choice before first paint to avoid a flash.
- Windows: read `AppsUseLightTheme` (HKCU `...\Themes\Personalize`), listen for `UserPreferenceChanged`; dark title bar via `DwmSetWindowAttribute(hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE = 20, TRUE)`.
- Also support **Windows high contrast** (contrast themes) by falling back to system colours — see the HighContrast dictionary in the starter kit.

## 2. Glass, acrylic and blur

### Which glass, where

| Material | Platform | Use for | Avoid |
|---|---|---|---|
| **Mica** | Windows 11 | Main window background (samples the wallpaper once, cheap) | Transient surfaces |
| **Mica Alt** | Windows 11 | Tabbed windows / title bar with tabs | — |
| **Acrylic** | Windows 10/11 | Transient surfaces: flyouts, context menus, tray popups | Large always-on areas (more GPU cost) |
| **Liquid Glass (Regular)** | Apple 26+ | Navigation/control layer: tab bars, toolbars, sidebars | Content layer, glass on glass |
| **Liquid Glass (Clear)** | Apple 26+ | Controls over photos/video, with ~35 % dark dimming over bright content | Text-heavy panels |
| **CSS backdrop blur** | Web, Electron, Tauri | Sticky headers, modals, HUD panels, overlays | Body-text containers without strong tint |

Windows backdrop values for `DWMWA_SYSTEMBACKDROP_TYPE` (attribute 38, Windows 11 22H2+): 0 auto, 1 none, 2 Mica (main window), 3 Acrylic (transient), 4 Mica Alt (tabbed). Full code is in [[Modern Windows Look and Fluent Design]].

**Apple, 2026 update:** at WWDC26 (June 2026) Apple added a **Liquid Glass transparency slider** (from clearer to fully tinted) in iOS 27, made the glass diffuse busy content more, added darker edges and brighter highlights, and introduced a uniform top toolbar for scrolling content. Apps using standard components get these automatically (MacRumors, 2026-06-10). Lesson for everyone: **users will turn your glass down**, so the opaque version must look finished too.

### Glass recipe (web)

| Property | Light glass | Dark glass |
|---|---|---|
| Tint | `rgb(255 255 255 / 0.65–0.75)` | `rgb(15 18 23 / 0.60–0.75)` |
| Blur | 16–24 px (small panels), 24–40 px (big sheets) | same |
| Saturate | 140–180 % (keeps colour behind glass lively) | 120–160 % |
| Border | 1 px `rgb(255 255 255 / 0.5)` | 1 px `rgb(255 255 255 / 0.08–0.14)` |
| Top highlight | inset `0 1px 0 rgb(255 255 255 / 0.6)` | inset `0 1px 0 rgb(255 255 255 / 0.06)` |
| Shadow | `0 8px 32px rgb(0 0 0 / 0.12)` | `0 8px 32px rgb(0 0 0 / 0.45)` |
| Noise (optional) | 2–4 % grain texture reduces banding | same |

**Legibility rule:** test text on the glass over the **worst-case background** (white page and busy screenshot). If any text drops under 4.5:1, raise the tint opacity, not the font weight. In practice tint ≥ 0.6 keeps most text safe.

Not run — check before use.
```css
.glass {
  background: rgb(15 18 23 / 0.68);
  -webkit-backdrop-filter: blur(24px) saturate(150%);
  backdrop-filter: blur(24px) saturate(150%);
  border: 1px solid rgb(255 255 255 / 0.10);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.06), 0 8px 32px rgb(0 0 0 / 0.45);
  border-radius: 16px;
}
/* No backdrop-filter support, or the user asked for less transparency: go opaque */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass { background: #15181E; }
}
@media (prefers-reduced-transparency: reduce) {
  .glass { background: #15181E; backdrop-filter: none; -webkit-backdrop-filter: none; }
}
@media (prefers-contrast: more) {
  .glass { background: #0F1217; border-color: rgb(255 255 255 / 0.4); }
}
```
`prefers-reduced-transparency` works in Chromium only (Firefox and Safari unsupported per caniuse, checked 2026-12-01), so the `@supports` fallback and an in-app toggle matter.

### Glass performance
- Each `backdrop-filter` layer re-renders what's behind it every frame it moves. Keep **≤ 2–3 blurred layers** on screen, avoid animating blur radius, and never blur full-screen layers on low-end laptops or in an overlay drawn over a game.
- For **game overlays**, use a pre-blurred static texture or a flat 75–85 % tint instead of live blur (see [[Overlays, Widgets and Desktop Skins Build Guide]]).
- In Roblox, real-time background blur is only available as a full-screen `BlurEffect` in Lighting; menus usually fake glass with a semi-transparent frame (`BackgroundTransparency` 0.2–0.35) + `UIStroke` + `UIGradient`.

## 3. Neon, RGB and "gamer" styles

### Palette (computed on `#0B0D12` and `#161A22`, 2026-11-27)

| Neon | OKLCH | Hex | On `#0B0D12` | On `#161A22` | Use |
|---|---|---|---|---|---|
| Cyan | `oklch(0.86 0.146 200)` | `#03EDF7` | 13.4 | 12.0 | Primary accent, focus, links |
| Lime | `oklch(0.88 0.24 135)` | `#8CF834` | 14.4 | 12.9 | Success, "ON", FPS good |
| Magenta | `oklch(0.70 0.262 340)` | `#FF40D0` | 6.4 | 5.7 | Secondary accent, highlights |
| Violet | `oklch(0.65 0.21 295)` | `#9C6BFF` | 5.5 | 4.95 | Brand, large text only on lighter panels |
| Orange | `oklch(0.75 0.166 50)` | `#FF8A3F` | 8.3 | 7.4 | Warnings, heat |

Classic web neons for reference: `#00E5FF` on `#0B0D12` = 12.6:1, `#FF2BD6` = 6.1:1, `#39FF14` = 14.3:1.

### Rules
1. **Neon is an accent, ~5–10 % of the screen.** The rest is near-black surfaces and off-white text. If everything glows, nothing does (Von Restorff, see [[Laws of UX]]).
2. **Never neon body text.** Use neon for numbers, active states, icons, borders, focus and headings ≥ 24 px.
3. **Dark text on neon fills.** White on cyan or lime fails (cyan/lime are very light); use `#0A0D13` text on neon buttons.
4. **Glow = 2–3 stacked shadows** of the same hue at decreasing opacity, not one huge blur. Keep a crisp core so the edge stays sharp.
5. **One or two neon hues per screen**, plus status colours. Pair a cool primary (cyan/violet) with one warm highlight (magenta/orange).
6. **RGB cycling** (rainbow hue rotation) only as an opt-in toy or to preview keyboard/RGB effects; cycle slowly (≥ 6–10 s per loop) and stop under reduced motion.
7. **Pulsing glow** max ~1 cycle per 1.5–2 s, opacity swing ≤ 30 %. Nothing flashes more than 3 times a second (WCAG 2.3.1).
8. Status still needs **shape/label**, not only colour (green "ON" also says "On").
9. On HDR monitors, very saturated neon can clip or look different; test in SDR and HDR (see [[HDR, Monitors and Multi-Monitor]]).

Not run — check before use.
```css
:root { --neon: #03EDF7; --neon-rgb: 3 237 247; --ink: #0A0D13; }
.neon-text {               /* headings / big numbers only */
  color: var(--neon);
  text-shadow: 0 0 1px rgb(var(--neon-rgb) / 0.9),
               0 0 8px rgb(var(--neon-rgb) / 0.6),
               0 0 24px rgb(var(--neon-rgb) / 0.35);
}
.neon-btn {
  background: var(--neon); color: var(--ink);       /* dark text on neon */
  border-radius: 8px; padding: 0 20px; min-height: 40px; font-weight: 700;
  box-shadow: 0 0 0 1px rgb(var(--neon-rgb) / 0.9),
              0 0 12px rgb(var(--neon-rgb) / 0.45),
              0 0 32px rgb(var(--neon-rgb) / 0.25);
  transition: box-shadow 150ms ease-out, transform 100ms ease-out;
}
.neon-btn:hover  { box-shadow: 0 0 0 1px rgb(var(--neon-rgb)), 0 0 16px rgb(var(--neon-rgb) / 0.6), 0 0 48px rgb(var(--neon-rgb) / 0.35); }
.neon-btn:active { transform: scale(0.97); }
.neon-btn:focus-visible { outline: 2px solid #FAFAFB; outline-offset: 3px; }  /* white ring: visible next to the glow */
.neon-panel {
  background: #0F1217;
  border: 1px solid rgb(var(--neon-rgb) / 0.35);
  box-shadow: inset 0 0 24px rgb(var(--neon-rgb) / 0.06);
  border-radius: 12px;
}
@keyframes glow-pulse { 50% { box-shadow: 0 0 0 1px rgb(var(--neon-rgb)), 0 0 20px rgb(var(--neon-rgb) / 0.55); } }
.is-live { animation: glow-pulse 2s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .is-live { animation: none; } }
```

Not run — check before use.
```xml
<!-- WPF: neon glow on a border with DropShadowEffect (costly: use on a few elements only) -->
<Border Background="#0F1217" BorderBrush="#03EDF7" BorderThickness="1" CornerRadius="12" Padding="16">
  <Border.Effect>
    <DropShadowEffect Color="#03EDF7" BlurRadius="18" ShadowDepth="0" Opacity="0.45"/>
  </Border.Effect>
  <TextBlock Text="Streak 12 days" Foreground="#FAFAFB" FontSize="20" FontWeight="SemiBold"/>
</Border>
```
In WPF, `DropShadowEffect` forces software-ish re-rendering of the element's subtree; put the effect on a sibling decorative border behind the content (not on the parent of text) to keep text crisp and cheap.

## 4. Picking a style for the product

| Product | Recommended style |
|---|---|
| Windows gaming utility (overlay settings, profiles, tray) | Fluent dark with Mica + **one** neon accent for "active" states; keep settings pages calm |
| Overlay / FPS counter in game | Opaque or 75–85 % tint, no live blur, high-contrast text with 1–2 px outline, small neon status dot |
| Launcher / hub | Dark, bento cards, glass only on the top bar and side nav, neon for "Play" |
| Security app (2FA authenticator, file encryptor) | Calm light/dark neutral, no neon; trust > flash (see [[Accessibility and UX of Security Apps]]) |
| Roblox simulator menus | Bright cartoon colours, thick outlines, not glass/neon; neon works for "cyber" themed games |
| Esports / competitive game menu | Dark + 1–2 neon hues, sharp angles, bold condensed type, strong focus states |

## 5. Galaxy backgrounds without hurting text

A "galaxy" look = near-black base + a soft nebula glow + sparse stars. Rules that keep it legible:

| Layer | Spec | Limit |
|---|---|---|
| Base | `#0A0D13` | — |
| Nebula | 1–2 `radial-gradient`s: violet `rgb(156 107 255 / 0.18–0.25)`, magenta `rgb(255 64 208 / 0.10)`, each 50–70 % of viewport, placed at top/corners | Never behind paragraphs at more than 0.25 alpha |
| Stars | Static SVG/PNG tile 512 × 512, 40–80 dots of 1–2 px at 30–70 % white | No twinkle animation under reduced motion; twinkle ≥ 3 s cycle otherwise |
| Content plate | Text sits on `#0F1217` cards or on the base where the nebula alpha is ≤ 0.1 | Re-check 4.5:1 on the brightest pixel behind text |
| Noise | 2–3 % grain to stop gradient banding on 8-bit panels | — |

In WinUI/WPF: keep Mica for the window (it already looks rich) and put the nebula only in the hero area of the home page as an `ImageBrush` with 0.6 opacity; never animate it.

## Worked example

**Focus timer tray tool main window (WinUI 3, Windows 11, dark) — Fluent base with a galaxy-neon accent layer.**

Window: 1100 × 720 default (min 860 × 560), `MicaBackdrop` (Kind = Base), custom title bar 48 px with `ExtendsContentIntoTitleBar = true`, `NavigationView` left (`PaneDisplayMode = Left`, open pane 280 px, compact 48 px).

| Area | Material / colour | Neon use |
|---|---|---|
| Window background | Mica (falls back to `#0A0D13` solid when Mica unsupported or "Transparency effects" off) | none |
| Nav pane | Transparent over Mica; selected item uses a 3 × 16 px pill in cyan `#03EDF7` instead of the system accent | 1 pill |
| Content cards | `#0F1217` at 100 % (opaque — text sits here), radius 8, 1 px `rgb(255 255 255 / 0.08)` border | none |
| Active session card | Same card + 1 px `#03EDF7` at 0.6 border + glow `DropShadow` on a sibling border, BlurRadius 18, Opacity 0.35 | 1 glow per screen |
| Hero number "Focus 25 min" | 40 px Semibold `#FAFAFB`; the "min" in `#03EDF7` | accent on 1 word |
| Slider | Track 4 px `#23272C`, fill `#03EDF7`, thumb 20 px `#FAFAFB` with 1 px `#0A0D13` ring | fill |
| "On" toggle | Fill lime `#8CF834`, knob `#0A0D13` | status |
| Secondary text | `#B4B7BE` (9.3:1 on `#0F1217`) | — |
| Warnings (e.g. "Do Not Disturb is off: notifications may interrupt") | `#FF8A3F` icon + text | — |
| Tray flyout | Acrylic (`DesktopAcrylicBackdrop`), 360 × 480, radius 8; text on an inner `#1C1F25` 85 % plate so contrast holds on any wallpaper | cyan slider fill only |

Not run — check before use.
```xml
<!-- MainWindow.xaml (WinUI 3) -->
<Window x:Class="FocusTimer.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <Window.SystemBackdrop>
    <MicaBackdrop Kind="Base"/>
  </Window.SystemBackdrop>
  <Grid>
    <Grid.RowDefinitions><RowDefinition Height="48"/><RowDefinition Height="*"/></Grid.RowDefinitions>
    <Grid x:Name="TitleBar" Padding="16,0">
      <TextBlock Text="Focus Timer" VerticalAlignment="Center" FontSize="12" Foreground="#B4B7BE"/>
    </Grid>
    <NavigationView Grid.Row="1" PaneDisplayMode="Left" OpenPaneLength="280" IsBackButtonVisible="Collapsed">
      <NavigationView.MenuItems>
        <NavigationViewItem Content="Home" Icon="Home"/>
        <NavigationViewItem Content="Sessions"/>
        <NavigationViewItem Content="Hotkeys"/>
      </NavigationView.MenuItems>
      <ScrollViewer Padding="24">
        <Grid>
          <!-- decorative glow sits BEHIND the card, so text isn't re-rendered by the effect -->
          <Border CornerRadius="8" BorderBrush="#9903EDF7" BorderThickness="1" Background="#0F1217"/>
          <StackPanel Padding="24" Spacing="12">
            <TextBlock Text="Deep work" FontSize="14" Foreground="#B4B7BE"/>
            <TextBlock FontSize="40" FontWeight="SemiBold" Foreground="#FAFAFB">
              <Run Text="Focus 25"/><Run Text=" min" Foreground="#03EDF7"/>
            </TextBlock>
            <Slider Minimum="5" Maximum="90" Value="25" Header="Session length (min)" />
          </StackPanel>
        </Grid>
      </ScrollViewer>
    </NavigationView>
  </Grid>
</Window>
```
(`#9903EDF7` is ARGB: cyan at 60 % alpha. In WinUI the glow itself needs `ThemeShadow` or a Composition `DropShadow`; WinUI has no `DropShadowEffect` like WPF — add it via `Microsoft.UI.Composition` on the sibling border, **check before use**.)

Fallbacks tested: Settings → Personalisation → Colours → Transparency effects **off** (Mica turns solid — text still passes); Contrast theme "Night sky" (custom colours replaced by system brushes via the HighContrast dictionary); 150 % scale (glow radius scales; keep ≤ 24 px effective).

## What great looks like (dark, glass and neon acceptance)

- [ ] **Ladder, not inversion:** page → panel → card → popover each one visible step lighter (about 4–8 L* or +0.02–0.03 OKLCH L), with 1 px hairlines at 6–12 % white.
- [ ] **Every text role measured** on its real surface: primary ≥ 12:1, secondary ≥ 7:1, muted ≥ 4.5:1 (disabled exempt).
- [ ] **Accent re-picked for dark** (lighter, slightly desaturated) with dark text on light accent fills; status colours re-picked too.
- [ ] **No flash of wrong theme** on load (web: theme script in `<head>`; desktop: theme applied before first window paint).
- [ ] **Glass** only on chrome/transient surfaces, ≤ 2–3 live blur layers, opaque fallback that looks finished, worst-background contrast checked.
- [ ] **Neon** ≤ 5–10 % of the screen, one primary neon + one warm highlight, glows on ≤ 2 elements per view, nothing pulsing faster than 1 cycle / 1.5 s.
- [ ] **Images, logos, charts and illustrations** have dark variants or are dimmed; no dark-stroke PNG icons vanishing.
- [ ] **High contrast / forced colours** maps to system colours; Reduce Transparency and Reduce Motion respected.
- [ ] Compared against a reference dark screen in [[Sleek SaaS and Web App UI References]] or [[Sleek Desktop App UI References]].

## Three dark ladders to choose from

Pick one per product. The neutral ladder matches [[What Makes a UI Feel Sleek - Patterns and Recipes]]; the tinted one is this vault's galaxy kit; the warm one suits editorial and note apps.

| Role | Neutral (Vercel/Linear-like) | Tinted blue-black (galaxy kit) | Warm dark |
|---|---|---|---|
| Page | `#0A0A0A` | `#0A0D13` | `#141311` |
| Panel / sidebar | `#111111`–`#141414` | `#0F1217` | `#1A1917` |
| Card | `#1A1A1A`–`#1F1F1F` | `#15181E` | `#211F1C` |
| Popover / menu | `#1F1F1F` + shadow | `#1C1F25` | `#282622` |
| Border | `#262626` | `#23272C` | `#33302B` |
| Strong border | `#333333` | `#2B2E34` | `#3D3A34` |
| Text | `#EDEDED` | `#FAFAFB` | `#EEEAE3` |
| Secondary | `#A1A1A1` | `#B4B7BE` | `#B9B3A8` |
| Muted | `#8F8F8F` | `#9498A0` | `#9A9488` |
| Best for | SaaS, dev tools, dashboards | Gaming utilities, launchers, game sites | Writing, reading, notes |

All three keep muted text ≥ 4.5:1 on their card colour (check after any change).

## No-flash theme switching (web, Tailwind v4)

Not run — check before use.
```html
<!-- in <head>, before CSS loads: apply saved or system theme synchronously -->
<script>
  (function () {
    try {
      var saved = localStorage.getItem("theme");            // "light" | "dark" | null (= system)
      var dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      document.documentElement.style.colorScheme = dark ? "dark" : "light";
    } catch (e) {}
  })();
</script>
```
```css
/* app.css — Tailwind v4: class-free dark variant driven by data-theme */
@import "tailwindcss";
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));
@theme { --color-page: #FAFAFA; --color-panel: #FFFFFF; --color-line: #E4E4E7; --color-ink: #18181B; --color-muted: #71717A; }
[data-theme="dark"] { --color-page: #0A0A0A; --color-panel: #141414; --color-line: #262626; --color-ink: #EDEDED; --color-muted: #8F8F8F; }
img.invert-on-dark { }                                    /* prefer real dark assets over filters */
[data-theme="dark"] .dim-photo { filter: brightness(.9) contrast(1.05); }
```
A three-way switch (System / Light / Dark) writes `localStorage.theme` (or removes it for System) and re-runs the same logic; listen to `matchMedia('(prefers-color-scheme: dark)').addEventListener('change', …)` while on System.

## Dark mode on other stacks

| Stack | How | Gotcha |
|---|---|---|
| SwiftUI | Asset-catalog colours with Any/Dark appearances; `.preferredColorScheme(nil)` follows system | Test `colorSchemeContrast == .increased` (Increase Contrast) |
| Compose | `darkColorScheme(...)` + `isSystemInDarkTheme()`; `enableEdgeToEdge()` picks bar icon colours | Dynamic colour can override your accent; decide on purpose |
| WinUI 3 | `ThemeDictionaries` Light/Dark/HighContrast; `RequestedTheme` per root element | Title bar: use `ExtendsContentIntoTitleBar` or set `AppWindow.TitleBar` colours |
| WPF (.NET 9+) | `ThemeMode="System"` on Application/Window with the Fluent theme, or swap merged dictionaries | Older WPF has no built-in dark; custom dictionaries needed |
| Godot | Two `Theme` resources; swap on the root Control | Remember `StyleBoxFlat` border colours and font outline colours |
| Unity UI Toolkit | Two theme style sheets (`.tss`); `panelSettings.themeStyleSheet = dark` | uGUI needs a theme ScriptableObject + components |
| Roblox | Mostly dark-first; panels `BackgroundTransparency` 0.05–0.15 over the 3D world | Light panels over bright skies glare; test day/night lighting |
| Discord bot dashboard | Dark default matching Discord's client tone, optional light | Embeds render in the user's Discord theme — test both |

## Liquid Glass and Mica in code (native, not imitation)

SwiftUI (iOS/macOS 26+). Not run — check before use.
```swift
// Native glass: controls float above content; content itself stays opaque.
ZStack(alignment: .bottom) {
    ScrollView { /* opaque content cards */ }
    HStack(spacing: 16) {
        Button("Filter", systemImage: "line.3.horizontal.decrease") {}
        Button("New", systemImage: "plus") {}.buttonStyle(.glassProminent)
    }
    .padding(12)
    .glassEffect(.regular, in: .capsule)      // falls back automatically with Reduce Transparency
    .padding(.bottom, 8)
}
```
WinUI 3: `<Window.SystemBackdrop><MicaBackdrop/></Window.SystemBackdrop>` for windows and `DesktopAcrylicBackdrop` for flyout-like windows; built-in `MenuFlyout`/`Flyout` already use Acrylic. Don't stack a CSS-like blur on top.

## Second worked example: Discord bot dashboard in dark mode (Next.js + Tailwind v4)

**Context:** server admins open the dashboard from Discord, so it should feel related to Discord's dark client but be its own product.

| Area | Spec |
|---|---|
| Ladder | Neutral-cool: page `#0E0F11`, sidebar `#131417`, card `#1A1B1F`, popover `#222328`, border `rgb(255 255 255/.08)`, strong border `rgb(255 255 255/.14)` (own values, chosen to sit beside Discord without copying it) |
| Text | `#EDEEF0` primary, `#A7AAB1` secondary (≈ 7.4:1 on card), `#8C9098` muted (≈ 5.4:1 on card) |
| Accent | Brand blue-violet `#7C8CFF` with `#0B0C10` text (≈ 6.6:1), selection fill `rgb(124 140 255/.14)` |
| Status | Online/success `#4ADE80`, warning `#FBBF24`, danger `#F87171` (all with icon + text) |
| Server switcher | Popover with 1 px border + `0 16px 40px -8px rgb(0 0 0/.6)` shadow (floating layer), server icons 32 px circles |
| Glass | Only the sticky top bar: `bg-[color-mix(in_srgb,var(--color-panel)_75%,transparent)]` + `backdrop-blur-lg`, opaque fallback |
| Neon | None. One accent glow allowed on the "Premium" badge only |
| Charts | Message activity area chart: series `#7C8CFF`, gridlines `rgb(255 255 255/.06)`, tooltip as popover style ([[Data Visualisation and Chart Design]]) |

Contrast values above were computed with the WCAG formula on 2026-12-01; run the contrast script in [[Accessibility Checklist]] before shipping. References: [[Discord Bot Dashboard and Website UI References]] (Circle, Wick, Statbot dashboards) and [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

## Common AI mistakes with dark, glass and neon

| AI tends to… | Fix |
|---|---|
| `bg-black text-white` everywhere | Ladder with near-black base and off-white text |
| `dark:bg-gray-800` on random components | Semantic surface tokens that switch with the theme |
| Neon gradients on headings, buttons and borders at once | One neon accent, one glow, rest neutral |
| `backdrop-blur` on cards over a flat page | Glass only where something scrolls or sits behind |
| Same accent hex in light and dark | Lighter, desaturated dark accent with dark text |
| Shadow-based elevation in dark | Lighter surface + hairline; shadow only on floating layers |
| Muted text `#6B7280` on `#111827` (≈ 3.7:1) | `#9CA3AF`-class grey (≈ 6.9:1) or kit muted |
| No theme script → white flash | Inline head script / native theme before first paint |
| Neon text for paragraphs | Neon for numbers, icons, focus, headings ≥ 24 px only |

## Pitfalls

| Mistake | Fix |
|---|---|
| Inverted light theme as dark theme | Rebuild surfaces as a lightness ladder; lighter accent step |
| Shadows used for elevation in dark mode | Lighter surface + hairline border |
| Saturated `#0000FF`-style accents on black | Use 300–400 steps; check for vibration |
| Grey text `#666666` on `#121212` | That's ≈ 3.3:1 — use ≥ `#9498A0` |
| Glass over white content with 30 % tint | Raise tint to ≥ 0.6 or go opaque |
| Blur on every card | Blur only floating chrome, ≤ 3 layers |
| Neon body copy, glow everywhere | Neon for accents and big numbers only |
| White text on cyan/lime buttons | Dark text on neon fills |
| Ignoring Reduce Transparency / high contrast | Opaque fallback; system colours in high contrast |
| Forgetting the title bar stays light | DWM immersive dark mode attribute or a custom title bar |

## Checklist
- [ ] System / Light / Dark switch, defaulting to System, applies instantly.
- [ ] Dark surfaces step up in lightness; borders visible at 1 px.
- [ ] All text ≥ 4.5:1 on its actual surface, including on glass over a worst-case background.
- [ ] Glass has an opaque fallback and respects reduced transparency / high contrast.
- [ ] ≤ 3 blurred layers on screen; no live blur in game overlays.
- [ ] Neon used for ≤ ~10 % of the screen, with dark text on neon fills.
- [ ] Glows and RGB effects stop under reduced motion; nothing flashes > 3 per second.

## FAQ

**Should a gaming utility default to dark?**
Default to System, but design dark first: most players run Windows in dark mode and the app sits next to a game. Offer Light properly, not as an afterthought.

**Is pure black `#000000` better for OLED?**
Offer it as an option ("OLED black"), not the default — near-black `#0A0D13` gives room for the surface ladder and avoids smear and halation complaints.

**Can I put body text on glass?**
Only with a strong tint (≥ 0.6) or an inner opaque plate, checked over the worst-case background. Safer: glass for chrome, opaque cards for content.

**Mica or Acrylic for the tray flyout?**
Acrylic — flyouts are transient surfaces. Mica is for the main window background. See [[Modern Windows Look and Fluent Design]].

**How many neon colours can one screen have?**
One primary neon plus at most one warm highlight, plus status colours. Neon should cover about 5–10 % of the screen.

**Why does white text on my cyan button fail?**
Cyan `#03EDF7` is very light (relative luminance near 0.67), so white on it is under 2:1. Use `#0A0D13` text on neon fills (≈ 13:1).

**Do glows hurt performance?**
Live blur and many shadow effects do. Keep ≤ 2–3 blurred layers, glow only one or two elements, never live blur in an in-game overlay.

**How do I fake glass in Roblox?**
Semi-transparent frame (`BackgroundTransparency` 0.2–0.35) + 1 px `UIStroke` at low transparency + a subtle `UIGradient`; real blur is only the full-screen `BlurEffect`.
**Which dark ladder should a gaming utility use: neutral or tinted?**
Tinted blue-black (galaxy kit) reads "gaming" and pairs well with cyan/violet accents; neutral reads "pro tool". Pick one; never mix both in one app.

**How dark should a dark-mode dashboard be?**
Page around `#0A0A0A`–`#111111`, cards 1–2 steps lighter. Darker than `#0A0A0A` leaves no room for depth; lighter than `#1A1A1A` as the page looks grey and dull.

**Should glass be used in a Discord bot dashboard?**
Only on the sticky top bar or command palette. Dashboards are data-heavy; opaque cards keep numbers readable.

## Unverified / changes fast
- WinUI 3 glow via Composition `DropShadow` in the worked example is **unverified** against current Windows App SDK samples.
- iOS 27 Liquid Glass details come from press coverage (MacRumors, June 2026), not the HIG text.
- Pure-black OLED smear and halation advice is common practice, not a published standard.
- WPF `DropShadowEffect` cost varies by GPU and .NET version.
- **Updated 2026-12-01:** `prefers-reduced-transparency` is supported in Chromium (Chrome/Edge 118–119+) but not in Firefox or Safari per caniuse (checked 2026-12-01); keep the `@supports` fallback and offer an in-app "Reduce transparency" toggle.
- WPF `ThemeMode` (.NET 9+) is marked experimental in some releases — check the current .NET docs before relying on it.
- Discord dashboard palette in the second worked example is original and estimated, not taken from Discord.

## Real-world references
- [[Desktop and Tray App UI References]] — NVIDIA App, Razer Synapse, Xbox Game Bar, 1Password palettes and materials.
- [[Game HUD References]] — sci-fi FUI and neon HUD specs.
- [[Web and SaaS UI References]] — dark SaaS landing pages with restrained glows.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys and WPF UI Mica/Acrylic code.
- [[Screen Blueprints - Common App and Web Screens]] — tray flyout blueprint.
- Microsoft Learn, Mica material — https://learn.microsoft.com/en-us/windows/apps/design/style/mica
- Fluent 2 — https://fluent2.microsoft.design/
- Apple HIG, Materials — https://developer.apple.com/design/human-interface-guidelines/materials
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — neutral dark ramp, borders-vs-shadows table and glass recipe this note agrees with.
- [[Sleek SaaS and Web App UI References]] · [[Sleek Desktop App UI References]] — dark tone ladders in Linear, Vercel, Zed, Warp, Files, 1Password.
- [[Sleek Mobile App UI References]] — official Liquid Glass images and dark mobile apps.
- [[Discord Bot Dashboard and Website UI References]] — dark bot dashboards to compare against.
- [[Sleek Game and Roblox UI References]] — dark, premium game menus without neon overload.

## Sources
- NN/g – Dark Mode vs. Light Mode: https://www.nngroup.com/articles/dark-mode/
- Apple HIG – Materials (Liquid Glass regular/clear, ~35 % dimming): https://developer.apple.com/design/human-interface-guidelines/materials
- MacRumors – Here's how Liquid Glass is changing in iOS 27 (transparency slider, diffusion, uniform toolbar; checked 2026-11): https://www.macrumors.com/2026/06/10/how-liquid-glass-is-changing-in-ios-27/
- TweakTown – Apple adds Liquid Glass slider in iOS 27: https://www.tweaktown.com/news/112090/apple-is-adding-a-liquid-glass-slider-in-ios-27-after-a-year-of-user-complaints-about-readability/index.html
- Microsoft Learn – Mica material: https://learn.microsoft.com/en-us/windows/apps/design/style/mica
- Microsoft Learn – Acrylic material: https://learn.microsoft.com/en-us/windows/apps/design/style/acrylic
- Microsoft Learn – DWMWINDOWATTRIBUTE: https://learn.microsoft.com/en-us/windows/win32/api/dwmapi/ne-dwmapi-dwmwindowattribute
- MDN – backdrop-filter: https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter
- MDN – prefers-reduced-transparency: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-transparency
- W3C – Understanding SC 2.3.1 Three Flashes or Below Threshold: https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html
- Neon and dark-surface contrast values: computed locally 2026-11-27.
- caniuse – prefers-reduced-transparency (checked 2026-12-01): https://caniuse.com/mdn-css_at-rules_media_prefers-reduced-transparency
- Tailwind CSS – Dark mode (custom variant): https://tailwindcss.com/docs/dark-mode
- Microsoft Learn – WPF ThemeMode (.NET 9): https://learn.microsoft.com/en-us/dotnet/desktop/wpf/whats-new/net90

## Related
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] · [[Visual Design Fundamentals]]
- [[Modern Windows Look and Fluent Design]] · [[Platform Design Languages]] · [[UI Trends 2025-2026]]
- [[Game UI Types and HUD Design]] · [[Overlays, Widgets and Desktop Skins Build Guide]]
- [[Template - WPF Tray Utility]] · [[HDR, Monitors and Multi-Monitor]]
- [[Accessibility Checklist]] · [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Sleek SaaS and Web App UI References]] · [[Discord Bot Dashboard and Website UI References]]
