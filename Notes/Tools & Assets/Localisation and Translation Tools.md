---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [tools, localisation, translation, i18n]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "Translation management platforms (Crowdin, Weblate, Lokalise, Tolgee, POEditor), machine translation APIs (DeepL, Google, Azure, LLMs), the MT-plus-human-review workflow, file formats (.resx/.resw, .po, JSON, XLIFF, Godot/Unity/Roblox tables) and the free plans for open source, with 2026 prices."
use-when: ["choosing a translation platform for a desktop app, website or game", "setting up machine translation with human review", "picking a string file format for WPF, WinUI, Electron, Godot, Unity or Roblox", "getting free localisation hosting for an open-source project", "budgeting DeepL or Google Translate API costs", "localising a store listing or Roblox experience"]
stack: [wpf, winui, electron, web, roblox, godot, unity, dotnet]
level: intermediate
---

# Localisation and Translation Tools

The tools for getting strings out of your code, translated (by machine, by people, or both) and back in. How to *structure* a localisable WPF/WinUI/Electron app (resx, MRT Core, plurals, RTL, pseudo-loc) is in [[Localisation for Desktop Apps]]; this note is about the platforms, APIs, formats and costs around it.

> [!summary] TL;DR
> - **Solo dev, under ~1,000 strings, closed source:** **POEditor Free** (1,000 strings, 5 contributors) or **Tolgee Free** (30,000 hosted words, 3 seats). Or just a CSV + a script + **DeepL API Free** (500,000 characters/month).
> - **Open source:** **Weblate Libre** (free hosted, same limits as the 160k plan, public projects only), **Crowdin for Open Source** (free on request), **POEditor** (free for OSI-licensed projects), **Tolgee** (free on request). Weblate is also **GPLv3 self-hostable for free**.
> - **Paid and growing:** Crowdin (Pro ~$59–$75/month, prices changed 2026-11, **unverified**), Tolgee Translate €58/month, Weblate 10k strings €47/month, **Lokalise from $149/month** (too expensive for one person).
> - **Machine translation:** **DeepL** for European languages (API Free 500k chars/month; Pro $5.49/month + $25 per 1M chars, **unverified** official). Google/Azure/LLMs for wider language coverage. **Always** run MT → glossary check → native review for anything shown on a store page or in onboarding.
> - **Formats:** `.resx` (WPF), `.resw` (WinUI), **JSON** (i18next/ICU for web/Electron), **.po** (Godot, gettext), **CSV** (Godot, Roblox LocalizationTable), **XLIFF** (exchange with translators, Unity). Every platform here imports `.resx`, JSON, `.po` and XLIFF.
> - **Roblox** has its own pipeline: **automatic text capture + automatic translation** in Creator Hub Localization, and `LocalizationTable` CSV for manual strings. You rarely need an external platform for a Roblox game.

## Use this note when
- You're adding a second language and need somewhere to manage strings and translators.
- You want machine translation but don't want embarrassing store pages.
- You need to know which file format to use per stack, or whether a platform supports it.
- Wrong note? How to wire resx, MRT Core, plurals and RTL into an app: [[Localisation for Desktop Apps]]. Store listing text and keywords: [[App Store Optimisation]]. LLM prompting for translation: [[Prompt Engineering for App Features]]. Fonts for CJK/Arabic: [[Fonts & Typography]].

## Translation management platforms (TMS)

