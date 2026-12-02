---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, selling, localisation, pricing, steam]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "Selling a Windows utility outside English: which languages to translate first (Steam survey shares, product fit), what to translate in which order, Steam/Microsoft Store/website listing localisation, translated screenshots with a caption script, regional and purchasing-power pricing with a price-table script, currency display rules with Intl.NumberFormat, and what MoR checkouts localise for you."
use-when: ["choosing the first non-English languages for a store page", "setting regional or PPP prices on Steam or your own site", "making translated screenshots and captions", "formatting prices in local currency on a website", "checking what Paddle, Polar or Stripe checkout localises"]
stack: [steam, microsoft-store, paddle, stripe, python, javascript]
level: intermediate
---

# Localising the Store Page and Pricing

> Sales and conversion claims here are practitioner advice unless a source is given. Tax-inclusive display rules are summarised, **not legal advice**.

> [!summary] TL;DR
> - **Translate the store page before the app.** A localised page with English UI is cheap and lifts clicks; then translate the UI for the 2–3 languages that sell.
> - **Language order for a Steam gaming utility:** Simplified Chinese (21.98% of Steam survey responses, 2026-10) → Russian (~9%, 2026-09) → Brazilian Portuguese → Latin American Spanish → German. English was 39.04%. **For a notes, security or productivity app on your own site:** German → French → Spanish → Japanese → Brazilian Portuguese.
> - **Steam regional prices:** start from Valve's suggested prices, then check the cheap regions aren't so cheap that keys get resold. **Own site:** set clean per-currency prices (£5.99, €6.99, $6.99), and use Paddle price overrides or Stripe `currency_options`/Adaptive Pricing.
> - **PPP discounts** on your own site: tie them to the **billing country the MoR verifies**, not IP, cap at 3 tiers, and never go below what you'd accept as the worldwide price.
> - **Display:** tax-inclusive in UK/EU/AU, tax-exclusive in US/CA; format with `Intl.NumberFormat` (12,99 € in German, €12.99 in Irish English, ¥1,200 with no decimals).
> - Never list a language as **supported** on Steam or the Store unless the app UI is translated.

## Use this note when

- Your English launch works and you want the next market.
- You are setting prices per currency or considering PPP.

Read instead:
- Translating the **app itself** (resx, MRT Core, plurals, RTL, pseudo-localisation) → [[Localisation for Desktop Apps]].
- Base price points and experiments → [[Pricing Models for Desktop Utilities]].
- Store listing keywords and ASO → [[App Store Optimisation]] and [[SEO and Metadata]].
- Screenshot tools → [[Mockup, Screenshot and Trailer Tools]].

## Which languages first

Steam Hardware & Software Survey language shares (by survey language, not location):

| Language | Share | Month | Note |
|---|---|---|---|
| English | 39.04% | 2026-10 | Up 4.84 points that month |
| Simplified Chinese | 21.98% | 2026-10 | Down 9.41 points; this figure swings month to month |
| Russian | 9.05% | 2026-09 | October figure not found |
| Others (Spanish, Portuguese-BR, German, French, Japanese, Polish, Turkish, Korean…) | Each a few % | — | Check the survey page (**unverified** current figures) |

Pick by product, not just by share:

| Product | First 5 after English | Why |
|---|---|---|
| **Gaming utility on Steam** (FPS overlay, audio switcher, capture tool) | Simplified Chinese, Russian, Portuguese-BR, Spanish-LatAm, German | Big competitive-shooter audiences; price-sensitive regions where a $5 tool sells on volume |
| **Notes, sync or security app** (own site + Store) | German, French, Spanish, Japanese, Portuguese-BR | Privacy-minded, card-paying markets; German buyers in particular expect German UI for software that handles their data (practitioner view, **unverified**) |
| **Discord bot or browser extension** | Portuguese-BR, Spanish, German, French, Russian (check your server/user analytics) | Large non-English Discord and browser communities; store listings (Chrome Web Store, top.gg) are cheap to translate |
| **Productivity utility** | German, French, Japanese, Spanish, Portuguese-BR | Highest willingness to pay per buyer |
| **Roblox experience** | Use Roblox's automatic translation, then fix top strings in Portuguese, Spanish, Indonesian, Filipino (see [[Roblox Audience and Virality]]) | Platform audience mix differs |

