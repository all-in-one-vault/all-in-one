---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [product, localisation, i18n, roadmap, markets]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "Localisation as a planned roadmap theme for a solo product: the five localisation levels (i18n-ready to full), triggers for when to start, how to rank languages from your own analytics and market data (Steam survey, English proficiency, payment reach), a language scorecard, an internationalisation readiness checklist, realistic costs (professional, machine plus review, community), the release workflow and success metrics, with notes for desktop apps, Steam games and Roblox."
use-when: ["deciding whether and when to translate an app or game", "choosing the first languages to add", "estimating what localisation will cost", "putting localisation on the roadmap as a versioned theme", "checking a codebase is ready for translation before committing", "planning store listing and website translation"]
level: intermediate
---

# Localisation Planning as a Roadmap Item

> [!summary] TL;DR
> - **Always be internationalisation-ready** (strings externalised, culture-aware formatting, room for longer text) from v0.1. **Translating** is a separate, later decision.
> - Start translating when a trigger fires: **10–15%+ of visitors or buyers** come from one non-English language, users ask, or a store market you're targeting expects it. Translate the **store page and landing page first**; they're cheap and show demand.
> - Rank languages with a **scorecard**: your own traffic and sales share × ability to pay × how badly that market needs translation (low English proficiency) ÷ cost. For PC tools and Steam games, the usual shortlist is German, French, Spanish, Brazilian Portuguese, Simplified Chinese, Japanese, Russian, Polish, Turkish, Korean.
> - Cost for a small utility (2,000–4,000 words) is a few hundred pounds per language professionally, or much less with LLM draft + paid native review. Budget **every release**, not just the first pass.
> - Roadmap it as a theme with an appetite: "1.1 — German + Brazilian Portuguese (2 weeks)", with success metrics per locale.

## Use this note when
- Someone asks "can you translate it into X?" and you need a policy.
- You're planning versions after 1.0 and wondering whether languages belong in Next or Later.

Read something else if: how to implement resources, plurals, RTL and pseudo-localisation in WPF/WinUI/Avalonia/Tauri/Electron → [[Localisation for Desktop Apps]]; ordering this theme against others → [[Prioritisation Frameworks]] and [[Roadmaps and Release Planning]]; store listing keywords → [[App Store Optimisation]]; regional prices → [[Pricing Models for Desktop Utilities]]; hiring translators → [[Working with Collaborators and Freelancers]].

## 1. Localisation levels

| Level | What's done | Typical cost | When |
|---|---|---|---|
| L0 — i18n-ready | Strings in resource files, culture formatting, layouts that grow, UTF-8 everywhere, no text in images | Built-in time | Always, from v0.1 |
| L1 — Discovery | Store listing, website landing page, screenshots captions in the language | Low (500–1,000 words per language) | First test of a market |
| L2 — UI | All UI strings, installer, first-run, errors, purchase flow | Medium | When L1 shows demand or a trigger fires |
| L3 — Help and support | Docs, FAQ, release notes, canned support replies | Medium–high, ongoing | When a locale is a real share of revenue |
| L4 — Full | Marketing, trailers/subtitles, voice (games), local payment methods, local support | High | Rarely for solo; big games and markets |

Rule: **don't skip L0**. Retro-fitting externalised strings across every view is the expensive part, and it blocks every later level. Implementation details are in [[Localisation for Desktop Apps]].

## 2. When to start translating (triggers)

Start L1/L2 for a language when **two or more** are true:
- 10–15%+ of landing-page visitors, downloads or sales come from that language's markets (use browser `Accept-Language` or OS UI language, not only country).
- Users repeatedly ask for it (count requests in your feedback log; see [[User Feedback Loops and Building in Public]]).
- You're targeting a store or market where English-only lowers visibility or conversion (Japan, China, Brazil, Korea are common examples).
- The UI has stopped changing a lot (string churn under ~10% per release), so translations don't rot immediately.
- You have a native-speaking reviewer you trust (paid or a committed user).