| Platform | Price (2026-11) | Free tier | Free for open source? | Self-host? | Machine translation / AI | Notable formats | Best for |
|---|---|---|---|---|---|---|---|
| **Crowdin** | Pro ~$59/month (common 2026 listings); a tracker reports **Pro $75, Team removed, Free cut to 40k words** in mid-2026-11 (**unverified**); Enterprise separate | Yes (40k–60k hosted words, limited private projects, **unverified**) | **Yes**, non-profit OSS on request; Academic licence (unlimited) | No | MT and AI via prepaid "Managed Balance" (DeepL, Google, AI proofreading) | 100+ formats incl. resx, resw, po, JSON, XLIFF, Android XML, xcstrings, ARB, CSV | Games and apps with community translators; GitHub sync |
| **Weblate** | Hosted: **10k strings €47/month**, 40k €70, 160k €114, 640k €193 (VAT extra; 21% for EU consumers) | 14-day trial | **Yes: Libre plan** (public projects, 160k-plan limits) | **Yes, GPLv3+, free** | MT via DeepL, Google, Azure, LibreTranslate, OpenAI and more (configure your own keys) | resx, resw, po, JSON (i18next, go-i18n, ARB), XLIFF, Android, Apple strings, CSV | Open-source projects; self-hosters; EU data residency |
| **Lokalise** | **Explorer $149**, Growth $379, Advanced $1,049 per month (billing period not stated) | **No** (14-day trial) | Not listed | No | Standard and Pro AI translated words per plan | All major formats; OTA SDKs for mobile | Funded teams; not worth it solo |
| **Tolgee** | **Free €0** (30,000 words, 3 seats); Translate €58, Optimise €133, Manage €373 per month (annual billing) | Yes | **Yes**, on request by email | **Yes** (open-source core; EE features need a licence) | AI translator with context, DeepL/Google/AWS; MT credits ≈ 1 per character; can use your own keys self-hosted | JSON, po, XLIFF, resx, Android, Apple, Flutter ARB, CSV | Web apps: **in-context editing** (Alt-click a string in the running app to translate it) |
| **POEditor** | Start $20, Plus $60, Premium $160, Enterprise $260 per month (3k/10k/30k/100k strings; −15% yearly) | **Yes: 1,000 strings**, unlimited projects, 5 contributors | **Yes**, any OSI-approved licence | No | MT (Google, DeepL, Microsoft) on paid plans (**unverified** detail) | XLIFF, JSON, ARB, RESX, po, Android, Apple, CSV | Small closed-source desktop apps; simplest UI |

**Billing units differ.** Crowdin and Tolgee count **hosted words** (words × number of target languages, Crowdin; base + each translation, Tolgee). Weblate counts **hosted strings** = source strings × (languages + 1). POEditor counts **strings** (terms × languages, **unverified**). A 400-string utility in 8 languages is ~3,600 hosted strings on Weblate — under the 10k plan.

### Lighter options (no platform)
| Option | When it's enough |
|---|---|
| **Google Sheets / CSV + script** | < 500 strings, 1–3 languages, you and a friend translating. Script exports `.resx`/JSON/CSV |
| **ResX Resource Manager** (VS extension / standalone, free, MIT **unverified**) | WPF/WinForms: grid view of all `.resx` languages side by side, flags missing keys |
| **i18n Ally** (VS Code extension, free) | Web/Electron: inline previews of translations, missing-key report, MT hooks |
| **Poedit** (free; Pro paid) | Editing `.po` files by hand with MT suggestions |
| **Git + PR from translators** | OSS projects where translators are developers |

## Machine translation APIs

| Service | Free allowance | Paid price | Data use | Strengths | Notes |
|---|---|---|---|---|---|
| **DeepL API** | **API Free: 500,000 characters/month** (excludes Write and speech) | **Pro: $5.49/month + $25 per 1M characters** (third-party listings, **unverified** on DeepL's page); newer "Growth" packaging reported (**unverified**) | Pro: texts not used for training, deleted after processing. Free: may be used to improve the service (**unverified** current wording) | Best quality for European languages; **glossaries**; formality control (`formality=less/more`); XML/HTML tag handling | Free endpoint `https://api-free.deepl.com`, Pro `https://api.deepl.com` |
| **Google Cloud Translation** | 500,000 characters/month free (**unverified**) | ~$20 per 1M chars (Basic/Advanced), LLM translation priced separately (**unverified**) | Not used for training under Cloud terms (**unverified**) | 130+ languages; glossaries on Advanced | Needs a billing account |
| **Azure AI Translator** | F0: 2M characters/month (**unverified**) | ~$10 per 1M chars S1 (**unverified**) | Not logged for training under Azure terms (**unverified**) | Custom Translator; document translation; good for .NET (Azure SDK) | Same Azure account as Speech ([[Voice-Over and TTS Licensing]]) |
| **LLMs** (Claude, GPT, Gemini) | None (pay per token) | Per token; cheap for UI strings | Per provider's API terms (business APIs usually don't train on inputs) | Follows instructions: keep placeholders, use glossary, respect length limits, explain context | Best for **context-heavy** strings (game dialogue, marketing). See [[Prompt Engineering for App Features]] and [[Choosing Models and Providers]] |
| **LibreTranslate / Argos** | Free self-host | — | Local | Offline, no data leaves your machine | Lower quality; fine for drafts |

