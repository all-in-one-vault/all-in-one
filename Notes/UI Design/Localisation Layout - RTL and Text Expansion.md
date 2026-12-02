---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [ui, localisation, i18n, rtl, typography]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "Layout rules for translated UIs: text expansion by string length and language, what to mirror (and not) in right-to-left layouts, CSS logical properties and Tailwind start/end utilities, FlowDirection in WPF/WinUI, Roblox mirroring, fonts and line heights for CJK, Arabic, Hebrew, Devanagari and Thai, and pseudo-localisation tests."
use-when: ["designing a UI that will be translated", "adding Arabic or Hebrew support (RTL)", "buttons or labels clip after translation", "choosing fonts and line heights for Chinese, Japanese, Korean, Arabic or Hindi", "setting up pseudo-localisation to catch layout bugs early"]
stack: [css, tailwind, html, wpf, winui, xaml, csharp, luau, roblox]
level: intermediate
---

# Localisation Layout - RTL and Text Expansion

This note is about **layout**: making screens survive longer words, different scripts and right-to-left reading. The string plumbing (resx, `.resw`, i18n libraries, plurals, formatting) is in [[Localisation for Desktop Apps]]; read that for how to load translations.

> [!summary] TL;DR
> - **Budget for growth by length:** strings up to 10 characters can grow **200–300 %**, 11–20 chars 180–200 %, 21–30 chars 160–180 %, 31–50 chars 140–160 %, over 70 chars about 130 % (IBM figures via W3C). Short labels are the danger.
> - **No fixed widths on anything with text.** Buttons grow, labels wrap (max 2 lines), containers reflow. Truncate only user content, with a tooltip.
> - **RTL = mirror the layout, not the content:** nav, alignment, back/forward arrows, progress and sliders flip; logos, media play controls, clocks, numbers, code and phone numbers don't.
> - **Web:** write `margin-inline-start`, `padding-inline`, `inset-inline-start`, `text-align: start` (Tailwind `ms-*`, `pe-*`, `start-*`, `text-start`, `rtl:` variant) and set `dir` + `lang` on `<html>`.
> - **WPF/WinUI:** set `FlowDirection="RightToLeft"` on the root from the UI culture — WinUI does **not** do it automatically. Keep numeric/code fields `LeftToRight`.
> - **Scripts need room:** CJK, Arabic, Devanagari and Thai need taller line heights (1.6–1.8 body) and fonts that actually contain the glyphs; never letter-space Arabic or uppercase-transform translated text.

## Use this note when
- A UI will ship in more than one language (even later: build it this way from day one).
- You add an RTL language, or a translated build shows clipped or overlapping text.
- Read instead: [[Localisation for Desktop Apps]] (resource files, plurals, number/date formatting, translation workflow); [[Fonts & Typography]] (font sources and licences); [[Modern HTML and CSS Features]] (logical properties support); [[Accessibility Checklist]] (`lang` and text resize).

## 1. Text expansion

### By English source length (IBM figures, W3C article)

| English length (characters) | Typical translated length |
|---|---|
| Up to 10 | 200–300 % |
| 11–20 | 180–200 % |
| 21–30 | 160–180 % |
| 31–50 | 140–160 % |
| 51–70 | 150–170 % |
| Over 70 | ~130 % |

So "Save" (4) can become "Speichern" (9) or "Enregistrer" (11): nearly 3×. A 120-character sentence grows only ~30 %.

### By language (rule-of-thumb ranges for UI text vs English — **unverified**, varies by product)

| Language | Length vs English | Layout note |
|---|---|---|
| German | +10–35 % | Long compound nouns; needs wrapping or hyphenation |
| Finnish | +30–40 % | Very long words |
| Dutch | +20–35 % | — |
| French | +15–25 % | Space before `:` `?` `!` |
| Spanish / Portuguese (BR) | +15–30 % | — |
| Italian | +10–25 % | — |
| Polish / Czech | +20–30 % | Diacritics above and below need line height |
| Russian / Ukrainian | +15–25 % | Cyrillic slightly wider |
| Greek | +20–30 % | — |
| Turkish | +10–25 % | Dotted/dotless i breaks naive uppercase |
| Arabic | +20–25 % | RTL, connected script, taller |
| Hebrew | −5 to +20 % | RTL, no capitals |
| Hindi (Devanagari) | +15–35 % | Headline bar and marks above/below need height |
| Thai | similar length | No spaces between words (line breaking needs dictionary); ~150 % vertical space in W3C example |
| Japanese / Chinese | −10 to −50 % characters | Each character ≈ 2 Latin characters wide; taller glyphs |
| Korean | −10 to −30 % characters | Same width rule as CJK |

### Layout rules that follow
| Element | Rule |
|---|---|
| Buttons | `min-width` (e.g. 88–120 px) but no `width`; padding fixed, text grows; allow 2 lines only in cramped dialogs |
| Labels in rows (settings) | Label column flexible (`minmax(12rem, 1fr)`) or stack label above control below a breakpoint |
| Nav items / tabs | Allow overflow menu ("More") instead of shrinking text |
| Toolbars | Icon + label collapses to icon-only with tooltip when space runs out |
| Badges / chips | Grow horizontally; max width + ellipsis + tooltip only for user-generated text |
| Table headers | Wrap to 2 lines; don't abbreviate in translation without a glossary |
| Dialogs | Width from content up to a max (e.g. 548 px WinUI `ContentDialog` max **unverified**), height grows |
| Roblox | `AutomaticSize`, `TextWrapped`, `UITextSizeConstraint`; avoid `TextScaled` on long text (it shrinks translations unreadably) |
| Images | No text in images; screenshots per language if they show UI |
| Concatenation | Never build sentences from pieces ("You have " + n + " coins"); word order changes — use one string with placeholders |