Don't start when:
- You're pre-1.0 and the UI changes weekly (do L0 only).
- No one in that market has bought yet and you haven't tried L1.
- You can't support users in that language and the product generates support questions. You can still localise if you state "Support in English" clearly.

Evidence that buyers prefer their own language: CSA Research's 2020 "Can't Read, Won't Buy" survey reported that about 65% of consumers prefer content in their own language and about 40% won't buy in other languages (figures from memory, **unverified**).

## 3. Choosing languages from data

### Your own data first

| Source | What to pull |
|---|---|
| Website analytics | Visitors by browser language and country, conversion by language ([[Web Analytics, Privacy and Cookie Consent]]) |
| App telemetry (opt-in) | OS UI language, regional format ([[Analytics and Metrics for a Paid Desktop App]]) |
| Payment provider / MoR | Sales and refunds by country; which currencies you take |
| Steam | Wishlists and sales by country/region; store page language traffic |
| Microsoft Partner Center | Acquisitions by market |
| Roblox | Players by country and language in Creator Analytics (**verify** current breakdowns) |
| Support inbox and Discord | Languages people write in, translation requests |

### Market data second

- **Steam Hardware & Software Survey (language):** February 2024 reported Simplified Chinese 32.84%, English 32.12%, Russian 9.27%, Spanish 4.10%, Portuguese 3.45%. February 2025 showed Simplified Chinese around 50%, likely skewed by China-client sampling. Treat Chinese numbers with caution and check the current month.
- **English proficiency:** markets with high English proficiency (Netherlands, Nordics) gain less from translation; markets with lower proficiency (Japan, Brazil, Turkey, China) gain more. EF's English Proficiency Index is a common reference (**unverified** current rankings).
- **Ability to pay and payment reach:** Germany, France, Japan and Korea pay well; Brazil, Turkey and Poland are price-sensitive but large on Steam. Some markets may be hard to sell to because of sanctions or payment restrictions (Russia, for example); check your MoR before spending on that language.
- **Platform reach:** Roblox has a very large audience in Brazil, the US, Indonesia, the Philippines and others (general observation, **unverified** current ranking).

### Language scorecard (template)

Score 1–5 each; Priority = (Demand × Pay × Need) ÷ Cost.

```text
| Language | Demand (own data) | Pay (price level / payment reach) | Need (low English) | Cost (1 cheap–5 dear) | Priority |
|---|---|---|---|---|---|
| German (de) | 4 | 5 | 2 | 2 | 20.0 |
| Brazilian Portuguese (pt-BR) | 4 | 2 | 4 | 2 | 16.0 |
| Japanese (ja) | 2 | 5 | 5 | 4 | 12.5 |
| Simplified Chinese (zh-Hans) | 3 | 3 | 5 | 3 | 15.0 |
| French (fr) | 3 | 4 | 3 | 2 | 18.0 |
| Spanish (es, neutral/LatAm) | 3 | 3 | 3 | 2 | 13.5 |
| Polish (pl) | 2 | 2 | 3 | 2 | 6.0 |
| Russian (ru) | 3 | 1 | 4 | 2 | 6.0 |
```

Sample numbers for a gaming utility; replace with your own. Re-score each quarter at the review ([[Weekly and Monthly Review Template]]).

Choices to make explicitly:
- **pt-BR vs pt-PT**, **es-ES vs es-419 (Latin American)**, **zh-Hans vs zh-Hant**: pick the one where your users are. For Steam and Roblox audiences, pt-BR and Latin American Spanish are usually the bigger markets (**unverified** for your product).
- **Right-to-left** (Arabic, Hebrew) is a design commitment; only plan it if the scorecard truly ranks it high.

## 4. Internationalisation readiness checklist

Run this before putting any translation on the roadmap. Implementation per stack: [[Localisation for Desktop Apps]].