Cost reality: a 400-string utility averages ~40 characters per string = 16,000 characters per language. **Ten languages = 160,000 characters — inside DeepL API Free.**

## The MT + human review workflow

1. **Freeze the source.** English strings with a **comment for every key** (where it appears, max length, what `{0}` is). Comments become translator context in every TMS.
2. **Build a glossary** (20–50 terms): your app name, feature names, "focus session", "game pass", "rebirth". Mark **do-not-translate** terms (brand names, `Ctrl`, `HDR`). Upload to the TMS *and* to DeepL glossaries.
3. **Pseudo-localise first** (`[Ŝéţţîñĝš !!!]`) to find hard-coded strings and clipped layouts before paying for anything. Recipe in [[Localisation for Desktop Apps]].
4. **Machine-translate** everything in the TMS (or by script). Mark results as **"needs review"**, never "approved".
5. **Automated QA checks**: placeholders match (`{0}`, `%s`, `{count}`), HTML/XAML tags intact, length under limit, glossary terms used, no trailing spaces. Crowdin, Weblate, Lokalise and Tolgee all have built-in QA checks; turn them on.
6. **Human review** by a native speaker, prioritised: **store listing, onboarding, paywall, errors** first; settings tooltips last. Sources of reviewers: users who offered (credit them in About), paid freelancers (ProZ, Gengo, Fiverr — vet carefully), or the TMS's paid vendor marketplace.
7. **Context screenshots.** Upload screenshots per screen; Crowdin/Lokalise/Tolgee link keys to screenshot regions. Tolgee's in-context editor lets reviewers fix strings in the running web app.
8. **Ship gate:** a language goes live at ≥ 95% reviewed; the rest fall back to English.
9. **Continuous sync:** GitHub/GitLab integration opens a PR with new translations; CI runs the key/placeholder test.

**Where MT is fine without review:** internal logs, debug strings, crowd-visible-but-low-stakes Roblox item descriptions (Roblox auto-translation already does this). **Where it is not:** legal text (EULA, refund policy, privacy notice), price and subscription wording, anything a store reviewer reads.

## File formats per stack

| Stack | Native format | Notes | Exchange format |
|---|---|---|---|
| **WPF / WinForms (.NET)** | `.resx` (`Strings.resx`, `Strings.de.resx`) | Compiled into satellite assemblies; comments survive in the XML `<comment>` element | XLIFF or direct resx import |
| **WinUI 3 / UWP** | `.resw` in `Strings/en-US/Resources.resw` | Same XML schema as resx; MRT Core `x:Uid` binding | Direct import |
| **Electron / web** | **JSON** (i18next nested or flat), ICU MessageFormat strings | Prefer ICU (`{count, plural, one {# file} other {# files}}`) over hand-made plural keys | JSON |
| **Godot 4** | **CSV** (`keys,en,de,fr`) or **gettext `.po`/`.pot`** | `.po` is better with a TMS (plural forms, context); `TranslationServer`, `tr()` and `tr_n()`; POT generation from scenes and scripts in Project Settings → Localization | po |
| **Unity 6** | **Localization package** String Tables (asset files) | Export/import **CSV** and **XLIFF**; Google Sheets extension; Smart Strings for plurals | XLIFF |
| **Roblox** | **LocalizationTable** (CSV: `Key, Source, Context, Example, en, es, pt...`) | Creator Hub → Localization: **automatic text capture (ATC)** collects strings from players' UI; **automatic translation** fills supported languages; upload/download CSV for manual work; `LocalizationService` and `Translator:FormatByKey()` in code | CSV |
| **Android / iOS** | `strings.xml` / `.xcstrings` (String Catalog) | Platform plurals built in | XLIFF (Xcode exports `.xcloc`) |
| **Flutter** | ARB (JSON-based) | ICU syntax | ARB |

### Roblox specifics
- Turn on **Automatic text capture** and **Automatic translation** for the experience in Creator Hub. Roblox translates captured strings into its supported languages at no cost (supported list changes, **unverified** count).
- Strings built in code (`"You have " .. coins .. " coins"`) translate badly. Use `LocalizationTable` keys with parameters: `translator:FormatByKey("Coins", {count = coins})`.
- Translate the **experience name, description, game pass and developer product names** in Creator Hub; these are what players see in search ([[Roblox Audience and Virality]]).
- Turn off ATC on UI that shows player names or chat (`AutoLocalize = false` on those `TextLabel`s).