Rule: look at **your own** traffic first (website analytics by language, Steam's "Regions and languages" report, Partner Center acquisitions). Translate for the language that already brings visitors who don't buy.

## What to translate, in order

| Tier | What | Cost (1 language, ~utility size) | When |
|---|---|---|---|
| 0 | Store page: short description, long description, feature bullets, screenshot captions, capsule text if any | Small (≈ 600–1,200 words) | As soon as a market shows interest |
| 1 | Website: home, pricing, download, refund policy, SmartScreen/antivirus help page | ≈ 2,000–3,000 words | With tier 0 for own-site sales |
| 2 | App UI strings | Depends; typical utility 1,500–4,000 words | When tier 0 shows conversion |
| 3 | Docs, FAQ, saved support replies, emails (receipt, licence delivery) | Ongoing | Once a language is ≥ ~10% of sales |
| 4 | Trailer subtitles / voice-over | Subtitles cheap, VO expensive | Rarely worth it for utilities |

Translation quality: machine translation + a native-speaker review is fine for store text. Pay or swap for review on the **short description and the first screenshot caption** — those carry most of the conversion. Keep a glossary of terms you never translate (product name, "Pro", feature names you trademark).

## Channel by channel

### Steam

- Store page text is localised per language in Steamworks (store page admin, per-language fields). The **supported languages table** (Interface / Full Audio / Subtitles) is separate. Only tick Interface for languages the UI really supports; buyers see the supported-language list and a warning if theirs is missing (**unverified** exact warning behaviour).
- Screenshots: Steam lets you upload localised screenshots and capsule art per language (**unverified** for every asset type; check the Steamworks graphical-assets docs).
- Regional pricing: set the USD base; Steam proposes prices in each supported currency; accept or edit. Steam's key rules want key prices elsewhere roughly in line with Steam's, so keep your own-site regional prices close to Steam's.
- Low-price regions sell more copies of cheap utilities, but watch for **key resale** (gifts and keys bought cheaply and resold). Steam restricts region-locked gifting; your own-site keys are not region-locked unless you make them so.

### Microsoft Store

- Partner Center lets you add a **listing per language** (description, screenshots, keywords). For MSIX packages, the listing languages are expected to match the languages declared in the package manifest; for EXE/MSI submissions you choose listing languages freely (**unverified**, from [[Localisation for Desktop Apps]]).
- Store commerce prices are set per market from price tiers; with your own commerce, prices are whatever your checkout shows.

### Your own website

- Use **subfolders** (`/de/`, `/fr/`) with `hreflang` tags and a visible language switcher. Don't auto-redirect by IP; offer a banner "Diese Seite auf Deutsch?" instead.
- Translate the **pricing page** and show the right currency and tax wording.
- Keep the EULA binding in English with translations "for convenience" unless a lawyer says otherwise; translate the **refund policy** fully (consumer-facing).
- Licence-delivery and receipt emails come from your MoR (often localised) and your own system (translate those templates).

### App stores, Roblox, Discord and browser extensions

| Channel | Listing localisation | Price localisation | Watch-outs |
|---|---|---|---|
| Apple App Store | Per-locale name, subtitle, keywords, description, screenshots in App Store Connect | Pick a base storefront price; Apple generates prices for other storefronts and adjusts them for tax and FX changes unless you set manual prices | Keyword field is per locale, so translating keywords is ASO work, not translation ([[App Store Optimisation]]) |
| Google Play | Per-language store listing, screenshots, feature graphic | Default price converted per country; you can set local prices per country | Local prices you set manually do not follow FX moves; review yearly |
| Roblox | Automatic translation of in-experience text; translation tables you can edit; localised game title/description and thumbnails | **Regional pricing / Managed Pricing** for passes and products in supported regions (read live prices with `GetProductInfoAsync`) | Short strings with variables break auto-translation; use translation tables for shop strings |
| Discord bot | Slash command `name_localizations` and `description_localizations`; reply text uses `interaction.locale` (user) and `interaction.guildLocale` (server) | Premium Apps prices are set by Discord per SKU (local currency behaviour **unverified**); website checkout via MoR localises currency | Keep command names short in every language; translate premium prompts and the premium page first |
| Browser extension | `_locales/<lang>/messages.json` for name and description; per-language store listing | Your own web checkout through an MoR | Chrome Web Store shows the listing in the browser language if you provide it |
| Steam / Microsoft Store | See "Channel by channel" above | Steam suggested regional prices; Partner Center price tiers | — |

### Code: localised Discord slash commands (discord.js)

Not run — check before use. TypeScript, discord.js v14. Discord shows the localised name and description to users whose client is set to that locale; the reply language comes from `interaction.locale`.

```ts
// commands/premium.ts
import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("premium")
  .setNameLocalizations({ de: "premium", "pt-BR": "premium", "es-ES": "premium" })
  .setDescription("See what Premium adds to this server")
  .setDescriptionLocalizations({
    de: "Zeigt, was Premium diesem Server bietet",
    "pt-BR": "Veja o que o Premium adiciona a este servidor",
    "es-ES": "Mira lo que Premium añade a este servidor",
  });

const TEXT: Record<string, string> = {
  "en-US": "Premium adds unlimited ticket panels and 90-day logs. Free features stay free.",
  de: "Premium bietet unbegrenzte Ticket-Panels und 90 Tage Logs. Kostenlose Funktionen bleiben kostenlos.",
  "pt-BR": "O Premium adiciona painéis de tickets ilimitados e logs de 90 dias. Os recursos grátis continuam grátis.",
  "es-ES": "Premium añade paneles de tickets ilimitados y registros de 90 días. Las funciones gratis siguen siendo gratis.",
};

export async function execute(i: ChatInputCommandInteraction) {
  const text = TEXT[i.locale] ?? TEXT[i.locale.split("-")[0]] ?? TEXT["en-US"];
  await i.reply({ content: text, ephemeral: true });
}
```

Have a native speaker review the premium text; machine translation is fine for help text but not for price or refund wording.

## Translated screenshots

Recommended layout: app screenshot + 4–7 word caption band. If the app UI isn't translated yet, keep the English UI and translate the caption only.

Caption file (`captions.json`):

```json
{
  "01-hero.png":   { "en": "Sharper colours in every game", "de": "Kräftigere Farben in jedem Spiel", "pt-BR": "Cores mais vivas em todos os jogos", "zh-CN": "每款游戏色彩更鲜艳" },
  "02-profiles.png": { "en": "Auto-switch per game", "de": "Automatisch pro Spiel", "pt-BR": "Troca automática por jogo", "zh-CN": "按游戏自动切换" }
}
```

Caption renderer (Python 3.12 + Pillow 11; not run here — needs fonts that cover each script, e.g. Noto Sans and Noto Sans SC):

```python
# render_captions.py  usage: python render_captions.py shots/ captions.json out/
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

FONTS = {"zh-CN": "fonts/NotoSansSC-Bold.otf", "ja": "fonts/NotoSansJP-Bold.otf"}
DEFAULT_FONT = "fonts/NotoSans-Bold.ttf"
BAND = 140            # caption band height in px
BG = (14, 17, 23)     # band colour, matches the dark store page
FG = (255, 255, 255)

def render(src: Path, text: str, lang: str, dst: Path) -> None:
    shot = Image.open(src).convert("RGB")
    canvas = Image.new("RGB", (shot.width, shot.height + BAND), BG)
    canvas.paste(shot, (0, BAND))
    draw = ImageDraw.Draw(canvas)
    size = 64
    font = ImageFont.truetype(FONTS.get(lang, DEFAULT_FONT), size)
    while draw.textlength(text, font=font) > shot.width * 0.9 and size > 28:
        size -= 2                                   # shrink long German captions
        font = ImageFont.truetype(FONTS.get(lang, DEFAULT_FONT), size)
    w = draw.textlength(text, font=font)
    draw.text(((shot.width - w) / 2, (BAND - size) / 2), text, font=font, fill=FG)
    dst.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(dst, optimize=True)

def main(shots: str, captions: str, out: str) -> None:
    data = json.loads(Path(captions).read_text(encoding="utf-8"))
    for file, langs in data.items():
        for lang, text in langs.items():
            render(Path(shots) / file, text, lang, Path(out) / lang / file)

if __name__ == "__main__":
    main(*sys.argv[1:4])
```

Then check every image: text expansion (German is often 30% longer), line breaks in Chinese/Japanese, and that the size meets each store's screenshot rules.

## Regional and purchasing-power pricing

### Steam

Accept Valve's suggested regional prices at first (they already reflect local norms and purchasing power), then adjust only with evidence (refund rate, resale, conversion).

### Own site through an MoR

| Tool | How (check docs before use) |
|---|---|
| **Paddle Billing** | Prices have a base `unit_price` plus `unit_price_overrides` per list of `country_codes`; Paddle localises currency automatically for countries without an override |
| **Stripe** (direct or Checkout) | Multi-currency prices via `currency_options` on a Price; **Adaptive Pricing** converts to the customer's local currency at Checkout (**unverified** availability on Stripe Managed Payments) |
| **Polar** | Multi-currency and per-country pricing support **unverified**; check current docs |
| **Discount-code PPP** | Country-specific discount codes shown in a banner (ParityDeals-style). The MoR must enforce that the billing country matches, or the code leaks |

### A three-tier PPP table (example for a £9.99 / $9.99 product)

| Tier | Countries (examples) | Multiplier | Example price |
|---|---|---|---|
| A | US, UK, EU-west, Nordics, CA, AU, NZ, JP, KR, CH | 1.0 | $9.99 / £9.99 / €9.99 |
| B | Poland, Czechia, Portugal, Greece, Chile, Mexico, Malaysia, Gulf states | 0.7 | $6.99 |
| C | India, Brazil, Turkey, Indonesia, Philippines, Argentina, Egypt, Vietnam | 0.45 | $4.49 or local equivalent |

Tiering by World Bank PPP conversion factors or Steam's own suggested prices is fairer than guessing; review once a year.

Price-table generator (Python 3.12; not run here; factors are placeholders you fill from your chosen source):

```python
# ppp_prices.py — base USD price → local "clean" prices per country
import math

BASE_USD = 9.99
FX = {"GBP": 0.79, "EUR": 0.92, "BRL": 5.4, "INR": 84.0, "JPY": 150.0, "PLN": 4.0, "TRY": 34.0}  # placeholders
COUNTRIES = {  # country: (currency, ppp_multiplier)
    "GB": ("GBP", 1.0), "DE": ("EUR", 1.0), "PL": ("PLN", 0.7),
    "BR": ("BRL", 0.45), "IN": ("INR", 0.45), "JP": ("JPY", 1.0), "TR": ("TRY", 0.45),
}
ZERO_DECIMAL = {"JPY", "KRW"}

def clean(amount: float, currency: str) -> float:
    if currency in ZERO_DECIMAL:
        return max(100, round(amount / 100) * 100)          # ¥1,500 not ¥1,498
    if amount >= 100:
        return math.floor(amount / 10) * 10 + 9.0            # ₹449, R$ 29 style
    return math.floor(amount) + 0.99                         # 6.99 style

for country, (cur, mult) in COUNTRIES.items():
    local = BASE_USD * mult * FX[cur]
    print(f"{country}: {clean(local, cur):,.2f} {cur}")
```

Tax note: UK/EU prices are **tax-inclusive**, so a £9.99 price nets less than a $9.99 US price before fees. Decide whether tier A means "same sticker" (simpler, common) or "same net" (higher EU stickers).

## Currency display on your website

Rules:
- Show the **local currency** symbol and format, not "≈ €6.84 (converted)".
- UK, EU, Australia, NZ: show "incl. VAT/GST". US and Canada: "plus applicable tax".
- No decimals for JPY and KRW. Brazil uses `R$ 29,90`. Swiss francs: `CHF 9.90`.
- Let the MoR checkout be the source of truth; fetch prices from its price-preview API (Paddle has one) rather than hard-coding a table that drifts.

### Price display law in the UK and EU (summary, not legal advice)

- **Consumers must see the total price up front.** UK drip-pricing rules under the DMCC Act 2024 (in force from 2025-04-06, **not re-checked** in this pass) treat hiding unavoidable charges until checkout as an unfair practice. For software this mostly means: the price on the pricing page must already include VAT for UK buyers.
- **EU consumer law** has the same expectation: prices shown to consumers include VAT. If you show "€6.99", the buyer should pay €6.99 at checkout.
- **Businesses** can be shown ex-VAT prices ("£3 per user per month + VAT") — see [[Selling to Businesses]].
- **Subscriptions:** show the renewal price and period next to the first-period price. The UK DMCC subscription regime, reported for **January 2027**, adds pre-contract information and reminder duties ([[Legal and Ops for Indie Software]]).
- **"Was" prices** in any language: only a price you genuinely charged. A German "statt €9,99" is the same claim as "was £9.99".

JavaScript (browser, no library; not run here):

```javascript
function formatPrice(amount, currency, locale = navigator.language) {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
}
formatPrice(12.99, "EUR", "de-DE"); // "12,99 €"
formatPrice(12.99, "EUR", "en-IE"); // "€12.99"
formatPrice(1200, "JPY", "ja-JP");  // "￥1,200"
formatPrice(29.9, "BRL", "pt-BR");  // "R$ 29,90"
```

## What MoR checkouts localise for you

| MoR | Checkout languages | Local payment methods | Tax display |
|---|---|---|---|
| Paddle | Many languages, auto-detected (**unverified** count) | Cards, PayPal, Apple/Google Pay, some local methods (iDEAL and others; **unverified** list) | Inclusive/exclusive by country |
| Stripe Checkout / Stripe MP | 40+ languages with `locale: "auto"` (**unverified** current count) | Many local methods enabled per country in the dashboard | Stripe Tax decides inclusive/exclusive |
| Polar | **Unverified** | Cards via Stripe; others **unverified** | Tax-inclusive total |

Test each target country with the MoR's test mode and a VPN: check language, currency, tax line and that your PPP override applies only where intended.

## Decision guide

| Situation | Do this |
|---|---|
| Steam traffic from China but few sales | Translate store page to Simplified Chinese; check the regional price |
| Own-site visitors from Germany bounce on pricing | Translate pricing + download pages, show € incl. VAT |
| Many emails asking "is there a cheaper price for Brazil?" | Add tier C override for BR via the MoR, not a public code |
| Small product, little time | Tier 0 for 3 languages + Steam suggested prices. Stop there until data says otherwise |
| Notes, sync or security app | German UI before German marketing; privacy and security wording must be reviewed by a native speaker |
| Selling on Steam and own site | Keep regional prices close across both (Steam key rules) |

## Checklist

- [ ] Analytics by language/country reviewed before picking languages
- [ ] Glossary of untranslated terms
- [ ] Store short description + first caption reviewed by a native speaker
- [ ] Steam supported-languages table matches the real UI
- [ ] Localised screenshots generated and checked for overflow
- [ ] Own-site `/xx/` pages with `hreflang`, no forced IP redirect
- [ ] Per-currency prices set as clean numbers in the MoR
- [ ] PPP overrides tied to billing country; VPN test done
- [ ] Tax-inclusive/exclusive wording per region
- [ ] Receipt and licence emails translated

## Worked example

> **Not tax advice.** Paddle fee confirmed 2026-11-28 (5% + 50¢; its % applies to the checkout total; confirm in your payout report). **Assumptions:** £1 = $1.27 and £1 = €1.17, so 50¢ ≈ £0.39 ≈ €0.46. Tax rates: UK 20%, Germany 19%; the US buyer is in a state with no tax on this download.

**Setup.** Say you sell two example products, a **screenshot tray tool** (Pro £5.99) and a **notes app with cloud sync** (Pro £24.99 a year), on your own site through Paddle, and want clean prices for the UK, Germany, the US and a PPP tier C country.

**Screenshot tool Pro**

| Market | Sticker | Tax inside | Paddle fee | You receive | In GBP |
|---|---|---|---|---|---|
| UK | £5.99 incl. VAT | £1.00 | £0.30 + £0.39 = £0.69 | £4.30 | **£4.30** |
| Germany | €6.99 incl. 19% MwSt | €1.12 | €0.35 + €0.46 = €0.81 | €5.06 | **≈ £4.32** |
| US | $6.99 + tax (none here) | $0 | $0.35 + $0.50 = $0.85 | $6.14 | **≈ £4.83** |
| Tier C (×0.45 ≈ $3.15, rounded up to $3.49), no local tax assumed (**unverified** — many countries tax digital services) | $3.49 | $0 | $0.17 + $0.50 = $0.67 | $2.82 | **≈ £2.22** |
| Steam, US | $6.99 | $0 | 30% = $2.10 | $4.89 | **≈ £3.85** |

**Notes app Pro, yearly**

| Market | Sticker | Tax inside | Paddle fee | You receive | In GBP |
|---|---|---|---|---|---|
| UK | £24.99 | £4.17 | £1.25 + £0.39 = £1.64 | £19.18 | **£19.18** |
| Germany | €27.99 | €4.47 | €1.40 + €0.46 = €1.86 | €21.66 | **≈ £18.51** |
| US | $29.99 + tax | $0 | $1.50 + $0.50 = $2.00 | $27.99 | **≈ £22.04** |

**What this shows.**
1. **"Same sticker" in tier A works.** €6.99 and £5.99 net almost the same (£4.32 vs £4.30) because the euro price is a bit higher and German VAT is a bit lower. €27.99 nets a little less than £24.99; €29.99 would close the gap but looks expensive next to competitors (check yours).
2. **US buyers are worth the most per sale** because the sticker is tax-exclusive. Don't "fix" this by raising US prices; it's normal.
3. **PPP on a cheap app runs into the fixed fee.** At $3.49 the 50¢ is **14%** of the price on its own, and you keep about half of the UK payout. For the screenshot tool, a tier C price below about **$3.99** is rarely worth it on Paddle; for the notes app (higher price) PPP works fine — $13.49 (×0.45) still nets about $12.32 ≈ £9.70.
4. Paddle also wants bespoke pricing **below $10** — any sub-$10 tool needs that conversation whatever the region ([[Payment Providers Compared - Fees Table]]).

**Is a German translation worth it?** Tier 0 for the screenshot tool's store page and pricing page is ≈ 1,000 words. At a professional rate of roughly **£0.08–£0.12 a word** (**unverified** range) that is **£80–£120**, which pays back after about **19–28 extra German sales** at ≈ £4.32. For the notes app, German UI plus a native review of the privacy and encryption wording is the price of entry; the first 5–7 German subscribers (≈ £18.51 each) cover the store text.

**Tax set-aside.** Foreign VAT and US sales tax are the MoR's; your income is the payout in your home currency, taxed where you live. Rough set-aside: UK 26–30% of profit ([[UK Tax and Business Basics for Selling Software]]); US ~15.3% self-employment tax plus income tax; EU depends on your country.

**Second worked example: a Roblox tycoon localising for Brazil and Latin America**

Analytics show 38% of players have Portuguese (Brazil) or Spanish set, but payer conversion there is half the English average.

| Step | Action | Why |
|---|---|---|
| 1 | Review auto-translated shop and tutorial strings in the translation table; fix the top 50 strings by hand with a native speaker | Shop and onboarding text drive purchases; auto-translation gets jargon wrong |
| 2 | Localised thumbnail text and game description in pt-BR and es | Discovery and click-through in those regions |
| 3 | Turn on regional pricing / Managed Pricing for passes and products where Roblox supports it, and read live prices in UI | Robux prices adjusted per region without hard-coding |
| 4 | Replace text baked into images (shop buttons) with `TextLabel`s so they translate | Images don't translate |
| 5 | Measure two weeks: payer conversion and ARPPU by locale | Prove the change worked |

Rough maths (illustrative): 2,000 daily players, 38% in pt/es = 760. If payer conversion there rises from 1% to 1.5% at an average spend of 150 R$, extra Robux per day ≈ 760 × 0.005 × 150 = 570 R$ spent → 70% = 399 earned R$ → about 12,000 earned R$ a month ≈ **$45.60** at the standard DevEx rate. Small per month, but it compounds and costs a few hours of string review.

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Converting prices with today's FX rate and showing €6.84 | Set clean per-currency prices; let MoR/store handle the rest |
| Ticking supported languages for store-page-only translations | Supported language = UI translated |
| Using IP address for PPP | Use the billing country verified by the MoR |
| Showing ex-VAT prices to UK/EU consumers | Tax-inclusive for UK/EU/AU/NZ consumers; tax-exclusive for US/CA |
| Hard-coding Robux prices in Roblox UI | Read live prices; regional pricing can change them |
| Machine-translating refund terms and security claims without review | Native review for legal, price and security wording |
| Translating everything before seeing demand | Store page and pricing page first; UI when data shows conversion |
| Forgetting Discord command localisations | Use `name_localizations`/`description_localizations` and `interaction.locale` |

## What great looks like

A localisation pass is done well when:
- [ ] Target languages come from your own traffic data, with the reason written down.
- [ ] Store page, pricing page and first screenshot caption are translated and native-reviewed.
- [ ] Every currency shows a clean price in local format, with correct tax wording per region.
- [ ] PPP (if any) is tied to billing country, has a floor above the fixed fees, and was VPN-tested.
- [ ] Supported-language flags on every store match the real UI.
- [ ] Platform-specific pieces are done (Discord command localisations, Roblox translation tables, extension `_locales`, App Store keywords).

## Pitfalls

- **Ticking "Interface: German" on Steam for an English app.** Refunds and angry reviews. Store text and supported languages are separate.
- **Auto-converted ugly prices** (€6.84). Set clean overrides.
- **PPP by IP address.** VPN users from tier A pay tier C. Use the MoR's billing-country check.
- **Machine-translated security claims.** A wrong word in "zero-knowledge encryption" copy destroys trust. Get a native review.
- **Translating everything at once.** Support load grows per language; translate where sales are.
- **Forgetting the refund policy and SmartScreen help page.** Those pages answer the questions that stop a purchase.
- **Hard-coded prices in screenshots or trailers.** They go stale with every regional change.
- **Very cheap regions + unlocked keys** on your own site invite resellers. Region-lock those keys or skip the deepest tier.
- **PPP prices that the fixed fee swallows.** On Paddle the 50¢ is 14% of a $3.49 price. Set a floor (about $3.99 for a $6.99 tool) or skip tier C for cheap products.
- **Showing ex-VAT prices to UK/EU consumers.** Drip-pricing rules expect the full price up front; show "incl. VAT".

## FAQ

**Should a £5.99 tool cost €6.99 or €5.99 in Germany?**
€6.99. After German VAT and Paddle's fee it nets ≈ £4.32, almost the same as £5.99 in the UK; €5.99 would net about 15% less (≈ £3.65). See the Worked example.

**Do I need to translate the app before the Steam page?**
No. Translate the store page and screenshot captions first, keep "Interface" unticked for that language, and translate the UI once the page shows it converts.

**Can I use IP address to give Brazilian or Indian buyers a cheaper price?**
Use the billing country the MoR verifies, not IP; VPNs make IP-based PPP leak. Paddle price overrides per country are the cleanest way.

**Do I show VAT-inclusive prices to US buyers?**
No. US and Canadian buyers expect tax added at checkout ("plus applicable tax"). UK, EU, Australian and New Zealand consumers expect tax-inclusive prices. Background on who collects that tax: [[VAT and Sales Tax for Software Sellers]].

**Is PPP worth it for a £5.99 utility?**
Usually only one step (tier B, ×0.7) and only above about $3.99, because fixed fees take a large share of tiny prices. For a £24.99 subscription app PPP works much better.

**Should Steam and my own site have the same regional prices?**
Roughly, yes. Steam's key rules expect your key prices elsewhere to be in line with Steam's, and big gaps push buyers to the cheaper channel or to key resellers.

**Which languages first for a notes or security app?**
German, French, Spanish, Japanese, Brazilian Portuguese — and get the security wording reviewed by a native speaker. A mistranslated "end-to-end encrypted" or "zero-knowledge" claim does more harm than an English page.

**Where do I find out which languages my visitors speak?**
Your website analytics by browser language, Steam's regions and languages report, and Partner Center acquisitions. Translate for the language that visits but doesn't buy ([[Analytics and Metrics for a Paid Desktop App]]).
**Does Roblox handle regional pricing for me?**
Roblox offers regional pricing and Managed Pricing for passes and developer products in supported regions. Read prices at runtime instead of hard-coding them. See [[Selling Games and Roblox Items vs Selling Apps]].

**How do I localise a Discord bot cheaply?**
Translate slash-command descriptions with `description_localizations`, reply using `interaction.locale`, and translate the premium page and premium prompts first. Leave long help docs in English until a language shows demand.

## Unverified / changes fast

- Steam survey language shares move every month; Simplified Chinese swings by 5–10 points.
- Steam per-language screenshot/capsule support details and the missing-language warning.
- Microsoft Store listing-language rules for MSIX vs EXE/MSI.
- Paddle, Stripe and Polar checkout language counts and local payment methods.
- Stripe Adaptive Pricing availability with Managed Payments; Polar multi-currency support.
- Language priority for notes and security apps (German first) is a practitioner view.
- EUR/GBP rate (£1 = €1.17), translation rates and tier C tax treatment in the Worked example are assumptions.
- DMCC drip-pricing commencement (believed 2025-04-06) not re-checked here.
- Discord Premium Apps local-currency behaviour for SKU prices.
- Apple automatic storefront price adjustments and Google Play manual local prices: behaviour summarised from memory, not re-checked 2026-12-01.
- Roblox regional pricing availability by country.

## Real-world references

- [[Screen Blueprints - Common App and Web Screens]] — pricing page and checkout layouts to localise.
- [[Platform Policies and Guidelines Directory]] — Steam pricing/key rules and Microsoft Store listing rules.
- [[Official Documentation Directory]] — Paddle prices API, Stripe Checkout and Partner Center docs.
- [[Blogs, Newsletters and Communities]] — indie threads on regional pricing results.
- https://store.steampowered.com/hwsurvey — Steam survey language shares.
- https://www.paddle.com/pricing — fee used in the Worked example.
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat — currency formatting.

## Sources

- https://store.steampowered.com/hwsurvey — survey language shares (via coverage of the 2026-09 and 2026-10 surveys: windowscentral.com, gamingonlinux.com, ixbt.games; checked 2026-11-28)
- https://www.gamingonlinux.com/2026/10/steam-survey-for-september-2026-shows-a-drop-in-linux-with-simplified-chinese-rising/ — September 2026 figures (2026-11)
- https://developer.paddle.com/api-reference/prices — `unit_price_overrides` (from memory of Paddle Billing docs, not re-fetched)
- https://docs.stripe.com/payments/checkout/adaptive-pricing — Adaptive Pricing (from memory, not re-fetched)
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat — currency formatting
- https://www.paddle.com/pricing — 5% + 50¢ on the checkout total, bespoke pricing under $10 (checked 2026-11-28)
- https://discord.com/developers/docs/interactions/application-commands#localization — command name/description localisation (not fetched this pass).
- https://create.roblox.com/docs/production/localization — translation tables and automatic translation (not fetched this pass).

## Related

- [[Selling Apps MOC]]
- [[Localisation for Desktop Apps]]
- [[Pricing Models for Desktop Utilities]]
- [[App Store Optimisation]]
- [[Marketing a PC Utility]]
- [[Landing Pages That Sell an App]]
- [[Where to Sell Desktop Software]]
- [[VAT and Sales Tax for Software Sellers]]
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]
- [[Selling Games and Roblox Items vs Selling Apps]]
- [[Sleek Landing Page and Marketing Site References]]