- [ ] Every user-visible string is in a resource file with a key and a **comment for translators** (where it appears, max length, what placeholders mean).
- [ ] No string concatenation for sentences; use whole-sentence templates with named or numbered placeholders.
- [ ] Plurals use ICU/CLDR plural rules, not `count == 1 ? "item" : "items"`.
- [ ] Numbers, dates, times, currencies and units format by the user's **regional format**, separately from UI language.
- [ ] Files, settings and network data use **invariant culture** (no "0,5" in a config file on a German PC).
- [ ] Layouts allow **+30–40% text length** (German, Finnish) and taller scripts; no fixed-width buttons with text.
- [ ] No text baked into images, icons or screenshots that can't be swapped.
- [ ] Fonts cover target scripts (CJK, Cyrillic, diacritics), with fallbacks ([[Fonts & Typography]]).
- [ ] UTF-8 everywhere: files, database, logs, installer.
- [ ] Sorting and comparison are culture-aware where users see them, ordinal for keys (the Turkish dotless i problem).
- [ ] Language picker: "Use system setting" + list of languages in their own names ("Deutsch", "日本語").
- [ ] Pseudo-localisation build passes (accented, lengthened strings, brackets) with no clipping or hard-coded text.
- [ ] Legal and purchase text (EULA, refund policy, checkout) has a plan: translated by a professional or kept in English with a clear note.
- [ ] Support policy decided ("Support in English and German").

## 5. Cost

Approximate ranges (**unverified**; get quotes):

| Approach | Rough cost | Quality | Best for |
|---|---|---|---|
| Professional translator or agency | About $0.10–$0.20 (£0.08–£0.15, €0.09–€0.18) per word, plus minimum fees; more for Japanese/Korean and specialist text | High, needs context | Purchase flow, onboarding, security text, store page |
| Machine/LLM draft + paid native review | Reviewer time, about 2–4 hours per 3,000 words | Good if the reviewer is careful | Small utilities, frequent updates |
| Community translation (Crowdin, Weblate) | Free–low, platform free for open source (**verify** plans) | Uneven; needs a lead per language | Open-source tools, enthusiast communities |
| Machine translation only | Near zero | Risky; visible errors damage trust | Internal tools, never purchase or security text |

Word counts to expect:

| Product | UI + installer | Store page + landing page | Docs |
|---|---|---|---|
| Tray utility | 1,500–4,000 | 500–1,000 | 2,000–10,000 |
| Security app (authenticator, file encryptor) | 4,000–10,000 | 800–1,500 | 5,000–20,000 |
| Small Steam game | 3,000–20,000 (no dialogue to lots) | 500–1,000 | — |
| Roblox simulator | 1,000–5,000 (UI, items, quests) | 200–500 (title, description) | — |

Worked cost (tray utility, 3,000 UI words + 800 store/landing words, 2 languages; US dollars, scale for your currency):
- Professional: 3,800 × 2 × $0.12 ≈ **$910**, plus review in context.
- LLM draft + native reviewer at $30/hour × 4 hours × 2 languages ≈ **$240**.
- **Ongoing:** about 150 new words per release × 2 languages; at professional rates that's about $36 per release, at review rates a 30-minute session per language.

Hidden costs: screenshots per language, support in that language, re-testing layouts, store-listing updates, and the time to manage translators. Count them in the appetite.

## 6. Workflow per release

1. **String freeze** a few days before release; new strings after the freeze wait for the next release (or ship in English as fallback).
2. **Export** new and changed strings with comments, screenshots and max lengths.
3. **Glossary and style guide** go to every translator: product name (never translated), feature names, formal/informal "you" (German *du*/*Sie*, French *tu*/*vous*), tone.
4. **Translate** (translator, LLM + reviewer, or community). Use translation memory so unchanged strings aren't paid for twice.
5. **Import and check in CI**: keys match, placeholders match, no missing plurals ([[Localisation for Desktop Apps]] has the xUnit check).
6. **Linguistic QA in context:** the reviewer looks at the real screens (screenshots or a build), not a spreadsheet.
7. **Release gating:** a language ships only if it's at least ~95% complete; missing keys fall back to English.
8. **Store listing and release notes** updated in the same release.