### Localised store assets (screenshots, captions, art)

Strings are only half of a store listing. Per language you may need:

| Asset | Microsoft Store | Steam | Roblox |
|---|---|---|---|
| Screenshots | Uploaded **per language listing** (even if identical); captions ≤ 200 chars per language | Per-language screenshots supported (**unverified** UI detail) | Thumbnails are shared; text in them isn't translated |
| Text on images | Avoid; Microsoft advises no marketing text on screenshots, so localise captions instead | Capsules with the game name can be localised | Put text in the description, not thumbnails |
| Trailer | Reuse across languages via "Choose from existing trailers"; captions as WebVTT per language | Per-language trailers optional | Video on the experience page |
| Fonts in localised art | Check glyph coverage (Noto fallback) | Same | — |

Strategy that saves the most time: keep screenshots **text-free** except for the real UI, capture the UI in each language with the app's language switch, and translate only captions and descriptions.

### Script: translate a `.resx` with DeepL keeping placeholders

Not run — check before use.

```powershell
# Translates Strings.resx -> Strings.de.resx using DeepL API Free. Key from an environment variable, never from the repo.
$key = $env:DEEPL_API_KEY
[xml]$src = Get-Content "Strings.resx" -Encoding UTF8
$out = $src.Clone()
foreach ($node in $out.root.data) {
    $text = $node.value
    # Protect {0}, {count} etc. by wrapping them in XML tags DeepL leaves alone
    $protected = [regex]::Replace($text, '\{[^}]+\}', { param($m) "<x>$($m.Value)</x>" })
    $body = @{ text = @($protected); target_lang = "DE"; source_lang = "EN"; tag_handling = "xml"; ignore_tags = @("x") } | ConvertTo-Json
    $res = Invoke-RestMethod -Method Post -Uri "https://api-free.deepl.com/v2/translate" `
        -Headers @{ Authorization = "DeepL-Auth-Key $key" } -ContentType "application/json; charset=utf-8" -Body $body
    $node.value = ($res.translations[0].text -replace '</?x>', '')
}
$out.Save((Join-Path (Get-Location) "Strings.de.resx"))
```

Results are **drafts**: import into the TMS as "needs review", or open in ResX Resource Manager for a native speaker.

## Free plans for open source — summary

| Platform | Condition | How to apply |
|---|---|---|
| **Weblate Libre** | Public, libre-licensed project | Request on hosted.weblate.org hosting page |
| **Crowdin for Open Source** | Non-profit open-source project | Open Source License request form |
| **POEditor** | OSI-approved licence | "Open Source Project Request" in project settings |
| **Tolgee** | Open-source project | Email request; no published criteria |
| **Lokalise** | No offer listed (2026-11) | — |

## Decision guide

| Situation | Pick |
|---|---|
| Closed-source Windows utility, 2–5 languages, solo | CSV/Sheet + DeepL API Free + script → `.resx`; graduate to **POEditor Free/Start** when friends start translating |
| Open-source app or tool | **Weblate Libre** (or self-host) |
| Web app / SaaS on React or Electron | **Tolgee** (in-context editing, free tier) |
| Indie game with community translators | **Crowdin** (strong game community, OSS plan) or Weblate |
| Roblox game | Built-in Roblox Localization; a TMS only if you have hand-written lore/dialogue |
| Funded team, many products | Lokalise or Crowdin Enterprise |
| Privacy-sensitive strings (security app internals) | Self-hosted Weblate/Tolgee + DeepL Pro or local LibreTranslate |

## Worked example — German and Brazilian Portuguese for an audio-switcher tray tool and its store listing

Scope: 380 UI strings, Microsoft Store listing (description, 5 screenshot captions), website hero. Budget: nothing for MT, a small fee for review.

1. **Prepare.** Comment every key in `Strings.resx` ("Tray menu item, max 24 chars", "{0} = device name"). Glossary: *Output device* → "Ausgabegerät"/"Dispositivo de saída", *Profile* → "Profil"/"Perfil", app name → do-not-translate.
2. **Pseudo-localise** and fix three clipped buttons and two hard-coded strings first.
3. **MT.** Run the DeepL script for `DE` and `PT-BR` (target code for Brazilian Portuguese is `PT-BR`). 380 strings × ~35 chars ≈ 13,300 chars per language — about 5% of the DeepL API Free monthly allowance.
4. **Upload to POEditor Free** (1,000 strings limit counts terms × languages — 380 × 2 = 760, inside the free plan, **unverified** counting rule). Mark all as fuzzy/needs review.
5. **Review.** Two native reviewers from the Discord (credited in About, with consent). Store text and paywall/licence strings first.
6. **Fonts.** Segoe UI Variable and Inter both cover Latin Extended, so ä, ö, ü, ß, ã, ç render; no fallback needed. (CJK would need a Noto fallback — see [[Fonts & Typography]].)
7. **Store listing.** In Partner Center add `de-DE` and `pt-BR` listings. Capture screenshots with the app switched to each language at 1920×1080, upload per listing, translate captions (≤ 200 chars). Super hero art has no text, so it's reused as is.
8. **Legal text.** EULA and refund policy stay in English, linked from both listings, with a translated one-line summary marked "summary only".
9. **Ship gate.** Both languages at 100% reviewed → release. Track refund/support emails per language for a month ([[Localising the Store Page and Pricing]]).

## What great looks like (acceptance checklist)

- [ ] **Zero hard-coded user-facing strings** (lint rule or pseudo-locale run proves it).
- [ ] **Every key has context** (comment, screenshot or both) and a max length where space is tight.
- [ ] **ICU/CLDR plurals and gender-neutral phrasing** — no `count + " item(s)"`.
- [ ] **Locale-aware formatting** for dates, numbers, currency and lists (`Intl.*`, `CultureInfo`, Godot/Unity/Roblox equivalents), never hand-built.
- [ ] **CI check** fails on missing keys, placeholder mismatches and untranslated keys above the threshold.
- [ ] **Fallback chain** defined (`pt-BR → pt → en`), and the app never shows raw keys.
- [ ] **RTL and expansion tested** for every shipped language family ([[Localisation Layout - RTL and Text Expansion]]).
- [ ] **Store listing, onboarding, paywall and errors reviewed by a native speaker**; MT-only text marked internally.
- [ ] **Language picker** shows each language in its own name ("Deutsch", "Português (Brasil)"), not flags.
- [ ] **No private user data** sent to free MT tiers.

## Web/Electron: i18next with ICU plurals (not run — check before use)

```ts
// npm i i18next react-i18next i18next-icu
import i18n from "i18next";
import ICU from "i18next-icu";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import de from "./locales/de.json";

