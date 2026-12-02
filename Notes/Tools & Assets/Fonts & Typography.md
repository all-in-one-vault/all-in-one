---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, fonts]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "Font picks for desktop apps, websites and games (Inter, Geist, JetBrains Mono, Segoe UI Variable, chunky Google display fonts), the licence rules for shipping them, how to embed them in WPF, WinUI, Electron, web, Godot and Unity, and what Roblox lets you use."
use-when: ["choosing UI and display fonts for an app or game", "checking if a font can be bundled in a paid app", "embedding a custom font in WPF, WinUI, Electron or a website", "picking Roblox fonts for a simulator UI", "replacing GothamBlack after the Gotham removal"]
stack: [wpf, winui, electron, web, css, roblox, godot, unity]
level: beginner
verified: 2026-11-28
---

# Fonts & Typography

Font picks for apps and games, the licensing basics, how to get fonts into each stack, and what Roblox actually lets you use.

> [!summary] TL;DR
> - **Windows desktop app:** use the system font **Segoe UI Variable** (don't bundle it). If you want a brand look, embed **Inter** or **Geist** (both OFL).
> - **Website / Electron / SaaS:** **Inter** or **Geist** for UI, **JetBrains Mono** or **Geist Mono** for codes, keys and numbers. Self-host as WOFF2.
> - **Games:** one chunky display face (**Lilita One, Titan One, Fredoka, Luckiest Guy, Bangers, Baloo 2**) for titles/buttons + one clean sans for body. All OFL.
> - **Licence rule:** OFL/Apache = embed freely, never sell the font file alone. "Free for personal use" = **not** for anything that earns money. Adobe Fonts = not for embedding in apps.
> - **Roblox:** no font uploads. Use built-ins (FredokaOne, LuckiestGuy, Bangers, BuilderSans…) or `Font.fromName`/Creator Store fonts. **Gotham was removed 2024-05-28** (now maps to Montserrat).

## Use this note when
- Picking fonts at the start of a project or a rebrand.
- Checking licence rules before bundling a font in an installer, game build or website.
- Embedding fonts in code (snippets below).
- Wrong note? Type scale, line height and hierarchy rules live in [[Visual Design Fundamentals]] and [[Design Systems and Tokens]]. Roblox UI building is in [[UI Development]].

## Font licensing basics

| Licence | What it means for you |
|---|---|
| **SIL Open Font License (OFL) 1.1** | The licence used by most Google Fonts, Inter, Geist, JetBrains Mono, Cascadia Code, Fira Code and IBM Plex. You can use it in commercial apps and games and bundle it inside software you sell (games and mobile apps are explicitly OK). You **can't sell the font files on their own**, and modified versions must not reuse a Reserved Font Name. Using the font doesn't change your app's licence. Ship `OFL.txt` with the files. |
| **Apache 2.0 / Ubuntu Font Licence** | A few Google Fonts use these. Also permissive for commercial use. Roboto was historically Apache 2.0; the current variable Roboto on Google Fonts is listed under OFL (**unverified** — check the specimen's licence tab). |
| **ITF Free Font License (Fontshare)** | Free for personal and commercial use but **not open source**. Don't redistribute the font files: send people to fontshare.com instead. Bundling inside an app is a grey area (**unverified**) — ask ITF or choose OFL. |
| **"Free for personal use" (dafont-style)** | **Not** OK for a game or app that earns money. You need to buy a commercial licence. |
| **Adobe Fonts (Creative Cloud)** | Licensed through your subscription for desktop design and web projects via Adobe's kit. **Embedding the font files in an app or game you distribute is not covered** (**unverified** exact 2026 wording). |
| **Commercial foundry licences** | Sold separately as Desktop, Web (by page views), **App/Embedding** (by app or install count) and ePub. You need the **app** licence to ship the file in software. |
| **System fonts** (Segoe UI Variable, Segoe Fluent Icons, San Francisco) | Use by name on their own OS. **Never copy the files** into your installer, website or Electron app. |

General rule: use fonts in **rendered images** (logos, thumbnails, store screenshots) as freely as the licence allows. Be stricter about **shipping font files** inside a product, because users can extract them.

## Fonts for apps (UI and body)

| Name | What it's for | Licence | Variable? | Where | Notes |
|---|---|---|---|---|---|
| **Segoe UI Variable** | Windows 11 system UI font with optical sizes (Display, Text, Small) | Microsoft system font | Yes | Built into Windows 11 | Default in WinUI 3. In WPF set `FontFamily="Segoe UI Variable Text"` with fallback `Segoe UI`. Don't bundle |
| **Inter** | Neutral UI sans built for screens, tall x-height, tabular numbers (`tnum`), slashed zero. Inter 4.0 added an optical-size axis (Inter Display) | OFL | Yes | https://fonts.google.com/specimen/Inter , https://rsms.me/inter/ | The safest default for dashboards, settings screens, admin panels |
| **Geist / Geist Mono** | Vercel's Swiss-style sans and mono. Modern "developer tool" look | OFL 1.1 | Yes | https://vercel.com/font | Also **Geist Pixel** (2026-02-06; five bitmap-style styles: Square, Grid, Circle, Triangle, Line) and **Geist Serif**. npm package `geist`; Fontsource has it too |
| **JetBrains Mono** | Monospace for code, keys, TOTP codes, logs. Optional ligatures | OFL | Yes | https://www.jetbrains.com/lp/mono/ , Google Fonts | Turn ligatures **off** for passwords and keys (`font-variant-ligatures: none`) so `!=` isn't drawn as one glyph |
| **Cascadia Code / Cascadia Mono** | Microsoft's terminal font (Windows Terminal). Mono variant has no ligatures | OFL | Yes | https://github.com/microsoft/cascadia-code | Good native-feeling mono for Windows tools |
| **IBM Plex Sans / Mono** | Corporate, slightly technical | OFL | Partly | Google Fonts | Good for security/enterprise tone |
| **Nunito** | Friendly sans with rounded ends. Good for kids or casual apps | OFL | Yes | https://fonts.google.com/specimen/Nunito | Also a Roblox built-in |
| **Poppins** | Geometric sans for headings and marketing pages | OFL | No (static weights) | https://fonts.google.com/specimen/Poppins | Heavy file set; use 2–3 weights only |
| **Manrope, Plus Jakarta Sans, DM Sans, Outfit** | Trendy SaaS/landing-page sans | OFL | Yes | Google Fonts | Pick one; they look alike at small sizes |
| **Source Sans 3 / Noto Sans** | Wide language coverage | OFL | Yes | Google Fonts | **Noto** covers almost every script — use as fallback for localisation (see [[Localisation for Desktop Apps]]) |

## Fonts for games (chunky cartoon display)

These are the "simulator" look: thick, rounded and cheerful. Use them for titles, buttons and numbers, not long paragraphs. Pair one with a clean sans for body text.

| Name | What it's for | Licence | Link |
|---|---|---|---|
| Lilita One | Heavy, slightly condensed, soft corners. Great for button labels | OFL | https://fonts.google.com/specimen/Lilita+One |
| Titan One | Very heavy, inflated, brush-lettering feel. Big headlines and currency counters | OFL | https://fonts.google.com/specimen/Titan%2BOne |
| Baloo 2 | Friendly rounded display with several weights. Covers Indian scripts, Arabic and Latin | OFL | https://fonts.google.com/specimen/Baloo+2 |
| Fredoka | The most-used rounded "bubble" UI font. Variable weights. Also built into Roblox (as FredokaOne) | OFL | https://fonts.google.com/ (search "Fredoka") |
| Luckiest Guy | Chunky retro-cartoon caps for titles. Also built into Roblox | OFL | https://fonts.google.com/ (search "Luckiest Guy") |
| Bangers | Comic-book action caps for hype text. Also built into Roblox | OFL | https://fonts.google.com/ (search "Bangers") |
| Press Start 2P, Silkscreen, Pixelify Sans, Geist Pixel | Pixel/retro HUDs | OFL | Google Fonts / vercel.com/font |
| Russo One, Orbitron, Exo 2, Rajdhani | Sci-fi / esports / gaming-utility look (good for an FPS-overlay or game-launcher app) | OFL | Google Fonts |
| Bebas Neue, Anton | Tall condensed caps for trailers and thumbnails | OFL | Google Fonts |

Font attribution and licence list for all Google Fonts: https://fonts.google.com/attribution

## Fontshare

| Name | What it's for | Free/Paid | Licence | Link |
|---|---|---|---|---|
| Fontshare (Indian Type Foundry) | About 100 quality families (Satoshi, General Sans, Clash Display, Cabinet Grotesk…) for brand and marketing work, a step up from the most common Google Fonts | Free | Mix of ITF Free Font License (proprietary) and OFL. Commercial use allowed, but don't redistribute files | https://www.indiantypefoundry.com/news/introducing-fontshare |

Other good sources: **Fontsource** (npm packages for self-hosting Google and other open fonts: `@fontsource-variable/inter`), **Velvetyne** and **The League of Moveable Type** (libre display fonts), **Google Fonts** (filter by licence is not offered — all are open), **Collletttivo** (libre, check each).

## Roblox fonts

Roblox **does not let creators upload their own font files** (still true in community threads as of 2025–26). You can choose from:

1. **Built-in `Enum.Font` faces.** Game-friendly ones are **FredokaOne, LuckiestGuy, Bangers, DenkOne, PermanentMarker, Cartoon, Arcade, SciFi, Creepster, Michroma, Sarpanch, Jura**. For UI there are **BuilderSans (+Medium/Bold/ExtraBold), Nunito, Roboto, Ubuntu, SourceSans, Oswald, TitilliumWeb, Arimo** and others (53 enum items in total). Montserrat isn't in the enum: get it through `FontFace`.
2. **`Font.fromName(...)` / `FontFace`**, which gives access to the 160+ font faces in the font library, with weights and styles. For example `Font.fromName("FredokaOne")` or `Font.new("rbxasset://fonts/families/Montserrat.json", Enum.FontWeight.Black)`.
3. **Creator Store fonts.** Roblox added a font section with 81 extra families, and you can use them by asset ID (including in RichText).
4. **Builder** (Roblox's own family): Builder Sans (UI), Builder Extended (bold and expressive) and Builder Mono (code).

**Gotham and Arial were removed on 28 May 2024.** Gotham now maps to **Montserrat** and Arial to **Arimo**. The `GothamBlack` enum still exists, but the announcement didn't cover how it's mapped, so test it in Studio rather than relying on the old look. (Some house styles in this vault still specify GothamBlack; treat that as "Montserrat Black via FontFace" and check it visually.)

For custom lettering (a unique logo font), render it as an **image or sprite sheet** (community modules use ImageRectOffset/Size). Make sure the font's licence allows that, because OFL does.

```lua
-- Roblox: chunky title + readable body (not run in Studio)
local title = Instance.new("TextLabel")
title.FontFace = Font.fromName("FredokaOne")
title.TextScaled = true

local body = Instance.new("TextLabel")
body.FontFace = Font.new("rbxasset://fonts/families/BuilderSans.json", Enum.FontWeight.Medium)
body.TextSize = 18

local stroke = Instance.new("UIStroke")
stroke.Thickness = 3
stroke.Parent = title -- dark outline keeps text readable on bright backgrounds
```

## Embedding fonts in other stacks

Snippets below were not compiled; they follow each framework's documented pattern.

**WPF** — add `Fonts/Inter.ttf` with Build Action *Resource*, then reference the family name after the hash:

```xml
<Window.Resources>
  <FontFamily x:Key="UiFont">pack://application:,,,/Fonts/#Inter</FontFamily>
</Window.Resources>
<TextBlock FontFamily="{StaticResource UiFont}" Text="Vault unlocked"/>
```

**WinUI 3** — add the TTF under `Assets/Fonts/` (Content), then:

```xml
<FontFamily x:Key="UiFont">ms-appx:///Assets/Fonts/Inter.ttf#Inter</FontFamily>
```

**Web / Electron** — self-host WOFF2 (faster, works offline in Electron, avoids sending visitor IPs to Google — a German court fined a site over Google Fonts CDN use in 2022):

```css
@font-face {
  font-family: "Inter";
  src: url("/fonts/InterVariable.woff2") format("woff2");
  font-weight: 100 900;
  font-display: swap;
}
:root { font-family: "Inter", "Segoe UI Variable Text", system-ui, sans-serif; }
.code { font-family: "JetBrains Mono", ui-monospace, monospace; font-variant-ligatures: none; font-variant-numeric: tabular-nums; }
```

Or `npm i @fontsource-variable/inter` and `import "@fontsource-variable/inter";`. Next.js: `next/font` self-hosts automatically; `geist` package exports `GeistSans`/`GeistMono`.

**Godot 4** — drop TTF/OTF into the project; set it on a `Theme` (default font) or a `LabelSettings`. Use **MSDF** rendering in the import settings for text that scales a lot. Use `FontVariation` for weight/embolden on variable fonts.

**Unity 6** — create a **TextMeshPro Font Asset** (SDF) from the TTF via *Window → TextMeshPro → Font Asset Creator*; include only the character sets you need (plus fallbacks for CJK).

More pipeline detail: [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]].

## Subsetting and file-size budgets

A full variable Inter TTF is several hundred KB; the Latin-only WOFF2 is far smaller. Subset fonts you ship on the web, and consider it for apps that only show Latin text. **OFL allows subsetting** (it's a modification), but a modified font must not keep a Reserved Font Name if the original declares one — Inter, Geist and JetBrains Mono don't declare RFNs as far as their repos show (**unverified** per family; check the `OFL.txt` header).

Not run — check before use.

```powershell
# fonttools (MIT): pip install fonttools brotli
# Latin + Latin-1 + common punctuation, keep tabular numbers and the variable axes
pyftsubset InterVariable.ttf `
  --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+2000-206F,U+20AC,U+2122,U+2190-2193" `
  --layout-features="kern,liga,calt,tnum,zero,ss01" `
  --flavor=woff2 --output-file=InterVariable-latin.woff2
```

| Where | Budget | Notes |
|---|---|---|
| Website first load | 1–2 WOFF2 files, under about 150 KB total | Preload only the body face |
| Electron/desktop app | No hard budget, but one variable file per family | Bundled, so no network cost |
| Unity TMP | One SDF atlas 1024–2048² per font + fallbacks | Static atlas for UI, dynamic for chat/names |
| Godot | TTF + MSDF where text scales | — |
| Roblox | No files — built-ins only | Custom lettering as images |

## Paid fonts: what the licence types mean in practice

| Licence type | Typical pricing basis | Covers | Needed when |
|---|---|---|---|
| Desktop | Per user/computer | Making logos, images, print, store art | You design marketing art with it |
| Web | Per monthly page views or domain | `@font-face` on your site | The site uses the font live |
| **App / embedding** | Per app title, often by install or download count | Shipping the font file inside an app or game | You bundle it in your installer, MSIX, Electron, Unity or Godot build |
| Broadcast / video | Per production | Trailers, YouTube | Some foundries require it for trailers |
| ePub | Per title | E-books | Rare for devs |

App licences from commercial foundries often cost far more than desktop licences (a few hundred USD per app title is common — **unverified**, varies widely). For a solo dev, an OFL font almost always wins. Check each foundry's EULA for words like "embed", "application", "software" and "game".

## Decision guide

| Building | UI font | Display / numbers | Mono |
|---|---|---|---|
| Windows 11 tray tool (focus timer, clipboard history) | Segoe UI Variable | Segoe UI Variable Display semibold, or Rajdhani for a bold condensed header | Cascadia Mono |
| 2FA authenticator (desktop + extension + site) | Inter everywhere (bundle it) | Inter Display | JetBrains Mono, ligatures off |
| SaaS/landing page | Geist or Inter | Geist / Plus Jakarta Sans | Geist Mono |
| Roblox simulator | BuilderSans Medium | FredokaOne / LuckiestGuy | BuilderMono |
| Godot/Unity casual game | Nunito | Lilita One / Titan One | — |
| Retro / pixel game | Pixelify Sans | Press Start 2P / Geist Pixel | Silkscreen |

## Typography rules of thumb
- Two families max (one sans + one display or mono). Use weight and size for hierarchy.
- Body 14–16 px on desktop (WinUI body is 14 epx), 16 px+ on web, larger on phones and TV.
- Use **tabular numbers** for anything that changes (FPS counters, timers, currency, TOTP codes) so digits don't jiggle.
- Line length 50–75 characters; line height 1.4–1.6 for body.
- Test with real strings: German, long usernames, big numbers (1,234,567,890 coins).

## Worked example — fonts for a focus-timer tray app, its website and store art

**Brief:** native-feeling Windows 11 focus timer (Pomodoro-style) with a bold, condensed heading style; the website and Microsoft Store art should match.

1. **App UI body:** **Segoe UI Variable** (system font, used by name, never bundled). WinUI 3 uses it by default; nothing to ship.
2. **App headings and the big countdown readout:** **Rajdhani SemiBold** (Google Fonts, SIL OFL 1.1).
   - Licence check: open the Google Fonts specimen → *License* tab → OFL 1.1. Download the family zip; it contains `OFL.txt`.
   - OFL allows bundling in a paid app. It forbids selling the font file alone. Rule satisfied.
   - Record: `fonts/Rajdhani-SemiBold.ttf | Indian Type Foundry | fonts.google.com/specimen/Rajdhani | OFL 1.1 | 2026-11-28 | App headings, website h1`.
3. **Numbers:** the countdown changes every second, so enable tabular figures. Rajdhani's tabular support is **unverified**; if digits jiggle, use Segoe UI Variable with `Typography.NumeralAlignment="Tabular"` for the readout instead.
4. **Embed in WinUI:** copy `Rajdhani-SemiBold.ttf` to `Assets/Fonts/` (Content), resource `ms-appx:///Assets/Fonts/Rajdhani-SemiBold.ttf#Rajdhani`. Verify the internal family name is "Rajdhani" in Windows' font preview, else the reference silently falls back.
5. **Notices:** append `OFL.txt` (with the Rajdhani copyright line) to `THIRD-PARTY-NOTICES.txt`; About page links to it.
6. **Website:** self-host `Rajdhani-SemiBold` and `InterVariable` as subset WOFF2 (script above). No Google Fonts CDN, so no visitor IPs sent to Google — matters under EU/UK GDPR and similar privacy laws elsewhere.
7. **Store art:** title text on the website hero and promo images uses Rajdhani (image use is fine under OFL). Microsoft Store **super hero art must contain no text**, so the font appears only in screenshots (real UI) and on the website.
8. **Check:** 100–200% scaling, Contrast themes, German UI strings (longer), and a long value such as `120:00` to check width.

Result: one bundled font file, one licence text, no system fonts copied, and consistent branding across app, site and store.

## What great looks like (acceptance checklist)

- [ ] **Licence proven per file:** each shipped font has its `OFL.txt` (or commercial app licence) next to it and a `CREDITS.md` row.
- [ ] **A type scale, not ad-hoc sizes:** 6–8 named steps (caption → display) as tokens, used everywhere.
- [ ] **No layout shift on the web:** fallback stack with metric overrides (`size-adjust`, `ascent-override`) or `next/font`'s automatic fallback; CLS from fonts ≈ 0.
- [ ] **No invisible text:** `font-display: swap` (or `optional` for non-critical faces); body face preloaded.
- [ ] **Coverage for every language shipped**, plus emoji and user-generated text (names, chat) through fallbacks.
- [ ] **Numbers behave:** tabular figures for timers, prices, stats; `0`/`O` and `1`/`l`/`I` distinguishable in codes.
- [ ] **Readable at the smallest real size:** 12–14 px desktop UI minimum, 16 px web body, game HUD text tested on a phone at arm's length; text scales with OS/app text-size settings where the platform supports it.
- [ ] **Contrast and stroke:** game text over busy scenes has an outline/shadow or a backing panel.
- [ ] **Truncation planned:** ellipsis, wrapping or auto-size rules for long strings (German +30%, usernames 20+ chars).

## Type scale tokens (one source, three platforms)

| Token | Web (rem, 16 px base) | WinUI / WPF (epx) | Roblox (`TextSize` at 1080p reference) |
|---|---|---|---|
| `caption` | 0.75 (12) | 12 | 18 |
| `body` | 1 (16) | 14 | 22 |
| `body-strong` | 1 (16), 600 | 14 SemiBold | 22 Bold |
| `subtitle` | 1.25 (20) | 20 | 28 |
| `title` | 1.75 (28) | 28 | 40 |
| `display` | clamp(2.25rem, 4vw + 1rem, 4rem) | 40–68 | 64 (with `UITextSizeConstraint`) |

WinUI's own type ramp (Caption 12, Body 14, Subtitle 20, Title 28, Title Large 40, Display 68) is the reference for native Windows apps; use the built-in styles (`BodyTextBlockStyle`, `TitleTextBlockStyle`) rather than redefining.

```css
/* Web: fluid display size with sensible bounds */
:root {
  --font-sans: "Inter", "Inter Fallback", system-ui, sans-serif;
  --text-display: clamp(2.25rem, 4vw + 1rem, 4rem);
}
h1 { font: 700 var(--text-display)/1.1 var(--font-sans); letter-spacing: -0.02em; text-wrap: balance; }
p  { max-width: 68ch; text-wrap: pretty; }
```

## Avoiding layout shift with a metric-matched fallback (web, not run — check before use)

```css
/* Make Arial occupy the same space as Inter while Inter loads */
@font-face {
  font-family: "Inter Fallback";
  src: local("Arial");
  size-adjust: 107%;          /* values are illustrative — generate real ones with a tool */
  ascent-override: 90%;
  descent-override: 22%;
  line-gap-override: 0%;
}
```

Generate exact values with **Fontaine**/**Capsize** (or let `next/font` and Astro's Fonts API do it automatically). Wrong values are worse than none — measure CLS in Lighthouse after adding.

## Unity 6: TextMeshPro fallback chain in code (not run — check before use)

```csharp
using TMPro;
using UnityEngine;

public sealed class FontFallbacks : MonoBehaviour
{
    [SerializeField] TMP_FontAsset primary;          // e.g. Lilita One SDF (static atlas, Latin)
    [SerializeField] TMP_FontAsset[] fallbacks;      // Noto Sans dynamic, Noto Sans JP dynamic, emoji sprite asset…

    void Awake()
    {
        primary.fallbackFontAssetTable ??= new();
        foreach (var f in fallbacks)
            if (!primary.fallbackFontAssetTable.Contains(f))
                primary.fallbackFontAssetTable.Add(f);
    }
}
```

Usually configured once in the inspector (Font Asset → Fallback Font Assets) or globally in **TMP Settings → Fallback Font Assets**; code is useful when fallbacks are loaded per language via Addressables. Dynamic font assets for user text; static atlases for fixed UI strings.

## Godot 4: theme default font with fallbacks (GDScript, not run — check before use)

```gdscript
# autoload/fonts.gd
extends Node

func _ready() -> void:
	var main := load("res://fonts/Nunito-Variable.ttf") as FontFile
	var jp := load("res://fonts/NotoSansJP-Regular.ttf") as FontFile
	var emoji := load("res://fonts/NotoColorEmoji.ttf") as FontFile
	main.fallbacks = [jp, emoji]
	var theme := ThemeDB.get_project_theme()
	if theme == null:
		theme = Theme.new()
	theme.default_font = main
	theme.default_font_size = 20
	get_tree().root.theme = theme
```

Setting the font in **Project Settings → GUI → Theme → Custom Font** is simpler for most projects; script it when fallbacks depend on the chosen language. MSDF on display faces that animate or scale.

## Language coverage cheat sheet

| Script | Good OFL fallback | Size note |
|---|---|---|
| Latin, Cyrillic, Greek | Inter, Noto Sans, IBM Plex Sans | Small |
| Japanese | Noto Sans JP / M PLUS Rounded 1c (rounded, game-friendly) | 4–10 MB per weight unsubsetted — subset or use dynamic atlases |
| Chinese (Simplified/Traditional) | Noto Sans SC / TC | Very large; dynamic font assets in engines |
| Korean | Noto Sans KR, Pretendard (OFL) | Large |
| Arabic, Hebrew (RTL) | Noto Sans Arabic / Hebrew, IBM Plex Sans Arabic | Needs shaping (HarfBuzz) — Godot and browsers do it; check TMP RTL support |
| Thai, Devanagari | Noto Sans Thai / Devanagari, Baloo 2 (Devanagari) | Needs shaping |
| Emoji | Noto Color Emoji (OFL) or platform emoji | Colour fonts unsupported in some engines → sprite fallback |

See [[Localisation and Translation Tools]] and [[Localisation Layout - RTL and Text Expansion]].

## Second worked example — fonts for a Discord bot's generated welcome cards

1. **Need:** the bot renders a 1024×400 PNG welcome card with the member's name and avatar, posted in a welcome channel.
2. **Fonts:** **Lilita One** (OFL) for "WELCOME", **Inter** (OFL) for the username, **Noto Sans JP/KR/SC** and **Noto Color Emoji** as fallbacks because Discord usernames and display names can contain any script and emoji.
3. **Licence:** OFL allows embedding in software and server-side rendering; the font files live in the bot's private repo with `OFL.txt` files. Generated images are fine to post.
4. **Rendering (Node, not run — check before use):**

```ts
import { GlobalFonts, createCanvas, loadImage } from "@napi-rs/canvas";
GlobalFonts.registerFromPath("fonts/LilitaOne-Regular.ttf", "Lilita One");
GlobalFonts.registerFromPath("fonts/InterVariable.ttf", "Inter");
GlobalFonts.registerFromPath("fonts/NotoSansJP-Regular.ttf", "Noto Sans JP");
GlobalFonts.registerFromPath("fonts/NotoColorEmoji.ttf", "Noto Color Emoji");

export async function welcomeCard(name: string, avatarUrl: string) {
  const canvas = createCanvas(1024, 400);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#101018"; ctx.fillRect(0, 0, 1024, 400);
  ctx.font = "72px 'Lilita One'"; ctx.fillStyle = "#FFC800"; ctx.fillText("WELCOME", 340, 170);
  ctx.font = "600 44px Inter, 'Noto Sans JP', 'Noto Color Emoji'";
  ctx.fillStyle = "#F3F4F6";
  const safe = name.length > 24 ? name.slice(0, 23) + "…" : name;   // truncate long names
  ctx.fillText(safe, 340, 240);
  const avatar = await loadImage(avatarUrl);
  ctx.save(); ctx.beginPath(); ctx.arc(170, 200, 120, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(avatar, 50, 80, 240, 240); ctx.restore();
  return canvas.encode("png");
}
```

5. **Checks:** names in Japanese, Arabic (RTL — canvas needs `ctx.direction = "rtl"` for proper layout), emoji-only names, 32-character names; card readable in Discord's mobile preview.
6. **Safety:** strip or escape mentions in any text echoed back; never render user-supplied URLs other than Discord CDN avatars ([[Discord Bot Security, Permissions and Abuse Prevention]]).
7. **Feature context:** [[Discord Bot Features That Make a Great Bot]].

## Common AI mistakes with fonts

| Mistake | Fix |
|---|---|
| Suggesting fonts from "free font" sites without checking commercial terms | OFL/Apache sources only, or buy an app licence |
| Linking Google Fonts CDN in EU/UK projects without consent | Self-host |
| Using `GothamBlack` in new Roblox code | Montserrat via `FontFace`, or Builder/Fredoka |
| WPF URI with file name instead of family name | `/Fonts/#Inter` |
| Only Latin glyphs in a game with global players | Noto fallbacks |
| Proportional digits in timers and counters | Tabular figures |
| Ligatures on for passwords/keys | `font-variant-ligatures: none` |
| Loading every weight of a static family | Variable font or 2–3 weights |

## Pitfalls
- **Shipping a "free" dafont font** in a paid game. Replace it with an OFL look-alike.
- **Bundling Segoe UI** in an Electron app or website. It's a Microsoft system font.
- **Loading 12 weights of Poppins** for a landing page. Use a variable font or 2–3 weights.
- **Ligatures on in password fields** turn `->` and `!=` into single glyphs — confusing when users read secrets.
- **Relying on GothamBlack** in Roblox style guides after 2024-05-28 — verify the mapped look in Studio.
- **Forgetting fallbacks** for CJK, Arabic and emoji; text shows as boxes. Add Noto fallbacks.
- **Google Fonts CDN without consent** in the EU — self-host instead.
- **Internal family name mismatch** in WPF/WinUI font URIs — the app silently falls back to Segoe UI. Check the name in the font preview.
- **Trailer text in a foundry font licensed for desktop only** — some foundries need a broadcast/video licence; OFL fonts don't.

## FAQ

**Can I use any Google Font in a paid app or game?** Practically yes: Google Fonts are OFL, Apache 2.0 or Ubuntu Font Licence, all of which allow commercial embedding. Ship the licence text and don't sell the font files alone.

**Do I have to credit the font designer?** No on-screen credit is required by OFL; the licence and copyright notice must travel with the font files (a notices file is enough).

**Can I put Segoe UI in my Electron app?** No. It's a Microsoft system font; reference it by name for Windows users and bundle an OFL font (Inter) for everything else.

**Can I use Adobe Fonts in my game?** For marketing images made in Creative Cloud apps, yes. For embedding font files in a distributed app or game, assume no (**unverified** 2026 wording) and pick an OFL font.

**Can I upload a custom font to Roblox?** No. Use built-in `Enum.Font` faces, `Font.fromName`, or Creator Store font families; render unique lettering as images.

**Is GothamBlack still usable in Roblox?** The enum still exists, but Gotham was removed on 2024-05-28 and maps to Montserrat. Use `Font.new("rbxasset://fonts/families/Montserrat.json", Enum.FontWeight.Black)` and check the look.

**Can I modify an OFL font (add a glyph, subset it)?** Yes. If the original declares a Reserved Font Name, rename your modified version. Subsetting for the web is a modification too.

**Which font for passwords and TOTP codes?** A mono with clear `0/O` and `1/l/I`: JetBrains Mono or Cascadia Mono, ligatures off, tabular numbers on.

**Can a server-side bot or web service render text with an OFL font?** Yes. OFL allows use in software; the generated images are yours. Keep the font files and `OFL.txt` in the (private or public) repo.

**What's the minimum readable size in a Roblox HUD?** Roughly `TextSize` 18–20 at a 1080p reference, scaled by your `UIScale` logic, with a `UIStroke` on bright backgrounds — test on a real phone ([[Game Input and Readability]]).

**Variable font or static files?** Variable for web and apps (one file covers all weights); static for engines/tools that don't support variable axes well, or when you need just one weight.

## Unverified / changes fast
- `size-adjust` example values (illustrative only); `@napi-rs/canvas` API names; Godot `ThemeDB.get_project_theme()` availability per 4.x version.
- WinUI type ramp values (from Microsoft's typography guidance as remembered).
- Roboto's current licence label on Google Fonts; Adobe Fonts app-embedding wording; Fontshare bundling rules.
- Roblox font library counts (160+ faces, 81 Creator Store families) and whether custom uploads ever arrive.
- Geist Serif release details.

## Real-world references
- [[Reading List - Books for App and Game Developers]] — typography books worth a read.
- [[Roblox UI References]] — how top simulators pair display and body fonts.
- [[Web and SaaS UI References]] — Inter/Geist-style SaaS typography in practice.
- [[Official Documentation Directory]] — Roblox `Font` datatype and WinUI typography docs.
- SIL Open Font License site and FAQ: https://openfontlicense.org/
- Google Fonts FAQ: https://developers.google.com/fonts/faq
- Roblox Font datatype: https://create.roblox.com/docs/reference/engine/datatypes/Font
- fonttools (`pyftsubset`): https://github.com/fonttools/fonttools

## Sources
- Microsoft Store "no text on super hero art" rule (re-checked 2026-11-28): https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/screenshots-and-images
- Font licence types and app-licence costs, Rajdhani tabular figures: from knowledge, **unverified**
- Google Fonts FAQ (commercial use): https://developers.google.com/fonts/faq
- Google Fonts licensing glossary: https://fonts.google.com/knowledge/glossary/licensing
- OFL FAQ (games and apps bundling): https://tug.ctan.org/fonts/gentium/OFL-FAQ.txt
- Google Fonts specimens: https://fonts.google.com/specimen/Lilita+One , https://fonts.google.com/specimen/Titan%2BOne , https://fonts.google.com/specimen/Baloo+2 , https://fonts.google.com/specimen/Inter , https://fonts.google.com/specimen/Nunito , https://fonts.google.com/specimen/Poppins , https://fonts.google.com/attribution
- Geist (OFL 1.1, Geist Pixel 2026-02-06): https://vercel.com/font , https://github.com/vercel/geist-font , https://vercel.com/blog/introducing-geist-pixel , https://fontsource.org/fonts/geist-pixel/about (checked 2026-11)
- JetBrains Mono: https://www.jetbrains.com/lp/mono/ (from knowledge; OFL)
- Cascadia Code: https://github.com/microsoft/cascadia-code (from knowledge; OFL)
- Game font roundups: https://www.creativebloq.com/design/fonts-typography/the-10-best-gaming-fonts , https://madegooddesigns.com/best-bubble-fonts/
- Fontshare: https://www.indiantypefoundry.com/news/introducing-fontshare , https://licenseorg.com/guide/fonts/fontshare
- Roblox Enum.Font: https://create.roblox.com/docs/reference/engine/enums/Font
- Roblox Font datatype: https://create.roblox.com/docs/reference/engine/datatypes/Font
- Builder font and Gotham/Arial removal: https://devforum.roblox.com/t/introducing-builder-font-deprecating-gotham-and-arial/2868222
- Creator Store fonts: https://devforum.roblox.com/t/fonts-in-creator-marketplace-81-new-fonts/2164977
- Font upload status: https://devforum.roblox.com/t/uploading-font-to-roblox/2649477 , https://devforum.roblox.com/t/custom-fonts-module-cfm/2814574
- Roblox font discussion: https://devforum.roblox.com/t/whats-a-good-font-face-to-use-as-a-general-theme-for-a-game/2538479
- Roblox custom font upload still a feature request (searched 2026-12-01): https://devforum.roblox.com/t/request-for-multilingual-font-support-in-roblox/3262360
- CSS font metric overrides: https://developer.mozilla.org/docs/Web/CSS/@font-face/size-adjust ; Fontaine: https://github.com/unjs/fontaine ; WinUI typography: https://learn.microsoft.com/windows/apps/design/signature-experiences/typography ; TMP fallbacks: https://docs.unity3d.com/Packages/com.unity.textmeshpro@latest (from knowledge, 2026-12)

## Related
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] · [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]
- [[Visual Design Fundamentals]] · [[Design Systems and Tokens]] · [[Modern Windows Look and Fluent Design]]
- [[Design & Prototyping Tools]] · [[Colour & Palette Tools]] · [[Icon Libraries]]
- [[UI Development]] · [[Localisation for Desktop Apps]] · [[Tools & Assets MOC]]
- [[Localisation and Translation Tools]] · [[Localisation Layout - RTL and Text Expansion]] · [[Game Input and Readability]] · [[Web Performance and Core Web Vitals]] · [[Discord Bot Features That Make a Great Bot]]