**Vertical expansion:** design text containers for at least **+25–50 % height** in scripts with tall glyphs (Arabic Nastaliq, Devanagari, Thai, Tibetan, CJK). Fixed-height rows with `overflow: hidden` clip diacritics first.

## 2. RTL mirroring rules

When the UI language is Arabic, Hebrew, Persian or Urdu, the whole layout reads right to left.

| Mirror (flip) | Don't mirror |
|---|---|
| Page layout: nav pane moves to the right, content flows right → left | Logos, brand marks, product screenshots |
| Text alignment (start = right) | Numbers and digits (always LTR, even in Arabic text) |
| Back / forward / next / previous arrows, chevrons in breadcrumbs and list rows | Media controls: play, pause, fast-forward, rewind (they show tape direction) (**unverified** for every design system; Material and Apple both keep play pointing right) |
| Progress bars and sliders (fill from the right) | Clocks, refresh and circular "sync" icons (clockwise is universal) |
| Toggle switches (on = thumb at left in RTL) | Checkmarks (**unverified**; most systems keep them) |
| Icons showing direction of reading: reply, send, "text indent", list bullets, undo/redo arrows (follow your icon library's mirrored set) | Code, URLs, email addresses, file paths, phone numbers, keyboard shortcuts (`Ctrl+S`) |
| Order of buttons in a row, tab order, carousel direction and swipe gestures | Charts' numeric axes and values; time axes are debated — many Arabic apps keep LTR time axes (**unverified**, test with users) |
| Shadows' x-offset and directional gradients (lighting "from the start side") | Images of real objects (a right hand stays a right hand), maps |
| Icons with a slash or tilt only if the slash implies direction | Game HUD elements tied to the 3D world (minimap, compass) |

**Bidirectional text:** mixed strings (Arabic text containing "Godot 4.3") need isolation so punctuation lands correctly: web `<bdi>` or `dir="auto"` on user content; Unicode isolates `U+2068` FSI … `U+2069` PDI or marks `U+200F` RLM / `U+200E` LRM in plain strings and native UIs.

**Microsoft's Segoe Fluent Icons** ships "Mirrored" variants of directional glyphs (for example `MailReplyMirrored`, `U+EA57`); use those in WinUI instead of transforming the normal glyph.

## 3. Web: logical properties and Tailwind

| Physical (don't) | Logical (do) | Tailwind |
|---|---|---|
| `margin-left` / `margin-right` | `margin-inline-start` / `margin-inline-end` | `ms-4` / `me-4` |
| `padding-left/right` | `padding-inline-start/end`, `padding-inline` | `ps-4` / `pe-4` / `px-4` (symmetric is fine) |
| `left` / `right` | `inset-inline-start` / `inset-inline-end` | `start-0` / `end-0` |
| `text-align: left` | `text-align: start` | `text-start` |
| `border-left` | `border-inline-start` | `border-s-2` |
| `border-top-left-radius` | `border-start-start-radius` | `rounded-s-md`, `rounded-ss-md` |
| `float: left` | `float: inline-start` | `float-start` |
| `width` / `height` | `inline-size` / `block-size` | `w-*` / `h-*` (fine for most UIs) |
| Directional icon | `:dir(rtl) .icon-directional { transform: scaleX(-1); }` | `rtl:-scale-x-100` |

Flexbox and Grid already follow `dir` (row starts at the right in RTL). Things that **don't** flip automatically: `transform: translateX()`, `background-position`, `box-shadow` x-offset, `linear-gradient(to right…)`, absolute positions written with `left`, SVG coordinates, canvas drawing, and JS that computes `x` positions (tooltips, drag).

Not run — check before use.
```html
<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <style>
    :root { --font-sans: "Inter", "Segoe UI", system-ui, sans-serif; }
    :root:lang(ar) { --font-sans: "Noto Sans Arabic", "Segoe UI", "Tahoma", sans-serif; }
    :root:lang(ja) { --font-sans: "Noto Sans JP", "Yu Gothic UI", "Meiryo", sans-serif; }
    :root:lang(zh-Hans) { --font-sans: "Noto Sans SC", "Microsoft YaHei UI", sans-serif; }
    :root:lang(hi) { --font-sans: "Noto Sans Devanagari", "Nirmala UI", sans-serif; }
    body { font-family: var(--font-sans); line-height: 1.5; }
    :lang(ar), :lang(fa), :lang(ur), :lang(hi), :lang(th), :lang(ja), :lang(zh), :lang(ko) { line-height: 1.7; }
    :lang(ar) { letter-spacing: 0 !important; }       /* connected script: never track */
    :lang(de) { hyphens: auto; }                        /* needs lang set correctly */

    .card { padding-inline: 16px; border-inline-start: 3px solid var(--color-primary); text-align: start; }
    .badge { position: absolute; inset-block-start: 8px; inset-inline-end: 8px; }
    .btn { min-inline-size: 7.5rem; padding-inline: 16px; white-space: normal; }
    :dir(rtl) .icon-directional { transform: scaleX(-1); }
    .ltr-island { direction: ltr; unicode-bidi: isolate; } /* codes, keys, phone numbers */
  </style>
</head>
<body>
  <div class="card">
    <h2>الملفات الشخصية للألعاب</h2>
    <p>المفتاح: <span class="ltr-island">ABCD-1234-EFGH</span></p>
    <p>اللاعب: <bdi>NeonFox_99</bdi> — 142 fps</p>
    <a href="/back"><svg class="icon icon-md icon-directional" aria-hidden="true"><use href="/icons.svg#arrow-left-20-regular"/></svg> رجوع</a>
  </div>
</body>
</html>
```

Tailwind v4 has `rtl:` and `ltr:` variants keyed off the `dir` attribute: `<svg class="rtl:-scale-x-100">`, `<div class="ms-auto rtl:text-end">`. Prefer logical utilities (`ms-`, `pe-`, `start-`) so you rarely need `rtl:` at all.

**Number and date formatting** follows the locale (`Intl.NumberFormat('ar-EG')` may use Arabic-Indic digits; `ar-SA` vs `ar-AE` differ). Decide whether to use Western digits in data-dense UIs and test both ([[Localisation for Desktop Apps]] covers formatting).

## 4. WPF and WinUI: FlowDirection

- `FlowDirection` is inherited: set it once on the window/page root. Panels (`Grid`, `StackPanel`, `DockPanel`) and built-in controls mirror automatically.
- **WinUI 3 does not set it from the Windows display language** and doesn't change it when the language changes; you set it (Microsoft Learn, checked 2026-11). The same is true in WPF.
- Use **symmetrical** `Margin`/`Padding` where possible, so mirroring needs no special cases.
- Images: under an RTL parent, set `FlowDirection="LeftToRight"` on images and logos that must not flip; for images that need a different picture, WinUI's MRT supports a `layoutdir-rtl` resource qualifier (`file.layoutdir-rtl.png`).
- Keep `TextBox` for numbers, licence keys, URLs and hotkeys `FlowDirection="LeftToRight"` with `TextAlignment` matching the layout.
- Custom-drawn controls (`OnRender`, Win2D, SkiaSharp charts) must read `FlowDirection` and flip their own drawing.
- Title bar: a custom title bar drawn in XAML mirrors with the root; check the caption buttons and drag regions (`AppWindow.TitleBar`, `SetDragRectangles` use physical pixels — recompute them in RTL, **unverified** edge cases).

Not run — check before use.
```csharp
// App startup (WPF or WinUI 3): pick FlowDirection from the UI culture you loaded strings for
using System.Globalization;

public static class LayoutDirection
{
    public static bool IsRtl(CultureInfo culture) => culture.TextInfo.IsRightToLeft;

    // WPF: call after creating MainWindow and before Show()
    public static void ApplyWpf(System.Windows.Window window, CultureInfo culture) =>
        window.FlowDirection = IsRtl(culture)
            ? System.Windows.FlowDirection.RightToLeft
            : System.Windows.FlowDirection.LeftToRight;

    // WinUI 3: set on the root content (Window itself has no FlowDirection)
    public static void ApplyWinUI(Microsoft.UI.Xaml.Window window, CultureInfo culture)
    {
        if (window.Content is Microsoft.UI.Xaml.FrameworkElement root)
            root.FlowDirection = IsRtl(culture)
                ? Microsoft.UI.Xaml.FlowDirection.RightToLeft
                : Microsoft.UI.Xaml.FlowDirection.LeftToRight;
    }
}
```

Not run — check before use.
```xml
<!-- Elements that must stay LTR inside an RTL window -->
<StackPanel Orientation="Horizontal">
  <TextBlock Text="{Binding Strings.LicenceKeyLabel}" Margin="0,0,8,0"/>   <!-- symmetric-ish; mirrors with parent -->
  <TextBox Text="{Binding LicenceKey}" FlowDirection="LeftToRight" MinWidth="280"/>
</StackPanel>
<Image Source="/Assets/logo.png" FlowDirection="LeftToRight" Height="24"/>
<!-- Directional icon: a font icon from a mirrored glyph, or let it mirror with the parent -->
<FontIcon FontFamily="{StaticResource SymbolThemeFontFamily}" Glyph="&#xE72B;"/>  <!-- Back: mirrors with FlowDirection -->
<FontIcon FontFamily="{StaticResource SymbolThemeFontFamily}" Glyph="&#xE768;" FlowDirection="LeftToRight"/> <!-- Play: never mirror -->
```
Check how your icon elements render under RTL: in XAML, child visuals under a `RightToLeft` parent are mirrored, so a non-directional icon may need `FlowDirection="LeftToRight"` to stay as drawn.

**Fonts on Windows:** Segoe UI Variable covers Latin, Greek and Cyrillic; Windows falls back per script — Arabic and Hebrew (Segoe UI), Japanese (Yu Gothic UI), Simplified Chinese (Microsoft YaHei UI), Traditional Chinese (Microsoft JhengHei UI), Korean (Malgun Gothic), Devanagari and other Indic scripts (Nirmala UI), Thai (Leelawadee UI). If you set a brand font in XAML, give a fallback list: `FontFamily="Inter, Segoe UI Variable Text, Segoe UI"` so missing glyphs still fall back. WinUI also exposes `Windows.Globalization.Fonts.LanguageFont` for the recommended font per language.

## 5. Typography per script

| Script | Line height (body) | Size | Do | Don't |
|---|---|---|---|---|
| Latin/Cyrillic/Greek | 1.4–1.5 | 14–16 px | Allow hyphenation for German/Finnish | All-caps long labels (German ß → SS, Turkish i/İ) |
| Chinese / Japanese | 1.6–1.8 | 14 px minimum for body, 12 px only for captions | Use weight for emphasis; allow line breaks anywhere (CSS `line-break: strict` for Japanese punctuation rules) | Italics (CJK fonts have none; browsers fake-slant), letter-spacing negative |
| Korean | 1.6–1.7 | 14–16 px | `word-break: keep-all` keeps words together | Breaking mid-word |
| Arabic / Persian / Urdu | 1.6–1.8 (Nastaliq for Urdu up to 2.0+) | often +1–2 px vs Latin for equal apparent size (**unverified**) | Use a font with proper shaping (Noto Sans/Naskh Arabic, IBM Plex Sans Arabic, Segoe UI) | Letter-spacing (breaks joining), italics, `text-transform`, justified text without kashida support |
| Hebrew | 1.5–1.6 | same as Latin | Use a font with niqqud if you show vowel marks | Uppercase styling (no case) |
| Devanagari (Hindi, Marathi) | 1.6–1.8 | +1–2 px vs Latin | Noto Sans Devanagari, Nirmala UI, Mukta | Clipping the top headline bar and vowel marks with tight line height |
| Thai | 1.6–1.8 | +1–2 px | Line breaking needs a dictionary (browsers do it; game engines may not) | Fixed-height single-line labels |

- **Uppercase** labels in English (`text-transform: uppercase`) become ugly or wrong in other languages; translators can't fix CSS. Prefer sentence case, or apply uppercase only for `:lang(en)`.
- **Font loading:** CJK web fonts are large (several MB); use system fonts or `unicode-range` subsets served by Google Fonts/Noto.
- **Bold synthetic:** if a script font lacks bold, the browser fakes it; choose families with real weights.

## 6. Roblox

- Roblox auto-translates experience text through `LocalizationService` and the Translator Portal (automatic translation of in-game strings; see [[UI Development]]). Read `LocalizationService.RobloxLocaleId` (the player's Roblox language) or `Players.LocalPlayer.LocaleId`.
- **Text expansion:** use `AutomaticSize`, `TextWrapped`, `UIListLayout` padding, and `UITextSizeConstraint` (MinTextSize 14–18) rather than `TextScaled` on long strings.
- **RTL:** Roblox text rendering supports Arabic shaping, but **UI layout doesn't mirror automatically** (**unverified** for 2026; check the Roblox roadmap). If you support Arabic or Hebrew, mirror your own layout code: swap `AnchorPoint.X` and `Position.X.Scale`, set `TextXAlignment = Right`, reverse `UIListLayout` horizontal order.

Not run — check before use.
```lua
--!strict
-- Shared/Mirror.lua — mirror a GUI subtree for RTL languages (call once after building a menu)
local LocalizationService = game:GetService("LocalizationService")

local RTL_PREFIXES = { "ar", "he", "fa", "ur" }

local Mirror = {}

function Mirror.isRtl(): boolean
	local locale = LocalizationService.RobloxLocaleId:lower()
	for _, p in RTL_PREFIXES do
		if locale:sub(1, #p) == p then return true end
	end
	return false
end

local function mirrorOne(obj: Instance)
	if obj:GetAttribute("NoMirror") then return end            -- logos, play buttons, numbers
	if obj:IsA("GuiObject") then
		local p, a = obj.Position, obj.AnchorPoint
		obj.Position = UDim2.new(1 - p.X.Scale, -p.X.Offset, p.Y.Scale, p.Y.Offset)
		obj.AnchorPoint = Vector2.new(1 - a.X, a.Y)
	end
	if obj:IsA("TextLabel") or obj:IsA("TextButton") or obj:IsA("TextBox") then
		if obj.TextXAlignment == Enum.TextXAlignment.Left then
			obj.TextXAlignment = Enum.TextXAlignment.Right
		elseif obj.TextXAlignment == Enum.TextXAlignment.Right then
			obj.TextXAlignment = Enum.TextXAlignment.Left
		end
	elseif obj:IsA("UIListLayout") and obj.FillDirection == Enum.FillDirection.Horizontal then
		if obj.HorizontalAlignment == Enum.HorizontalAlignment.Left then
			obj.HorizontalAlignment = Enum.HorizontalAlignment.Right
		end
		-- LayoutOrder sorting has no "reverse"; negate LayoutOrder on children if order matters
	elseif obj:IsA("ImageLabel") or obj:IsA("ImageButton") then
		if obj:GetAttribute("Directional") then obj.Rotation = 180 end -- or swap to a mirrored atlas cell
	end
end

function Mirror.apply(root: Instance)
	if not Mirror.isRtl() then return end
	mirrorOne(root)
	for _, d in root:GetDescendants() do mirrorOne(d) end
end

return Mirror
```
`Rotation = 180` flips a left arrow into a right arrow but also turns it upside down; that's only correct for symmetric arrows. For anything else, use a separate mirrored cell in the icon atlas ([[Icon Systems - Building a Custom Icon Set]]).

## 7. Pseudo-localisation (test before translating)

Pseudo-localisation replaces each string with a longer, accented, bracketed version, so you see clipping and hard-coded English on day one.

| Pseudo-locale | What it does | Catches |
|---|---|---|
| Expanded + accents (`qps-ploc` on Windows) | "Save" → `[Šàvé~~~~]`, +30–40 % | Clipping, hard-coded strings, encoding bugs |
| East Asian (`qps-ploca`) | Wide/ideographic-like characters | Height, font fallback, width (**unverified** exact behaviour) |
| Mirrored (`qps-plocm`) | Forces RTL with Latin-looking text | Layout mirroring without reading Arabic |
| Manual RTL test | `dir="rtl"` + real Arabic/Hebrew sample strings | Shaping, bidi punctuation, fonts |

Not run — check before use.
```ts
// pseudo.ts — wraps your i18n lookup in dev builds: ?pseudo=1 or localStorage flag
const MAP: Record<string, string> = { a:'à', e:'é', i:'î', o:'ö', u:'ü', c:'ç', n:'ñ', s:'š', y:'ý',
  A:'Å', E:'É', I:'Î', O:'Ö', U:'Ü', C:'Ç', N:'Ñ', S:'Š', Y:'Ý' };

export function pseudo(text: string, expand = 0.4): string {
  // keep {placeholders} and <tags> untouched
  const parts = text.split(/(\{[^}]+\}|<[^>]+>)/g);
  const body = parts.map(p => (/^[{<]/.test(p) ? p : [...p].map(ch => MAP[ch] ?? ch).join(''))).join('');
  const visible = text.replace(/\{[^}]+\}|<[^>]+>/g, '').length;
  const pad = '~'.repeat(Math.max(2, Math.ceil(visible * (visible <= 10 ? 1.0 : expand))));
  return `[${body}${pad}]`;                       // brackets reveal truncation at either end
}
// pseudo('Save') → "[Šàvé~~~~]"   pseudo('Delete {count} profiles') → "[Délété {count} pröfîléš~~~~~~~]"
```
The short-string rule (`visible <= 10` doubles the length) mirrors the 200–300 % expansion of short labels. For WPF `.resx`, the PowerShell generator is in [[Localisation for Desktop Apps]].

## 8. Native mobile and game engines

| Stack | RTL | Expansion / fonts | Gotchas |
|---|---|---|---|
| SwiftUI / UIKit | Automatic from the device language when the app is localised; leading/trailing APIs mirror; preview with `.environment(\.layoutDirection, .rightToLeft)` | Dynamic Type + per-language system fonts are automatic | Use `Image(systemName:)` SF Symbols — directional ones mirror automatically; custom images need "Mirror" / "Preserve" direction in the asset catalog |
| Jetpack Compose | Automatic via `LocalLayoutDirection` when `android:supportsRtl="true"`; `start`/`end` paddings mirror | System font fallback per script | Use `Icons.AutoMirrored.*` for directional icons; `Modifier.offset(x)` does not mirror — use `absoluteOffset` deliberately |
| Flutter | `Directionality` from locale; `EdgeInsetsDirectional`, `AlignmentDirectional` | `flutter_localizations` + intl | Plain `EdgeInsets.only(left:)` does not mirror |
| Godot 4 | `Control.layout_direction` (Inherited / Locale / LTR / RTL); TextServer (Advanced) does BiDi and shaping | Load fonts with the script's glyphs; set fallbacks on the `FontFile` | Containers mirror; custom `_draw()` code must flip itself |
| Unity (UGUI/TMP, UI Toolkit) | No full automatic layout mirroring; RTL text needs a plugin or the newer text system (**check** current Unity 6 status) | TMP font asset fallbacks per script | Mirror layout groups yourself, like the Roblox helper |
| Roblox | See section 6 (manual mirror) | `AutomaticSize`, wrapping | Translator Portal strings change length after you ship |
| Discord bots | Discord's client handles direction; your text just needs bidi isolation for mixed content | Localised command names via `name_localizations` / `description_localizations`; reply in `interaction.locale` | Command names have strict character rules and length limits (32 chars) |

## 9. Formatting with `Intl` (web, Node, Electron, Discord bots)

Not run — check before use.
```ts
const locale = navigator.language;              // or interaction.locale in a Discord bot, e.g. "de", "ja", "ar"
const n = new Intl.NumberFormat(locale).format(12450.5);                       // de: "12.450,5"  en-GB: "12,450.5"
const money = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }).format(9.99); // de: "9,99 €"
const pct = new Intl.NumberFormat(locale, { style: "percent" }).format(0.65); // ar may use "٦٥٪" depending on locale/numbering system
const when = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-1, "day"); // en: "yesterday"
const list = new Intl.ListFormat(locale, { type: "conjunction" }).format(["Ana", "Ben", "Chen"]); // en: "Ana, Ben, and Chen"
const plural = new Intl.PluralRules(locale).select(3);                        // "few" in pl/ar/ru, "other" in en
const dir = new Intl.Locale(locale).getTextInfo?.().direction ?? "ltr";      // "rtl" for ar/he; getTextInfo support varies
```
Never format numbers by string concatenation; never assume `,` is the thousands separator. Currency position and spacing differ (`£9.99`, `9,99 €`, `US$9.99`) — let `Intl` decide. Discord also has timestamp markup `<t:UNIX:f>` that renders in each user's own locale and time zone.

## 10. React i18n with ICU messages (no concatenation)

Not run — check before use (FormatJS / `react-intl`).
```tsx
import { FormattedMessage, IntlProvider } from "react-intl";

const messages = {
  en: { coins: "{count, plural, =0 {No coins} one {# coin} other {# coins}}", greet: "Welcome back, {name}" },
  de: { coins: "{count, plural, =0 {Keine Münzen} one {# Münze} other {# Münzen}}", greet: "Willkommen zurück, {name}" },
  ar: { coins: "{count, plural, zero {لا عملات} one {عملة واحدة} two {عملتان} few {# عملات} many {# عملة} other {# عملة}}",
        greet: "مرحبًا بعودتك، {name}" },
};

export function App({ locale }: { locale: "en" | "de" | "ar" }) {
  return (
    <IntlProvider locale={locale} messages={messages[locale]}>
      <div dir={locale === "ar" ? "rtl" : "ltr"} lang={locale}>
        <FormattedMessage id="greet" values={{ name: <bdi>NeonFox_99</bdi> }} />
        <FormattedMessage id="coins" values={{ count: 12 }} />
      </div>
    </IntlProvider>
  );
}
```
Arabic has six plural categories; ICU handles them if translators get the full message, which is why concatenation breaks.

## Decision guide

| If… | Then |
|---|---|
| Only European languages planned | Logical properties anyway (cheap), +40 % budget, pseudo-loc in CI |
| Arabic/Hebrew planned | Mirror from day one: logical properties / `FlowDirection`, mirrored icon set, RTL test pass every release |
| CJK planned | System font fallbacks, line height 1.7, no italics, test with real strings |
| A Roblox game with global players | `AutomaticSize` + `TextWrapped` everywhere, no text in images, test the top 5 player languages in Studio's language emulation |
| Tight UI (tray flyout, overlay HUD) | Icon + tooltip, abbreviations agreed in a glossary, test German first (usually the longest) |

## Worked example

**Translating an audio-switcher tray flyout (WPF/WinUI) and the Roblox shop into German (long) and Arabic (RTL).**

### A. Tray flyout, 360 px wide

| String (en-GB) | de-DE | ar | Layout decision |
|---|---|---|---|
| "Volume" (header) | "Lautstärke" (+67 %) | "مستوى الصوت" | Header is a `TextBlock` with `TextTrimming="CharacterEllipsis"` only as a last resort; 360 px fits both at 14 px Semibold |
| "Open app" | "App öffnen" | "فتح التطبيق" | Link button `Width="Auto"` |
| "Restore on exit" | "Beim Beenden wiederherstellen" (+93 %) | "الاستعادة عند الخروج" | Quick tile label wraps to 2 lines: tile height grows from 64 to 80 px (`MinHeight="64"`, not `Height`) |
| "Per-device" | "Pro Gerät" | "لكل جهاز" | — |
| "Active" status chip | "Aktiv" | "نشط" | Chip `Padding="8,2"`, auto width |
| "65 %" | "65 %" | "65٪" or "65 %" | Number formatting from `CultureInfo` (Arabic may use `٪`). The slider itself mirrors in RTL (minimum on the right); only the numeric value text stays `LeftToRight` |

German rules applied: no fixed widths on text; quick tiles 104 × `MinHeight` 64; tooltip on any trimmed text; the flyout height recalculates (`SizeToContent="Height"`) and still caps at 600 px with a `ScrollViewer`.

Arabic rules applied: `FlowDirection="RightToLeft"` set on the flyout root when `CultureInfo.CurrentUICulture.TextInfo.IsRightToLeft`; header status chip moves to the left edge automatically; the settings gear (non-directional) not mirrored; the "Open app ›" chevron mirrored (`‹`); body font Segoe UI (has Arabic) at 14 px, line height raised to 1.6 (`LineHeight="22"` with `LineStackingStrategy="BlockLineHeight"`).

Not run — check before use.
```csharp
// TrayFlyout.xaml.cs — set direction and font fallback once, from the UI culture
using System.Globalization;
using System.Windows;

public partial class TrayFlyout : Window
{
    public TrayFlyout()
    {
        InitializeComponent();
        var culture = CultureInfo.CurrentUICulture;
        FlowDirection = culture.TextInfo.IsRightToLeft ? FlowDirection.RightToLeft : FlowDirection.LeftToRight;
        if (culture.TextInfo.IsRightToLeft)
            Resources["BodyLineHeight"] = 22.0;   // consumed by TextBlock styles via DynamicResource
        ValueText.FlowDirection = FlowDirection.LeftToRight; // keep "65 %" digits and sign order stable
    }
}
```

### B. Roblox shop (1080p reference)

| Element | en | de | ar | Change |
|---|---|---|---|---|
| Tab "Boosts" | 6 chars | "Verstärker" (10) | "معززات" | Tabs use `AutomaticSize = X` + `UIPadding` 16; tab bar `UIListLayout` with `Padding` 8 |
| Buy button "Buy" | 3 chars | "Kaufen" (+100 %) | "شراء" | Button min width 160, `TextScaled = false`, `TextSize` 24, `UITextSizeConstraint` not needed |
| "Need 300 more" | 13 | "Noch 300 benötigt" (+31 %) | "تحتاج 300 إضافية" | `TextWrapped = true`, button grows to 2 lines max (height 48 → 64) |
| Coin counter | "12,450" | "12.450" | "12,450" or Arabic-Indic digits | Format with your own helper per locale; Roblox doesn't format numbers for you |

Arabic: call `Mirror.apply(shopRoot)` from section 6 after building; mark the coin icon, item art and the close X with the `NoMirror` attribute; the tab order reverses visually (first tab on the right) by negating `LayoutOrder` on tab buttons. Test with Studio's "Test → Player emulator → Locale" set to `ar` (**unverified** menu path; the Player Emulator exposes a locale setting).

## What great looks like (localisation layout acceptance)

- [ ] **Pseudo-locale build** shows every string bracketed and nothing clipped at +40 % (long) / +100 % (short).
- [ ] **German, Japanese and Arabic** screenshots of every main screen reviewed; no overlaps, no clipped diacritics, no mirrored logos/play icons.
- [ ] **No physical CSS properties** (`left`, `margin-left`, `text-align: left`) in component code — lint for them.
- [ ] **No string concatenation;** all messages use placeholders and ICU plurals.
- [ ] **Numbers, dates, currency and lists** go through `Intl` / `CultureInfo` / platform formatters.
- [ ] **Fonts cover every target script** with real bold weights; line heights raised for tall scripts.
- [ ] **LTR islands** for codes, keys, URLs, file paths and phone numbers inside RTL layouts.
- [ ] **Sleek check survives translation:** the one-primary-button rule, consistent widths and rhythm hold in German (buttons growing unevenly in a row is the usual failure — use equal-width rows only where text fits).

## Lint physical properties (web)

Not run — check before use (Stylelint config).
```json
{
  "plugins": ["stylelint-use-logical"],
  "rules": {
    "csstools/use-logical": ["always", { "except": ["width", "height", "min-width", "max-width", "top", "bottom"] }]
  }
}
```
For Tailwind, grep for `\b(ml|mr|pl|pr|left|right|text-left|text-right|border-l|border-r|rounded-l|rounded-r)-` in `.tsx` files and replace with `ms/me/ps/pe/start/end/text-start/text-end/border-s/border-e/rounded-s/rounded-e`.

## Second worked example: a Discord bot localised into German, Japanese and Arabic

| Surface | What changes | Rule |
|---|---|---|
| Slash command names | `/warn` → de `verwarnen`, ja `警告` | Set `name_localizations`; keep the English default; names must stay lowercase where the script has case and within 32 characters |
| Command descriptions | Translated, ≤ 100 characters | Write short source text; German expands |
| Option choices | Localised labels, stable values | Values never translated (code depends on them) |
| Replies | Use `interaction.locale` (user) for ephemeral replies; `interaction.guildLocale` for public messages | Public messages in the server's language, private ones in the user's |
| Embeds | Field names short; inline fields drop to full width when long | Avoid 3 inline fields with German labels; they wrap badly on mobile |
| Times | `<t:1767225600:R>` instead of formatted dates | Discord localises it |
| Numbers | `Intl.NumberFormat(interaction.locale)` | "12.450" in de |
| Arabic | Discord mirrors its client; your text needs `U+2068`/`U+2069` isolates around usernames and codes | e.g. `⁨${user}⁩` |
| Dashboard | `lang`/`dir` from the user's chosen language; logical CSS | Same rules as section 3 |

Not run — check before use (discord.js v14).
```ts
import { SlashCommandBuilder } from "discord.js";

export const warn = new SlashCommandBuilder()
  .setName("warn").setNameLocalizations({ de: "verwarnen", ja: "警告" })
  .setDescription("Warn a member").setDescriptionLocalizations({ de: "Ein Mitglied verwarnen", ja: "メンバーに警告する" })
  .addUserOption(o => o.setName("member").setNameLocalizations({ de: "mitglied", ja: "メンバー" })
    .setDescription("Who to warn").setDescriptionLocalizations({ de: "Wer verwarnt wird", ja: "警告する相手" })
    .setRequired(true));
```
See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] and [[Discord Bot Features That Make a Great Bot]].

## Common AI mistakes with localisation layout

| AI tends to… | Fix |
|---|---|
| Write `ml-2`, `left-0`, `text-left` | Logical utilities |
| Build sentences with template literals around translated fragments | One message per sentence with ICU placeholders |
| Use `toLocaleString()` without a locale or with `en-US` hard-coded | Pass the user's locale |
| Flip every icon with `scaleX(-1)` in RTL | Only directional icons |
| Set `w-24` on buttons | `min-w-*` + padding |
| Uppercase labels via CSS | Sentence case in the string |
| Load one Latin web font for all languages | Per-script font stacks / system fallbacks |
| Assume Unity/Roblox mirror like the web | Manual mirroring code |

## Pitfalls

| Mistake | Fix |
|---|---|
| Fixed `Width` on buttons and labels | `MinWidth` + padding; let text grow |
| `margin-left` everywhere | Logical properties / Tailwind `ms-` `me-` |
| Mirroring everything, including play icons, logos, numbers | Use the mirror/don't-mirror table; mark exceptions (`NoMirror`, `FlowDirection="LeftToRight"`) |
| Expecting WinUI to flip for Arabic Windows | Set `FlowDirection` yourself from the UI culture |
| Licence keys and codes reversed in RTL | LTR islands (`direction: ltr; unicode-bidi: isolate` / `FlowDirection="LeftToRight"`) |
| `TextScaled` on translated Roblox text | `AutomaticSize`, wrapping, size constraints |
| Uppercase CSS on all labels | Sentence case, or uppercase only for English |
| Letter-spacing on Arabic | `letter-spacing: 0` for `:lang(ar)` |
| Brand font with no CJK/Arabic glyphs | Fallback list per language; brand font for Latin headings only |
| Testing RTL only with pseudo-mirror | Also test real Arabic/Hebrew strings for shaping and bidi |
| Sentences built by concatenation | Full strings with placeholders and ICU plurals |
| Fixed-height rows clipping diacritics | Line height 1.5+ and rows that grow |

## Checklist
- [ ] No fixed widths on text; layouts reflow with +100 % on short strings and +40 % on long ones.
- [ ] Pseudo-locale build runs in development; all strings bracketed (nothing hard-coded).
- [ ] `lang` and `dir` set (web); `FlowDirection` set from culture (WPF/WinUI); RTL mirror helper (Roblox) if needed.
- [ ] Directional icons mirrored, non-directional ones not; LTR islands for codes, numbers, URLs.
- [ ] Fonts with fallbacks for every target script; line heights raised for tall scripts.
- [ ] No text in images; no uppercase transforms on translated text.
- [ ] Charts, sliders, progress bars, carousels and gestures checked in RTL.
- [ ] Tested with real strings in German (long), Japanese (CJK) and Arabic (RTL).

## FAQ

**How much space should I leave for translation?**
Short labels (up to 10 characters) can double or triple; long sentences grow about 30–40 %. Design with no fixed widths and test with pseudo-localisation rather than guessing per language.

**Does WinUI mirror automatically for Arabic?**
No — set `FlowDirection` on the root from the UI culture yourself (Microsoft Learn, checked 2026-11). WPF is the same.

**Should sliders and progress bars mirror in RTL?**
Yes: they represent direction of progress. Media playback controls, clocks, phone numbers, code and charts' numeric axes usually don't.

**Do I mirror icons?**
Only directional ones (back/forward arrows, "send", list indent). Checkmarks, search, settings and logos stay as they are.

**Is `TextScaled` fine for translated Roblox UI?**
Avoid it on long strings — text shrinks unevenly between languages. Use fixed `TextSize` with `TextWrapped` and `AutomaticSize`.

**Which languages should I test first?**
German (long words), Japanese (CJK line breaking and font) and Arabic (RTL). Those three catch most layout bugs.

**Where does string loading and pluralisation go?**
In [[Localisation for Desktop Apps]] (resx/resw, plurals, formatting) and [[Localisation of Roblox Games]] (Translator Portal, `LocalizationService`).
**Do Discord slash command names need translating?**
Optional but valuable for non-English servers: set `name_localizations` and `description_localizations`. Keep option values in English since code depends on them.

**Does SwiftUI or Compose mirror automatically?**
Yes, when the app declares RTL support and uses leading/trailing (start/end) APIs and auto-mirrored icons. Absolute offsets and custom drawing do not mirror.

## Unverified / changes fast
- German/Arabic translations in the worked example are illustrative, not professional translations; the Roblox Player Emulator locale path is **unverified**.
- Per-language expansion ranges are industry rules of thumb; only the length-based IBM table is from a cited source.
- Windows pseudo-locale names (`qps-ploc`, `qps-ploca`, `qps-plocm`) and whether `CultureInfo` resolves them on every Windows build.
- Media-control and chart time-axis mirroring conventions differ between design systems; verify with your target users.
- Roblox Arabic/RTL layout support and the current list of auto-translated languages.
- WinUI `ContentDialog` max width and custom title-bar drag-region behaviour in RTL.
- Arabic/Devanagari "+1–2 px" size adjustment is a design rule of thumb.
- Unity 6 RTL text support status and plugins (e.g. community RTL TextMeshPro packages) — check before choosing.
- `Intl.Locale.prototype.getTextInfo` support differs across browsers/Node versions (older implementations used a `textInfo` getter).
- Discord localisation field rules (character sets, 32-char names) — check the current application commands docs.

## Real-world references
- [[Localisation for Desktop Apps]] — resource files, plurals, formatting and translation workflow.
- [[Localisation of Roblox Games]] — auto-translation, locale tables, store pages.
- [[Screen Blueprints - Common App and Web Screens]] — blueprints list text-expansion risks per screen.
- [[Desktop and Tray App UI References]] — flyouts and settings to test against long strings.
- W3C Internationalization — https://www.w3.org/International/
- Apple HIG, Right to left — https://developer.apple.com/design/human-interface-guidelines/right-to-left
- Windows design, globalising layouts — https://learn.microsoft.com/en-us/windows/apps/design/
- Material 3 — https://m3.material.io/
- [[Sleek SaaS and Web App UI References]] · [[Sleek Mobile App UI References]] — test these layouts mentally with German strings: equal-width button rows and tight nav labels are where sleek designs break.
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] — command and embed constraints for localised bots.

## Sources
- W3C Internationalization – Text size in translation (IBM expansion table, vertical space, CJK width; checked 2026-11): https://www.w3.org/International/articles/article-text-size
- Microsoft Learn – Adjust layout and fonts, and support RTL (FlowDirection not automatic, `layoutdir-rtl` qualifier, LanguageFont; page dated 2026-08-29, checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/globalizing/adjust-layout-and-fonts--and-support-rtl
- Microsoft Learn – Segoe Fluent Icons (mirrored glyph variants; checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/style/segoe-fluent-icons-font
- Material Design – Bidirectionality (mirroring rules): https://m2.material.io/design/usability/bidirectionality.html
- Apple HIG – Right to left: https://developer.apple.com/design/human-interface-guidelines/right-to-left
- MDN – CSS logical properties and values; `:dir()`: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values
- W3C – Inline markup and bidirectional text in HTML: https://www.w3.org/International/articles/inline-bidi-markup/
- Tailwind CSS – RTL support (`rtl:`/`ltr:` variants, logical utilities): https://tailwindcss.com/docs/hover-focus-and-other-states#rtl-support
- Roblox Creator Docs – Localization overview: https://create.roblox.com/docs/production/localization
- Discord Developer Docs – Application commands localization: https://discord.com/developers/docs/interactions/application-commands#localization
- MDN – Intl (NumberFormat, PluralRules, ListFormat, RelativeTimeFormat): https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl
- FormatJS – ICU message syntax: https://formatjs.github.io/docs/core-concepts/icu-syntax
- Godot – Internationalizing games (layout direction, BiDi): https://docs.godotengine.org/en/stable/tutorials/i18n/internationalizing_games.html
- Android Developers – Support RTL layouts / auto-mirrored icons: https://developer.android.com/training/basics/supporting-devices/languages

## Related
- [[Localisation for Desktop Apps]] — resource files, plurals, formatting, translation workflow
- [[Fonts & Typography]] · [[Visual Design Fundamentals]] (type scales)
- [[Modern HTML and CSS Features]] — logical properties and `:dir()`
- [[Icon Systems - Building a Custom Icon Set]] — mirrored icon variants
- [[Forms and Validation UX]] — labels that wrap, LTR fields
- [[Accessibility Checklist]] · [[UI Development]] · [[UI Design MOC]]
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Sleek SaaS and Web App UI References]]