Continuous localisation: Crowdin, Weblate and Lokalise can open pull requests from translations automatically through GitHub integration (features and pricing **unverified**). For a small app, a spreadsheet plus a script that writes resource files is fine.

### Translator brief (template)

```text
Product:        Cinder Run — a roguelite on Steam (PC and Steam Deck).
Audience:       PC players, 16–35, casual tone.
Language:       German (de-DE). Use "du". 
Do not translate: Cinder Run, Steam, Steam Deck, character and boss names.
Glossary:       run = Durchlauf; relic = Relikt; embers (currency) = Glut;
                checkpoint = Kontrollpunkt.
Files:          strings_de.xlsx (key, English, comment, max length, screenshot link).
Placeholders:   Keep {0}, {name} exactly as they are. Plural rows marked _one/_other.
Volume:         3,040 words. Deadline: 2027-03-10.
Fee:            [agreed]; IP assigned on payment (see agreement).
Questions:      Discord #translators or email; answers within 1 working day.
```

## 7. Roadmap item

Treat localisation as a **theme with an appetite**, not a vague "someday" ([[Roadmaps and Release Planning]]):

```text
Theme:          1.1 — German + Brazilian Portuguese
Appetite:       2 weeks (1 week i18n gaps + pseudo-loc fixes, 1 week translation/LQA/listing)
Why now:        DE 14% and BR 11% of visitors; 9 requests in feedback log; UI stable since 1.0.
Scope:          L1 + L2 for de-DE and pt-BR. Store listing, landing page, UI, installer.
Not in scope:   Docs (L3), support in Portuguese (state "Support in English and German").
Done when:      Both ≥ 95% translated, LQA passed in context, pseudo-loc clean, listing live.
Success (90 days after):
                - Conversion of de/pt-BR visitors up ≥ 20% vs the 90 days before.
                - Share of sales from DE+BR up.
                - No rise in refund rate or support load from those locales.
Kill/rollback:  If neither metric moves after 90 days, stop adding new languages; keep these two.
```

Measure per locale with your analytics ([[Product Metrics for Solo Builders]]). Compare like-for-like periods, and remember small numbers swing a lot.

## 8. Platform notes

| Platform | What to know |
|---|---|
| Microsoft Store | Listings per language in Partner Center; the app package declares its languages. You can localise the listing (L1) without localising the app |
| Steam | Store page languages and per-language "Interface / Full audio / Subtitles" support table; players filter by language. Accurate support table matters |
| Direct sales site | Translate the landing page and checkout copy; most MoR checkouts localise themselves ([[Payment Providers Compared - Fees Table]]) |
| Roblox | Roblox offers **automatic translation** of in-experience text into many languages and a Localization table you can override (**verify** current languages and features). Your work: translate the title, description and thumbnails text, check auto-translations of key UI and item names, avoid text in images |
| Mobile stores | Localised listings, screenshots and keywords are a big part of discovery ([[App Store Optimisation]]) |

## 9. LLM drafts plus native review — doing it safely

An LLM draft with a paid native reviewer is the cheapest route that stays trustworthy for a small utility. Rules:

| Step | Do | Don't |
|---|---|---|
| Prompt | Give the glossary, tone, "du/Sie" choice, max lengths, and the screen each string appears on | Paste strings without context |
| Placeholders | Tell it to keep `{0}`, `{name}` and markup unchanged; check with a script | Trust it to preserve them |
| Plurals | Ask for every plural category the language needs (Polish and Russian have more than two) | Assume one/other everywhere |
| Review | A native speaker reviews **in the app** (pseudo-loc build replaced with the real strings) | Review a spreadsheet only |
| Sensitive text | Purchase, licence, security and legal text → professional translator | Ship LLM-only text in checkout or security screens |
| Memory | Keep a translation memory (TMX or the platform's) so unchanged strings aren't redone | Re-translate the whole file each release |

Prompt skeleton:

```text
Translate these UI strings from English to German (de-DE) for a PC
roguelite game. Tone: casual, use "du". Glossary: <paste>. Never translate:
<product names>. Keep placeholders like {0} and {name} exactly. Respect the
max length column; if impossible, give the shortest natural option and flag it.
Return CSV: key, german, note (only if you had to compromise).
```

## 10. A placeholder and length check for CI

LLM drafts and hurried translators break placeholders more than anything else. This checker compares a translated flat JSON file with the source and fails CI on missing keys, placeholder or markup mismatches and empty strings; it warns on stale keys and on text that grows past a limit.

```python
# l10n_check.py — compare a translated flat JSON file with the source:
# missing/extra keys, placeholder mismatches ({0}, {name}, %s, %d), markup tags,
# and length growth over a limit. Exit 1 on errors so CI can fail.
# Usage: python l10n_check.py en.json de.json [--max-growth 1.5]
import json
import re
import sys

PLACEHOLDER = re.compile(r"\{[A-Za-z0-9_]+\}|%(?:\d+\$)?[sd]")
TAG = re.compile(r"</?[a-zA-Z][^>]*>")

def load(path: str) -> dict[str, str]:
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    if not all(isinstance(v, str) for v in data.values()):
        sys.exit(f"{path}: expected a flat object of string values")
    return data

def main() -> int:
    args = sys.argv[1:]
    max_growth = 1.5
    if "--max-growth" in args:
        i = args.index("--max-growth")
        max_growth = float(args[i + 1])
        del args[i:i + 2]
    src, tr = load(args[0]), load(args[1])
    errors, warnings = [], []
    for key in sorted(src.keys() - tr.keys()):
        errors.append(f"missing key: {key}")
    for key in sorted(tr.keys() - src.keys()):
        warnings.append(f"extra key (stale?): {key}")
    for key in sorted(src.keys() & tr.keys()):
        s, t = src[key], tr[key]
        if sorted(PLACEHOLDER.findall(s)) != sorted(PLACEHOLDER.findall(t)):
            errors.append(f"placeholders differ in {key}: {PLACEHOLDER.findall(s)} vs {PLACEHOLDER.findall(t)}")
        if sorted(TAG.findall(s)) != sorted(TAG.findall(t)):
            errors.append(f"markup differs in {key}")
        if t.strip() == "":
            errors.append(f"empty translation: {key}")
        elif len(s) >= 8 and len(t) > len(s) * max_growth:
            warnings.append(f"long ({len(t)} vs {len(s)} chars): {key}")
    for w in warnings:
        print("WARN ", w)
    for e in errors:
        print("ERROR", e)
    print(f"{len(errors)} error(s), {len(warnings)} warning(s)")
    return 1 if errors else 0

if __name__ == "__main__":
    sys.exit(main())
```

Run 2026-12-01 with Python 3.15 on a 4-key sample where the German file renamed `{name}` to `{Name}` (an easy LLM mistake — German capitalises nouns), lengthened "Settings" and kept a stale key:

```text
WARN  extra key (stale?): old
WARN  long (26 vs 8 chars): settings
ERROR placeholders differ in greeting: ['{name}'] vs ['{Name}']
1 error(s), 2 warning(s)
```

Adapt `load()` for RESX, `.strings`, ARB or CSV. It doesn't check plural categories — use the format's own tooling or the xUnit check in [[Localisation for Desktop Apps]].

## 11. Localisation by product type

| Product | Mechanism | First step | Watch-outs |
|---|---|---|---|
| Discord bot | Command names and descriptions support per-locale localisations; reply text uses the interaction's user locale or the server's preferred locale | Localise command descriptions and the most common replies | Keep command *names* stable or localised carefully — users share them in screenshots and guides |
| Roblox game | Localization tables plus automatic translation for many languages; your own UI must allow text expansion | Review automatic translations of the tutorial and shop; replace key strings with reviewed ones | Text in images and on parts isn't translated automatically ([[Localisation of Roblox Games]]) |
| Browser extension | `_locales/<lang>/messages.json` and `__MSG_name__` in the manifest; store listing per language | Translate the store listing and the popup | Store listing and manifest name must match the localised names rules |
| Mobile app | Platform string catalogs/resources; store listings per locale | Store listing first, then onboarding | Right-to-left layouts, plural rules ([[Mobile Accessibility and Localisation for Expo and Flutter]]) |
| CLI | Usually English only; localise only error messages for non-developer audiences | Keep messages in one table so they *can* be translated | Scripts parse output — never localise machine-readable output |
| Indie game | Engine localisation tables; fonts with full glyph coverage | Store page + menus + tutorial | Fonts for CJK and Cyrillic; text in textures |

Discord and browser-extension mechanisms above are from general knowledge; check the platform docs (**unverified** in this pass).

## 12. What great looks like (a localisation release)

- [ ] L0 readiness passes, including a pseudo-localisation build with no clipping or hard-coded text.
- [ ] Each language chosen from the scorecard with your own data, and a success metric per locale.
- [ ] Glossary, tone and "never translate" list shared with every translator and LLM prompt.
- [ ] Placeholder/markup check in CI; plural categories complete for each language.
- [ ] Native review done in context (screenshots or a test build), not only in a spreadsheet.
- [ ] Store listing, screenshots and key help pages localised together with the UI.
- [ ] Every future release budgets translation of new strings (or ships with a fallback rule stated).
- [ ] Support policy per language is honest ("support in English and German").

## 13. Common AI mistakes with localisation

| Mistake | Fix |
|---|---|
| Changes placeholder names or order of numbered placeholders | CI check above; "keep placeholders byte-for-byte" |
| Translates product names, command names or code identifiers | "Never translate" list in every prompt |
| Uses one plural form | Ask for every CLDR plural category per language |
| Inconsistent formality (du/Sie, tu/vous) across files | Tone decision in the glossary; review samples across screens |
| Builds sentences by concatenating translated fragments in code | Whole-sentence templates with placeholders (L0 rule) |
| Declares a translation "native quality" | Only a native reviewer in context can say so |

## Worked examples

1. **Windows clipboard tray tool after 1.0.** Scorecard puts German and French on top, Brazilian Portuguese close. Step 1 (one weekend): L1 store listing + landing page in de and fr. After 60 days German conversion improves, French doesn't. Step 2: L2 UI in German only, LLM draft + paid native reviewer. French stays at L1.
2. **Roblox simulator.** Automatic translation covers most UI; the work is a Localization table pass on item names and quest text in Portuguese and Spanish, replacing text baked into shop images, and translated game descriptions and thumbnails. Appetite: 3 days. Measure: session length and retention for BR and LatAm players ([[Discovery and the Algorithm]]).
3. **2FA authenticator or file encryptor.** Security text must be exact ("passphrase", "recovery key", "backup codes"). Professional translation only, glossary approved before any UI, legal pages either professionally translated or explicitly English-only. Ships later than the UI of a casual tool.

### Filled example — Cinder Run (a hypothetical Godot roguelite on Steam) language scorecard and German L2 (planned 2026-11-28)

**Scorecard (own Steam store data from the last 90 days + market notes; scores 1–5):**

| Language | Store visitors share | Sales share | Requests (reviews, forums) | English proficiency gap | Ability to pay | Total |
|---|---|---|---|---|---|---|
| German (de-DE) | 4 (14%) | 4 (12%) | 3 (5 asks) | 2 | 5 | **18** |
| Brazilian Portuguese (pt-BR) | 4 (11%) | 2 (5%) | 3 (4 asks) | 4 | 2 | **15** |
| French (fr-FR) | 3 (8%) | 3 (7%) | 1 | 3 | 4 | **14** |
| Spanish (es-419) | 2 (6%) | 1 (2%) | 2 | 3 | 2 | **10** |
| Polish | 2 (5%) | 2 (4%) | 1 | 2 | 3 | **10** |

**Trigger check for German:** UI stable since 1.0 ✔, store visitors ≥ 10% ✔, 5 requests ✔, L0 pseudo-loc passes ✔ → go.

**Plan:**

| Step | Scope | Cost | When |
|---|---|---|---|
| L1 | Steam store page + press kit in de-DE and pt-BR (≈ 800 words each) | LLM draft + native review: 2 × 1.5 h × $30 = $90 | Jan 2027 |
| Measure | 60 days per-locale wishlist → purchase conversion | — | to Mar 2027 |
| L2 (if DE conversion ≥ +20%) | In-game UI, relic and item text in de-DE (≈ 3,000 words) | LLM draft + review 4 h × $30 = $120; EULA and refund text (≈ 300 words) professional ≈ $45 | Apr 2027 |
| Ongoing | ≈ 150 words/release | ≈ 30 min review per release | Each train |

**Result to record at 90 days** (template, filled when known): DE wishlist → purchase conversion before __% / after __%; refund rate DE __%; reviews mentioning language __. Decision: keep / extend to L3 / stop.

**Pseudo-localisation finding before any translation:** the relic tooltip clipped at +35% text length, and two strings were concatenated in code ("Collected" + count + "relics") — both fixed as L0 work, which is why L0 comes first ([[Localisation Layout - RTL and Text Expansion]]).

## Checklist
- [ ] L0 readiness checklist passes (including pseudo-localisation).
- [ ] Trigger check done; at least two triggers true for the language.
- [ ] Scorecard filled from own data plus market data; variant chosen (pt-BR vs pt-PT, etc.).
- [ ] L1 (listing + landing page) tried before L2 where possible.
- [ ] Cost estimated, including per-release ongoing cost and hidden costs.
- [ ] Glossary, style guide and translator brief ready; IP covered in the agreement.
- [ ] Roadmap item with appetite, done-when and 90-day success metrics.
- [ ] Support language stated on the website and in the app.
- [ ] Per-release workflow in the release checklist (freeze, export, LQA, gating, listing).

## Pitfalls
- **Translating before i18n is ready.** You pay twice when strings move. Fix: L0 first, pseudo-loc build.
- **Adding many languages at once.** Each language is a permanent per-release cost. Fix: one or two at a time, measured.
- **Translating without context.** "Apply" and "Open" mean different things in different places. Fix: comments, screenshots, max lengths.
- **Machine-only translation of purchase or security text.** Errors look like scams. Fix: professional or native-reviewed.
- **Forgetting the store page.** The cheapest, highest-leverage text is often left in English. Fix: L1 first.
- **Promising support you can't give.** Fix: state support languages clearly.
- **Choosing the wrong variant** (pt-PT for a Brazilian audience). Fix: check where your users are.
- **No success metric.** You can't tell if it paid off. Fix: 90-day per-locale metrics in the roadmap item.
- **LLM drafts that break placeholders or plurals.** Fix: a CI check on keys, placeholders and plural forms; native review in context.

- **No CI check on translated files.** One broken placeholder can crash a screen or show raw `{0}` to users.
- **Localising machine-readable output** (CLI, logs, bot JSON) breaks scripts and integrations.

## FAQ

**When should a small utility translate at all?**
After the UI is stable (usually after 1.0) and when a language shows up in your own data — 10%+ of visitors or repeated requests. Start with the store listing and landing page (L1); they're cheap and often move conversion most.

**Which language first for an English-language Windows utility or Steam game?**
Use your own analytics first. German often scores well (large PC market, pays well, solid demand for local-language software), but let your visitor and sales shares decide.

**Is machine or LLM translation good enough?**
As a draft, with a paid native reviewer checking in context, yes for casual UI. Not for purchase, licence, security or legal text — those get a professional translator.

**Do Roblox games need manual localisation?**
Roblox's automatic translation covers a lot of in-experience text; your job is the title, description, thumbnail text, item and quest names via the Localization table, and avoiding text baked into images. Check current Roblox features ([[Localisation of Roblox Games]]).

**How do I keep translations up to date without a big process?**
String freeze a few days before each release, export only new/changed strings with context, review, import with a CI check, and ship languages below ~95% complete with English fallback.

**Should I offer support in the new language?**
Only if you can. Say clearly "Support in English (and German)" on the site and in the app; machine-translated support replies are fine for simple questions if you're honest about it.

**How do I price in other currencies?**
That's a selling decision: see [[Localising the Store Page and Pricing]] — most merchants of record localise checkout currency for you.

**Should a Discord bot localise its commands?**
Localise descriptions and replies first; they help most. Localise command names only with care — guides, screenshots and muscle memory depend on them.

**Can Roblox's automatic translation replace a translator?**
It covers a lot for free, but review the tutorial, shop and anything involving money or rules in your top languages; replace the weak strings with reviewed ones in the localisation table.

## Unverified / changes fast
- Steam survey language shares change monthly and had sampling problems in 2017–2018 and early 2025.
- CSA Research figures (65% prefer own language, 40% won't buy otherwise) are quoted from memory.
- Translation per-word rates, LLM-review times and translation platform plans.
- Roblox automatic translation language list and Localization tools; Roblox country rankings.
- EF English Proficiency Index rankings.
- Payment acceptance in sanctioned or restricted markets depends on your MoR's current policy.

## Real-world references
- [[Localisation and Cultural Differences in Motivation]] — what changes beyond words between markets.
- [[Localisation Layout - RTL and Text Expansion]] — layout rules for expansion and RTL.
- [[Localising the Store Page and Pricing]] — L1 store work and regional prices.
- [[Data Formats and Serialisation Cheat Sheet]] — Build Kit: resource and CSV formats for string files.
- [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] — Build Kit: text, plural and number-format traps.
- Unicode CLDR plural rules — https://cldr.unicode.org/index/cldr-spec/plural-rules
- Roblox Creator Docs, localization — https://create.roblox.com/docs/production/localization

## Sources
- PC Gamer, "Chinese is now Steam's most popular language, according to its hardware survey" — https://www.pcgamer.com/chinese-is-now-steams-most-popular-language-according-to-its-hardware-survey — seen via search summary 2026-11.
- TechNode, "Simplified Chinese overtakes English as the most commonly used language on Steam" (2024-03-05) — https://technode.com/2024/03/05/simplified-chinese-overtakes-english-as-the-most-commonly-used-language-on-steam/ — February 2024 shares, via search summary 2026-11.
- Tom's Hardware, Steam survey swings likely influenced by China influx — https://www.tomshardware.com/desktops/gaming-pcs/huge-os-and-ram-usage-swings-in-steam-survey-likely-to-have-been-influenced-by-china-influx — February 2025 skew, via search summary 2026-11.
- Valve, Steam Hardware & Software Survey — https://store.steampowered.com/hwsurvey — check the current month directly (not fetched).
- CSA Research, "Can't Read, Won't Buy – B2C" (2020) — https://csa-research.com/ — not fetched; figures **unverified**.
- Roblox Creator Hub, Localization docs — https://create.roblox.com/docs/production/localization — not fetched this session.
- Implementation detail and CI checks: [[Localisation for Desktop Apps]].

- `l10n_check.py` in section 10 was written and run for this note on 2026-12-01 (Python 3.15, sample files); output shown is from that run.

## Related
- [[Localisation for Desktop Apps]] — how to implement it per stack
- [[Roadmaps and Release Planning]] — themes, appetites and Now/Next/Later
- [[Prioritisation Frameworks]] — ranking this theme against features
- [[App Store Optimisation]] — localised listings
- [[Pricing Models for Desktop Utilities]] — regional pricing to go with new languages
- [[Working with Collaborators and Freelancers]] — hiring and contracting translators
- [[Product & Process MOC]]

- [[Localisation of Roblox Games]] — Roblox tables and automatic translation
- [[Mobile Accessibility and Localisation for Expo and Flutter]] — mobile localisation