await i18n.use(ICU).use(initReactI18next).init({
  resources: { en: { translation: en }, de: { translation: de } },
  lng: navigator.language,
  fallbackLng: { "pt-BR": ["pt", "en"], default: ["en"] },
  interpolation: { escapeValue: false },     // React already escapes
  returnNull: false,
});

// en.json: { "files.deleted": "{count, plural, one {# file deleted} other {# files deleted}}" }
// usage:   t("files.deleted", { count: 3 })
```

```ts
// Formatting: never build dates or money by hand
const price = new Intl.NumberFormat(i18n.language, { style: "currency", currency: "EUR" }).format(4.99);
const when  = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" }).format(new Date());
const list  = new Intl.ListFormat(i18n.language, { type: "conjunction" }).format(["Alice", "Bob", "Chen"]);
```

## CI check: missing keys and placeholder mismatches (Node, not run — check before use)

```js
// tools/check-locales.mjs — node tools/check-locales.mjs locales/en.json locales/*.json
import { readFile } from "node:fs/promises";

const flatten = (o, p = "") => Object.entries(o).flatMap(([k, v]) =>
  typeof v === "object" ? flatten(v, `${p}${k}.`) : [[`${p}${k}`, String(v)]]);
const placeholders = (s) => [...s.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort().join(",");

const [base, ...others] = process.argv.slice(2);
const src = new Map(flatten(JSON.parse(await readFile(base, "utf8"))));
let failed = false;

for (const file of others.filter((f) => f !== base)) {
  const tr = new Map(flatten(JSON.parse(await readFile(file, "utf8"))));
  let missing = 0;
  for (const [key, text] of src) {
    const t = tr.get(key);
    if (t === undefined) { missing++; continue; }
    if (placeholders(t) !== placeholders(text)) { console.error(`${file}: placeholder mismatch in ${key}`); failed = true; }
  }
  const pct = 100 - (missing / src.size) * 100;
  console.log(`${file}: ${pct.toFixed(1)}% translated`);
  if (pct < 95) { console.error(`${file}: below 95% gate`); failed = true; }
}
process.exit(failed ? 1 : 0);
```

The ICU placeholder regex is simplistic (it also catches `{count, plural,…}` names correctly but not nested selectors fully) — good enough as a gate; TMS QA checks catch the rest.

## LLM translation with guardrails (TypeScript, not run — check before use)

```ts
// Batch-translate UI strings with an LLM, then verify placeholders before accepting.
type Item = { key: string; source: string; context: string; maxLen?: number };

const prompt = (items: Item[], lang: string, glossary: Record<string, string>) => `
Translate these UI strings from English to ${lang}.
Rules: keep every {placeholder} and ICU block exactly; keep HTML/XAML tags; respect maxLen; use the glossary; 
informal "you" for consumer apps; return ONLY JSON: {"key": "translation", ...}.
Glossary: ${JSON.stringify(glossary)}
Strings: ${JSON.stringify(items)}`;

export function verify(items: Item[], out: Record<string, string>) {
  const ph = (s: string) => (s.match(/\{\w+/g) ?? []).sort().join();
  return items.map((i) => {
    const t = out[i.key];
    const problems = [
      !t && "missing",
      t && ph(t) !== ph(i.source) && "placeholders",
      t && i.maxLen && t.length > i.maxLen && "too long",
    ].filter(Boolean);
    return { key: i.key, text: t, status: problems.length ? `needs fix: ${problems.join(", ")}` : "needs review" };
  });
}
```

Send batches of ~50 strings with context; import results into the TMS as "needs review", never "approved". Use a business API tier whose terms exclude training on inputs ([[Choosing Models and Providers]], [[Prompt Engineering for App Features]]).

## Engine snippets

```gdscript
# Godot 4: plurals and formatting with gettext .po files (not run — check before use)
$CoinsLabel.text = tr_n("You have %d coin", "You have %d coins", coins) % coins
TranslationServer.set_locale(OS.get_locale_language())
```

```lua
-- Roblox: format a keyed string with parameters on the client (not run — check before use)
local LocalizationService = game:GetService("LocalizationService")
local Players = game:GetService("Players")
local ok, translator = pcall(function()
	return LocalizationService:GetTranslatorForPlayerAsync(Players.LocalPlayer)
end)
if ok then
	label.Text = translator:FormatByKey("CoinsOwned", { count = coins })
end
```

```csharp
// Unity Localization package: Smart String with a plural (not run — check before use)
// String table entry (Smart enabled): "{count:plural:1 coin|{} coins}"
var s = new UnityEngine.Localization.LocalizedString("UI", "CoinsOwned") { Arguments = new object[] { new { count = coins } } };
coinsLabel.text = s.GetLocalizedString();
```

More on Roblox: [[Localisation of Roblox Games]]. Mobile: [[Mobile Accessibility and Localisation for Expo and Flutter]].

## Second worked example — localising a Discord bot's slash commands and replies

1. **Discord provides the locale.** Interactions carry `interaction.locale` (the user's client language) and `interaction.guildLocale`; slash command names and descriptions support `name_localizations` / `description_localizations` per Discord locale code (e.g. `de`, `pt-BR`, `es-ES`).
2. **Strings:** i18next JSON per language with ICU plurals; command metadata generated from the same files so names and help text never drift.
3. **Registering localised commands (discord.js v14, not run — check before use):**

```ts
import { SlashCommandBuilder } from "discord.js";
export const warn = new SlashCommandBuilder()
  .setName("warn")
  .setNameLocalizations({ de: "verwarnen", "pt-BR": "advertir" })
  .setDescription("Warn a member")
  .setDescriptionLocalizations({ de: "Ein Mitglied verwarnen", "pt-BR": "Advertir um membro" })
  .addUserOption((o) => o.setName("member").setDescription("Member to warn").setRequired(true));
```

4. **Replies:** ephemeral replies use `interaction.locale`; public messages in a server use the server's configured language (stored per guild), because the channel has many readers.
5. **Formatting:** timestamps via Discord's `<t:unix:R>` markup (the client localises it), numbers via `Intl.NumberFormat(locale)`.
6. **Review:** moderators from two communities review German and Portuguese; credited in `/about` with consent.
7. **CI:** the locale check script gates PRs; new commands without localisations fall back to English (Discord shows the default name).
8. Related: [[Discord Bot UX - Commands, Components V2, Modals and Embeds]], [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

## Common AI mistakes with localisation

| Mistake | Fix |
|---|---|
| String concatenation (`"Hello " + name + "!"`) | Whole-sentence keys with placeholders |
| English plural logic (`count === 1 ? … : …`) for all languages | ICU / CLDR plurals (Polish, Arabic, Russian have more forms) |
| Flags for language selection | Language names in their own language |
| Translating brand and command names blindly | Glossary + do-not-translate list |
| Hand-formatting dates (`MM/DD/YYYY`) | `Intl`/`CultureInfo` |
| Marking MT output "approved" | "Needs review" until a native speaker checks |
| Sending private user content to free MT | Pro tier or local |
| Assuming Roblox auto-translation covers game pass names | Translate those in Creator Hub |

## Pitfalls
- **Translating concatenated strings.** `"Delete " + n + " files?"` can't be translated correctly. Use whole sentences with placeholders and ICU plurals.
- **MT on the store listing without review.** Reviews in that language will mention it. Have a native speaker check store text first.
- **Losing context.** A key named `btn_ok2` with no comment gets translated wrongly. Every key needs a comment or screenshot.
- **Placeholder mangling.** MT turns `{0}` into `{0 }` or translates `{name}`. Enable QA checks and run the CI placeholder test from [[Localisation for Desktop Apps]].
- **Hosted-word surprises.** Ten languages × 30,000 words = 300,000 hosted words on Crowdin. Check the unit before you upload.
- **Free DeepL tier for user data.** Don't send users' private text (private notes, journal entries, chat) to any free MT tier. Use Pro or local.
- **API keys in the repo.** DeepL/Google keys go in user secrets or CI secrets (`DEEPL_API_KEY`), never in `appsettings.json` that ships.
- **Text expansion.** German and Finnish run 30–40% longer; Roblox UI with fixed-size buttons clips. Use `TextScaled` carefully or `AutomaticSize`.
- **Fonts without glyphs.** Your nice display font may lack Cyrillic, Greek or CJK. Check before adding a language ([[Fonts & Typography]]).
- **Forgetting legal text.** Your EULA and refund policy in English only is fine; a bad machine translation of them is a liability. Link the English version.

## Checklist
- [ ] Every key has a comment (location, max length, placeholder meaning).
- [ ] Glossary and do-not-translate list uploaded to the TMS and MT glossary.
- [ ] Pseudo-locale run passes (no hard-coded strings, no clipping).
- [ ] QA checks enabled (placeholders, tags, length, glossary).
- [ ] Store listing, onboarding, paywall and errors reviewed by a native speaker.
- [ ] Translators credited in About (if they agreed).
- [ ] API keys stored as secrets; free MT tiers never see user data.
- [ ] Roblox: ATC on, auto-translation on, experience name/description/passes translated.

## FAQ

**Is DeepL API Free allowed for a commercial app?** It's offered for use with your own projects up to 500,000 characters/month; the open question is data use, not commerce. Use it for UI strings, never for users' private text — use Pro or local MT for that (**unverified** current Free data-use wording).

**Who owns machine translations of my strings?** You do in practice; MT providers don't claim the output of your texts. Human translators you pay should assign rights in writing like any commission (see [[Learning Hubs & Communities]]).

**Do volunteer translators need a contract?** For an open-source project, the project's contributor licence or the TMS's terms usually cover it. For a paid closed-source app, get a short written permission to use and modify their translations.

**Can I skip a TMS?** Yes for a solo app under ~500 strings and 1–3 languages: CSV or resx + DeepL + a reviewer is enough.

**Should Roblox games use Crowdin or Weblate?** Rarely. Roblox's automatic capture and translation handle UI; use a TMS only for large amounts of hand-written dialogue or lore.

**Which languages first?** For a Windows gaming utility, German, Brazilian Portuguese, Spanish, French and Russian are common picks; check your own store analytics before paying for reviews. See [[Localising the Store Page and Pricing]].

**Do I need localised screenshots?** For the Microsoft Store you must upload screenshots per language listing anyway; capturing the UI in that language is a small extra step with a big trust gain.

**Can an LLM replace human review?** For low-stakes UI strings in widely spoken languages, LLM output with glossary and placeholder checks is often good, but store listings, paywalls, legal text and marketing still need a native reviewer.

**How do Discord bots know the user's language?** Each interaction carries the user's client locale (`interaction.locale`) and the server's preferred locale; command names/descriptions can be localised per locale when registering.

## Unverified / changes fast
- i18next-icu/`fallbackLng` object syntax, Unity Smart String plural syntax, Roblox `GetTranslatorForPlayerAsync` usage — check current docs.
- Discord locale codes list and localisation limits.
- **Crowdin** prices and plan line-up (a third-party tracker reported Pro $50→$75 and Team removed in mid-2026-11; the official page is JavaScript-rendered and didn't show the table).
- **DeepL API Pro** price ($5.49 + $25/1M) and Free-tier data-use wording: third-party listings; DeepL's API pricing page and support article returned partial content or 403 on 2026-11-28.
- **Google Cloud Translation** and **Azure Translator** free allowances and prices: from memory.
- **Lokalise** billing period (monthly vs annual) for the listed prices.
- POEditor MT on paid plans and its exact counting unit.
- Roblox automatic translation language list and any limits.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — open-source WPF/WinUI apps with resx/resw localisation set up.
- [[Standards, RFCs and Specs Every App Developer Meets]] — BCP 47 language tags, Unicode CLDR plural rules, XLIFF.
- [[Official Documentation Directory]] — Microsoft Learn localisation, Roblox Localization docs.
- [[Localising the Store Page and Pricing]] — the selling side of the same work.
- DeepL API docs: https://developers.deepl.com/docs/getting-started/intro
- Weblate hosting plans: https://weblate.org/en/hosting/
- Microsoft Store screenshots per language: https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/screenshots-and-images
- Roblox localization docs: https://create.roblox.com/docs/production/localization

## Sources
- Microsoft Store per-language screenshot upload and caption limit (re-checked 2026-11-28): https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/screenshots-and-images
- Weblate hosting: https://weblate.org/en/hosting/ — plans, prices, hosted-string formula, Libre plan, GPLv3 self-hosting (checked 2026-11-28)
- Tolgee pricing: https://tolgee.io/pricing — plans, word limits, MT credits, OSS offer (2026-11-28)
- POEditor pricing: https://poeditor.com/pricing/ — plans, free 1,000 strings, OSI open-source plan, formats (2026-11-28)
- Lokalise pricing: https://lokalise.com/pricing — plan names and prices, no free plan (2026-11-28)
- Crowdin pricing: https://crowdin.com/pricing — open-source and academic licences, Managed Balance MT (2026-11-28, table not rendered)
- Crowdin price change tracker: https://pricingsaas.com/companies/crowdin/diffs/2026W47 (2026-11-28, **unverified**)
- DeepL developer docs: https://developers.deepl.com/docs/getting-started/intro — Free vs Pro endpoints (2026-11-28)
- DeepL consumer plans: https://www.deepl.com/en/pro-api — Pro data never used for training (2026-11-28)
- DeepL API Free support article: https://support.deepl.com/hc/en-us/articles/360021200939-DeepL-API-Free — 500,000 characters/month (via search result, 2026-11-28)
- DeepL API price (third-party): https://www.g2.com/products/deepl-api/pricing , https://usagepricing.com/blueprint/deepl (2026-11-28, **unverified**)
- Roblox localization, Godot, Unity Localization package, Google and Azure translation pricing: from knowledge, not re-checked 2026-11
- Discord command localisation (`name_localizations`, `interaction.locale`): https://discord.com/developers/docs/interactions/application-commands#localization ; i18next ICU: https://www.i18next.com/misc/json-format ; MDN `Intl`: https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Intl (from knowledge, 2026-12)

## Related
- [[Localisation for Desktop Apps]] · [[App Store Optimisation]] · [[Fonts & Typography]] · [[Prompt Engineering for App Features]]
- [[Voice-Over and TTS Licensing]] · [[Choosing Models and Providers]] · [[Roblox Audience and Virality]]
- [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] · [[Tools & Assets MOC]]
- [[Localisation of Roblox Games]] · [[Localisation Layout - RTL and Text Expansion]] · [[Mobile Accessibility and Localisation for Expo and Flutter]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]
