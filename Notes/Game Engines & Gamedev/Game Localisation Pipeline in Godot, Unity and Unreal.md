---
created: 2026-12-01
updated: 2026-12-01
tags: [gamedev, localisation, i18n, translation, fonts, godot, unity, unreal, steam]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "An end-to-end localisation pipeline for whole games: string IDs and context, choosing languages, CSV/PO/XLIFF formats, Godot (tr, tr_n, CSV and gettext, pseudolocalisation settings, font fallbacks), Unity Localization 1.5 (string tables, Smart Strings, locales), Unreal (LOCTEXT, string tables, Localization Dashboard, FText plurals), CJK and RTL fonts and layout, plurals and variables, voice and images, linguistic QA, Steam language detection and store-page languages, with a CI missing-key checker and pseudo-localiser."
use-when: ["planning which languages a game ships in and what it costs", "setting up translation files and string IDs in Godot, Unity or Unreal", "adding Chinese, Japanese, Korean, Arabic or other scripts without broken text", "running pseudo-localisation and linguistic QA before release", "handling plurals, variables, fonts and text expansion in game UI"]
stack: [godot, unity, unreal, steam, python]
level: intermediate
verified: 2026-12-01
---

# Game Localisation Pipeline in Godot, Unity and Unreal

> [!summary] TL;DR
> - **Never ship a hard-coded player-facing string.** Every line has a stable **key** (`menu.play`, `item.sword_iron.name`), a source text, and a **context note** for translators (where it appears, max length, what `{0}` is). Do this from week one; retrofitting costs far more.
> - Use the engine's system: **Godot** `tr()`/`tr_n()` with CSV or gettext `.po`; **Unity** Localization package (1.5.x line; 1.5.13 listed in Unity 6.6 docs) with String Tables and Smart Strings; **Unreal** `LOCTEXT`/String Tables gathered by the Localization Dashboard to `.po`.
> - **Pseudo-localise before any translator sees the text**: accented, 30–40% longer, bracketed strings (`[Ƥļåŷ !!!]`) reveal hard-coded text, clipped labels and concatenation bugs in one playthrough.
> - Fonts are the #1 shipping bug: add **fallback fonts** for CJK (and Arabic/Hebrew/Thai if shipped), test every glyph set, and budget size (a full CJK font is often 5–20 MB). RTL needs layout mirroring, not just a font.
> - Typical first wave for a PC game on Steam: English + Simplified Chinese + a European set (French, German, Spanish, Brazilian Portuguese, Russian) + Japanese/Korean if the genre sells there. Check your genre's Steam wishlist countries before choosing (**language-share figures change; unverified**).

## Use this note when
- You are starting a game and want it translation-ready.
- You are about to send text to translators or a community translation team.
- Text clips, shows boxes (tofu), or reads wrong in some languages.
- Read instead: [[Dialogue and Narrative Tools]] for dialogue line IDs and branching tools (Ink, Yarn); [[Localisation of Roblox Games]] for Roblox; [[Localisation for Desktop Apps]] and [[Mobile Accessibility and Localisation for Expo and Flutter]] for apps; [[Localisation Layout - RTL and Text Expansion]] for UI layout rules; [[Localising the Store Page and Pricing]] for the store side.

## The pipeline at a glance

| Step | Output | Owner | Tooling |
|---|---|---|---|
| 1. Internationalise code | No hard-coded text; keys + context; formatted numbers/dates | Programmers | Engine i18n API, lint |
| 2. Extract | Source table (CSV/PO/XLIFF) with keys, source text, context, max length, screenshot link | Build script | Engine export, custom script |
| 3. Pseudo-localise | Fake locale for testing | Build script | Engine setting or script |
| 4. Translate | Translated tables | Vendor / freelancers / community | CAT tools (memoQ, Trados, Crowdin, Lokalise, Weblate, POEditor) |
| 5. Import | Engine translation resources | Build script | Engine import |
| 6. LQA (linguistic QA) | Bug list per language, in context | Native testers | Builds with a language picker + screenshot tool |
| 7. Fix and freeze | String freeze before release | Producer | Version tags on tables |
| 8. Update loop | Deltas only for patches | Everyone | Diff of keys/source hashes |

## Language choice

| Wave | Languages | Why |
|---|---|---|
| Launch minimum | English | Source language for most indies |
| First add | Simplified Chinese | Large share of Steam users and buyers for many genres |
| "FIGS" / European | French, Italian, German, Spanish (Spain) | Traditional set; strong in strategy, RPG, sim |
| Americas | Brazilian Portuguese, Latin American Spanish | Large player bases, price-sensitive markets |
| Eastern Europe | Russian, Polish, Turkish | Big audiences for some genres; check payment/availability rules |
| East Asia | Japanese, Korean, Traditional Chinese | Strong for JRPG-likes, cosy, horror, roguelites |
| RTL | Arabic, Hebrew | Needs mirrored UI; do it deliberately, not as a last-minute add |

How to decide:
- Look at **wishlist and traffic by country** in Steamworks before paying for languages ([[Marketing an Indie Game]]).
- Text volume drives cost: a 5,000-word arcade game is cheap to localise widely; a 300,000-word RPG is a budget decision per language.
- Many small games ship **interface + subtitles** in many languages and **audio** only in English. Steam's store page shows these three columns separately.

### Rough cost model

Not exact; rates vary by language pair, vendor and region (**unverified** 2026 ranges).

| Item | Rule of thumb |
|---|---|
| Professional translation | Paid per source word; budget roughly 0.08–0.25 USD/EUR/GBP per word per language, higher for Japanese/Korean and creative text |
| LQA | A few days of native-tester time per language per major release |
| Community translation | Cheap in money, costly in coordination; needs a glossary, review and credits |
| Machine translation + post-edit | Faster/cheaper for UI and item text; risky for jokes, puns and story; disclose if required by your store or contract |
| Count | `words × languages × rate` + LQA + fonts + engineering time |

## Internationalisation rules (do these in code)

| Rule | Bad | Good |
|---|---|---|
| Keys, not English | `label.text = "Play"` | `label.text = tr("menu.play")` |
| No concatenation | `"You have " + n + " coins"` | `tr("hud.coins").format({"n": n})` → translators move `{n}` |
| Plurals by rule, not `if n == 1` | `"1 enemy"/"2 enemies"` logic in code | Engine plural forms (`tr_n`, Smart Strings `{0:plural:...}`, `FText` plural) |
| Format numbers/dates per locale | `str(1234.5)` | Locale-aware formatting (`1 234,5` in French) |
| Context for every key | Key only | Comment: "Button on main menu, max 12 chars" |
| Gender/grammar | Building sentences from parts | Whole sentences with variables; gender variants where the language needs them |
| Images with text | Text baked into PNGs | Text overlaid by the engine, or per-locale image variants |
| Sorting/search | `a < b` byte compare | Locale-aware compare where lists are sorted by name |
| Input | Assuming QWERTY | Bind physical keys; show the label from the OS layout ([[Save Systems and Settings Menus]]) |
| Fonts | One Latin font | Fallback chain per script |

Text expansion targets for layout ([[Localisation Layout - RTL and Text Expansion]]): short strings (≤ 10 chars) can grow 100–200% in German/Finnish/Russian; long paragraphs ~30%. CJK is shorter in characters but needs larger font sizes (aim ≥ 1.1–1.2× Latin size for legibility at small sizes).

## Godot 4 (4.7)

### Files and API

| Feature | How |
|---|---|
| Translate | `tr("key")` on any `Object`; `Control` nodes auto-translate their text if `auto_translate_mode` allows (inherit/always) — set text to the key in the editor |
| Plurals | `tr_n("key_singular", "key_plural", n)` with gettext `.po` files (CSV has no plural forms) |
| Context | `tr("key", "context")`; `.po` supports `msgctxt` |
| Formats | CSV (first column `keys`, then one column per locale like `en`, `fr`, `zh_CN`) imported as `.translation`; gettext `.po`/`.pot` |
| Register | Project Settings → Localization → Translations (add files) |
| Switch locale | `TranslationServer.set_locale("fr")`; read OS locale with `OS.get_locale()` |
| POT generation | Project Settings → Localization → POT Generation (add scenes/scripts; Godot extracts strings) |
| Pseudolocalisation | Project Settings → `internationalization/pseudolocalization/use_pseudolocalization` plus options (expansion ratio, accents, prefix/suffix, double vowels) |
| RTL | `Control.layout_direction` (inherit/locale/LTR/RTL); the default Advanced Text Server handles shaping and BiDi |
| Fonts | `FontFile` (or `SystemFont`) with `fallbacks`; set in the project theme |

Godot pseudolocalisation can be toggled at runtime with `TranslationServer.pseudolocalization_enabled = true` (property name from Godot 4 docs as remembered; **check** in your version).

### Code: locale picker, plurals and number formatting

Not run — check before use. Godot 4.7, typed GDScript.

```gdscript
# locale.gd (autoload "Locale")
extends Node

const SUPPORTED := ["en", "fr", "de", "es", "pt_BR", "ru", "zh_CN", "ja", "ko"]
signal locale_changed(code: String)

func _ready() -> void:
	var saved := _load_saved()
	set_locale(saved if saved != "" else best_match(OS.get_locale()))

func best_match(os_locale: String) -> String:
	# "pt_BR" -> exact; "fr_CA" -> "fr"; "zh_TW" -> fallback to en unless zh_TW is supported.
	if os_locale in SUPPORTED:
		return os_locale
	var lang := os_locale.get_slice("_", 0)
	if lang in SUPPORTED and lang != "zh":
		return lang
	return "en"

func set_locale(code: String) -> void:
	TranslationServer.set_locale(code)
	_save(code)
	locale_changed.emit(code)

# Locale-aware integer grouping without pulling in ICU number formatting.
func format_int(n: int) -> String:
	var sep := {"fr": " ", "de": ".", "es": ".", "pt_BR": ".", "ru": " "}.get(TranslationServer.get_locale().get_slice("_", 0), ",")
	var s := str(absi(n))
	var out := ""
	while s.length() > 3:
		out = sep + s.right(3) + out
		s = s.left(s.length() - 3)
	return ("-" if n < 0 else "") + s + out

func _save(code: String) -> void:
	var cfg := ConfigFile.new()
	cfg.load("user://settings.cfg")
	cfg.set_value("general", "locale", code)
	cfg.save("user://settings.cfg")

func _load_saved() -> String:
	var cfg := ConfigFile.new()
	if cfg.load("user://settings.cfg") != OK:
		return ""
	return cfg.get_value("general", "locale", "")
```

```gdscript
# hud.gd — plurals and variables
extends Control

@onready var _enemies: Label = %EnemiesLeft

func update_enemies(n: int) -> void:
	# .po entry:
	# msgid "hud.enemies_left"
	# msgid_plural "hud.enemies_left_plural"
	# msgstr[0] "{n} enemy left"    (en)  / Russian has 3 forms, Japanese 1
	_enemies.text = tr_n("hud.enemies_left", "hud.enemies_left_plural", n).format({"n": Locale.format_int(n)})
```

Make every label that shows translated text react to `Locale.locale_changed` if it builds text in code (auto-translated `Control` text updates itself on locale change; text you set from scripts does not).

### Fonts in Godot

1. Main UI font: a Latin font with wide coverage (Latin Extended, Cyrillic, Greek if needed).
2. Add fallbacks on the theme's default font: Noto Sans SC (Simplified Chinese), Noto Sans JP, Noto Sans KR, Noto Sans Arabic, as needed. Godot tries fallbacks in order for missing glyphs.
3. CJK fonts are large; ship only the languages you support, consider subsetting to the characters in your tables (+ common characters for player names), and use MSDF rendering for scalable UI text if sizes vary a lot.
4. Check licences (Noto: SIL Open Font License) — see [[Free Game Assets & Licences]].

## Unity 6 (Localization package)

| Feature | How |
|---|---|
| Package | `com.unity.localization` — 1.5.x line; 1.5.13 listed in Unity 6.6 package docs, 1.5.9 pinned for 6.2 (search 2026-12-01) |
| Locales | Create via Localization Settings; `LocalizationSettings.SelectedLocale = LocalizationSettings.AvailableLocales.GetLocale("fr")` |
| String Tables | Table collection per area (`UI`, `Items`, `Dialogue`), keys + per-locale entries, comments/metadata for context |
| Bind to UI | `LocalizeStringEvent` component on TextMeshPro labels, or `LocalizedString` in code |
| Variables and plurals | **Smart Strings**: placeholders like `{0}` or `{count}` plus a plural formatter (example in the code below); enable "Smart" on the entry |
| Assets | Asset Tables for per-locale sprites/audio/fonts |
| Import/export | CSV, Google Sheets and XLIFF extensions in the package |
| Pseudo-localisation | Pseudo-Locale asset with methods (expander, accenter, char substitutor) |
| Fonts | TextMeshPro font assets with fallback lists; dynamic fonts for CJK; per-locale font via Asset Tables |
| Addressables | String/asset tables load via Addressables; build Addressables content with the player build |

Not run — check before use. Unity 6.3 LTS, Localization 1.5.x.

```csharp
// LocaleService.cs
using System.Collections;
using UnityEngine;
using UnityEngine.Localization;
using UnityEngine.Localization.Settings;

public sealed class LocaleService : MonoBehaviour
{
    const string PrefKey = "locale";

    IEnumerator Start()
    {
        yield return LocalizationSettings.InitializationOperation; // tables + locales ready
        var saved = PlayerPrefs.GetString(PrefKey, "");
        if (!string.IsNullOrEmpty(saved))
        {
            var locale = LocalizationSettings.AvailableLocales.GetLocale(saved);
            if (locale != null) LocalizationSettings.SelectedLocale = locale;
        }
        // Otherwise the package's startup selectors (command line, system language, default) decide.
    }

    public void SetLocale(string code)
    {
        var locale = LocalizationSettings.AvailableLocales.GetLocale(code);
        if (locale == null) return;
        LocalizationSettings.SelectedLocale = locale;
        PlayerPrefs.SetString(PrefKey, code);
    }
}
```

```csharp
// EnemiesLeftLabel.cs — Smart String with a plural
// String table "HUD", key "enemies_left", English (Smart):
//   "{count:plural:{} enemy left|{} enemies left}"
using TMPro;
using UnityEngine;
using UnityEngine.Localization;

public sealed class EnemiesLeftLabel : MonoBehaviour
{
    [SerializeField] TMP_Text label;
    [SerializeField] LocalizedString enemiesLeft = new("HUD", "enemies_left");
    int _count;

    void OnEnable()
    {
        enemiesLeft.Arguments = new object[] { this };       // Smart String reads {count} from this object
        enemiesLeft.StringChanged += OnStringChanged;        // fires on locale change too
        enemiesLeft.RefreshString();
    }

    void OnDisable() => enemiesLeft.StringChanged -= OnStringChanged;

    void OnStringChanged(string s) => label.text = s;

    public int count => _count;
    public void SetCount(int n) { _count = n; enemiesLeft.RefreshString(); }
}
```

Use a named method (not a lambda) so `OnDisable` removes the same delegate it added. The Smart String plural syntax shown is the SmartFormat style the package uses; confirm the exact formatter syntax and per-language plural rules in the package docs (**check**).

## Unreal Engine 5

| Feature | How |
|---|---|
| Text type | `FText` for anything player-facing (`FString`/`FName` are not localised) |
| C++ literals | `LOCTEXT("Key", "Source")` with `#define LOCTEXT_NAMESPACE "HUD"`; `NSLOCTEXT("HUD", "Key", "Source")` |
| Blueprints/UMG | Text properties are localisable by default; set keys/namespaces in the details panel |
| String Tables | CSV-backed tables referenced by key; good for shared UI text |
| Gather | Localization Dashboard: gather text from source and assets → export `.po` per culture → import → compile `.locres` |
| Plurals/variables | `FText::Format` with named arguments and the `plural(one=…,other=…)` argument modifier (example in the code below) |
| Switch culture | `UKismetInternationalizationLibrary::SetCurrentCulture("fr", true)` (Blueprint-exposed), or `FInternationalization::Get().SetCurrentCulture(TEXT("fr"))` |
| Fonts | Composite fonts with sub-font families per script range (CJK, Arabic) |
| Packaging | Project Settings → Packaging → Localizations to Package; set the cultures to ship |

Not run — check before use. UE 5.x C++.

```cpp
// HUDText.cpp
#define LOCTEXT_NAMESPACE "HUD"

FText MakeEnemiesLeftText(int32 Count)
{
    FFormatNamedArguments Args;
    Args.Add(TEXT("Count"), FText::AsNumber(Count)); // locale-aware number formatting
    return FText::Format(
        LOCTEXT("EnemiesLeft", "{Count} {Count}|plural(one=enemy,other=enemies) left"),
        Args);
}

#undef LOCTEXT_NAMESPACE
```

The `{Count}|plural(...)` argument modifier selects forms using the culture's plural rules (one/few/many/other), so translators write their own forms in the `.po`. Never build sentences by concatenating `FText` pieces.

## Voice, audio and images

| Asset | Approach |
|---|---|
| Voice-over | Separate audio tables keyed by the same line IDs; subtitles always on by default for non-English audio; lip-sync per language is expensive — consider stylised/no lip-sync |
| UI sounds | Usually language-neutral |
| Images with text | Avoid; if unavoidable (logos, signs), per-locale variants via asset tables / remaps (Godot: Project Settings → Localization → Remaps) |
| Trailers | Subtitled per language; capsule text localised on the store ([[Localising the Store Page and Pricing]]) |
| Fonts per locale | Load the CJK font only for CJK locales to save memory on low-end targets |

## Linguistic QA

| Check | How |
|---|---|
| Truncation/overflow | Screenshot every screen per language (automate with a capture mode that walks menus) |
| Missing glyphs (tofu □) | Render a glyph-coverage test scene with all characters from the table |
| Context errors | Testers play the build; "Save" (verb) vs "Save" (noun) bugs show up only in context |
| Variables | Every `{n}` present in the translation, not translated itself |
| Plurals | Test 0, 1, 2, 5, 21, 101 (Slavic plural rules differ by ending) |
| Line breaks | CJK and Thai have no spaces; check the engine's line-breaking for those scripts |
| Profanity/naming | Player names and chat need filters per region if online |
| Legal text | EULA/privacy in each language where required (EU consumer law expects understandable terms; check counsel) |

Bug report format: language, key, screenshot, current text, suggested text, severity. Keep LQA bugs in the same tracker as other bugs ([[Game Testing and QA]]).

## Steam specifics

| Item | Detail |
|---|---|
| Detect the game language | `SteamApps.GetCurrentGameLanguage()` returns Steam's API language name (`"english"`, `"schinese"`, `"french"`, `"brazilian"`, `"koreana"`, `"latam"`…); map to your locale codes; let the in-game setting override |
| Store languages | Steamworks lets you list Interface / Full Audio / Subtitles per language; only tick what is complete |
| Store page translation | Translate the short description, about section and capsules for each supported language ([[Localising the Store Page and Pricing]]) |
| Depots | Optional per-language depots for large VO; usually one depot with all text is fine |

Steam API language name examples are from Valve's languages list as remembered; check https://partner.steamgames.com/doc/store/localization/languages for the current table.

## Quick reference: the same task in three engines

| Task | Godot 4 | Unity 6 (Localization) | Unreal 5 |
|---|---|---|---|
| Translate a string in code | `tr("key")` | `LocalizationSettings.StringDatabase.GetLocalizedString("Table", "key")` or a `LocalizedString` field | `LOCTEXT("Key", "Source")` / `NSLOCTEXT(...)` |
| Bind a UI label | Set the label text to the key (auto-translate) | `LocalizeStringEvent` component | UMG text property (localisable `FText`) |
| Variables | `tr("key").format({"n": n})` | Smart String `{n}` or `{0}` | `FText::Format` with named args |
| Plurals | `tr_n()` with `.po` | Smart String plural formatter | `plural(one=..,other=..)` modifier on an `FText::Format` argument |
| Switch language | `TranslationServer.set_locale("fr")` | `LocalizationSettings.SelectedLocale = ...` | `SetCurrentCulture("fr")` |
| Pseudo-locale | Project setting `use_pseudolocalization` | Pseudo-Locale asset | Localization Dashboard can generate a test culture (**check** current option name) |
| Export for translators | `.pot`/`.po` (or CSV) | CSV / XLIFF / Google Sheets extensions | `.po` export from the Dashboard |
| Per-locale assets | Project Settings → Localization → Remaps | Asset Tables | Localised assets via the Dashboard |
| Font fallback | `FontFile.fallbacks` / theme | TMP font asset fallback list | Composite font sub-families |

## Checklist before sending text to translators
- [ ] Every player-facing string is in a table (CI literal check passes).
- [ ] Every key has a context comment and, for UI, a max length or "flexible".
- [ ] Variables use names (`{count}`) rather than positions where the format allows.
- [ ] Plural strings use the engine's plural mechanism.
- [ ] A glossary (game terms, character names, "do not translate" list) is attached.
- [ ] Screenshots or a context link exist for UI screens.
- [ ] Pseudo-locale playthrough is clean.
- [ ] Source text is frozen for this wave, with a change log for later edits.

## What great looks like

| Area | Quality bar |
|---|---|
| Coverage | CI fails if any key is missing in a shipped language or any player-facing literal exists outside tables |
| Context | Every key has a comment; translators get screenshots or a context link for UI strings |
| Pseudo-loc | A pseudo-locale build is playable start to finish with no clipped or untranslated text |
| Fonts | Glyph-coverage test passes for every shipped language; no tofu in names, chat or achievements |
| Grammar | Plurals, variables and gender handled by the i18n system, never by concatenation |
| Switching | Language changes at runtime without restart (or the settings screen says a restart is needed) |
| Store | Steam language table matches what's actually in the build; store text translated |

## Worked example: localising Orb Rush (Godot)

[[Build a Small Game Start to Finish in Godot]] made Orb Rush with English text. Steps for EN, FR, DE, PT-BR, ZH-CN and JA:

1. **Audit.** Search scripts for string literals assigned to `text`, `tooltip_text` or used in `print` to the HUD. ~60 strings: menus, HUD, upgrade cards ([[Build a Small Game Start to Finish in Godot]] pick-1-of-3 upgrades), achievements, the announcer barks from [[Dialogue and Narrative Tools]].
2. **Keys.** `menu.play`, `hud.score`, `hud.combo`, `upgrade.magnet.title`, `upgrade.magnet.desc`… Upgrade descriptions use variables: `"Orbs within {r} m fly to you"`.
3. **Format.** gettext `.po` (for plurals and `msgctxt`), one `.pot` generated by Godot's POT Generation, merged into each `.po` with `msgmerge`.
4. **Pseudo-loc.** Turn on pseudolocalisation with expansion; play a run. Found: the combo label clips at 140% length (fixed with `autowrap` off and `clip_text` + shrink-to-fit), and the game-over screen concatenated `"Score: " + str(score)` (moved to `tr("gameover.score").format(...)`).
5. **Fonts.** Main font (Latin + Cyrillic) with fallbacks Noto Sans SC and Noto Sans JP, subset to the characters used in the tables plus 3,500 common hanzi/kanji for player-visible dynamic text. Build size +6 MB (measure your own).
6. **Translators.** Send the `.pot` with context comments, a 20-term glossary (Orb, Combo, Dash, Magnet, Arena) and screenshots. Japanese translator asked to shorten "COMBO x12" — the key got a max-length note.
7. **LQA.** A capture mode (`--capture-locales`) walks main menu → settings → run → upgrade pick → game over and saves PNGs per locale; testers review the PNGs, then play.
8. **Steam.** `SteamApps.GetCurrentGameLanguage()` (via GodotSteam) seeds the first-run locale; the settings menu overrides. Store page lists Interface + Subtitles for all six.

## Second worked example: a CLI that pseudo-localises and checks tables (Python)

A small command-line tool for any engine whose tables export to CSV (Godot CSV, Unity CSV extension, Unreal String Table CSV). It generates a pseudo-locale column and fails CI on missing keys, missing placeholders or over-length strings.

Not run — check before use. Python 3.12+, standard library only.

```python
#!/usr/bin/env python3
"""loccheck.py - pseudo-localise and validate a translation CSV.

CSV format: key,context,max_len,en,fr,de,...
Usage:
  python loccheck.py check strings.csv --langs fr,de,ja
  python loccheck.py pseudo strings.csv --out strings_pseudo.csv
"""
import argparse
import csv
import re
import sys

PLACEHOLDER = re.compile(r"\{[A-Za-z0-9_]+\}")
ACCENTS = str.maketrans("aeiouAEIOUcCnNyY", "àéîõüÀÉÎÕÜçÇñÑýÝ")


def pseudo(text: str, expand: float = 0.35) -> str:
    # Keep placeholders intact, accent the rest, pad to simulate expansion.
    parts, last = [], 0
    for m in PLACEHOLDER.finditer(text):
        parts.append(text[last:m.start()].translate(ACCENTS))
        parts.append(m.group(0))
        last = m.end()
    parts.append(text[last:].translate(ACCENTS))
    body = "".join(parts)
    pad = "~" * max(1, int(len(text) * expand))
    return f"[{body}{pad}]"


def load(path: str) -> list[dict[str, str]]:
    with open(path, newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def check(rows: list[dict[str, str]], langs: list[str]) -> list[str]:
    problems: list[str] = []
    seen: set[str] = set()
    for row in rows:
        key = row.get("key", "").strip()
        if not key:
            problems.append("row without key")
            continue
        if key in seen:
            problems.append(f"{key}: duplicate key")
        seen.add(key)
        source = row.get("en", "")
        if not row.get("context", "").strip():
            problems.append(f"{key}: missing context note")
        src_ph = sorted(PLACEHOLDER.findall(source))
        max_len = int(row["max_len"]) if row.get("max_len", "").isdigit() else None
        for lang in langs:
            text = row.get(lang, "")
            if not text.strip():
                problems.append(f"{key} [{lang}]: missing translation")
                continue
            if sorted(PLACEHOLDER.findall(text)) != src_ph:
                problems.append(f"{key} [{lang}]: placeholders {PLACEHOLDER.findall(text)} != {src_ph}")
            if max_len and len(text) > max_len:
                problems.append(f"{key} [{lang}]: {len(text)} chars > max {max_len}")
    return problems


def main() -> int:
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("check")
    c.add_argument("csv")
    c.add_argument("--langs", required=True)
    p = sub.add_parser("pseudo")
    p.add_argument("csv")
    p.add_argument("--out", required=True)
    args = ap.parse_args()

    rows = load(args.csv)
    if args.cmd == "check":
        problems = check(rows, [l.strip() for l in args.langs.split(",") if l.strip()])
        for line in problems:
            print(line)
        print(f"{len(problems)} problem(s) in {len(rows)} keys")
        return 1 if problems else 0

    fieldnames = list(rows[0].keys()) + ["pseudo"] if rows else ["key", "pseudo"]
    with open(args.out, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        for row in rows:
            row["pseudo"] = pseudo(row.get("en", ""))
            w.writerow(row)
    print(f"wrote {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

Run `check` in CI on every push (GitHub Actions step: `python tools/loccheck.py check loc/strings.csv --langs fr,de,es,pt_BR,zh_CN,ja`). Add the `pseudo` column as a locale in your engine to play the pseudo build. The same script works for a web app or mobile app whose strings export to CSV.

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| `"Score: " + str(score)` in UI code | Word order differs by language | `tr("key").format({...})` / Smart Strings / `FText::Format` |
| `if n == 1: "enemy" else "enemies"` | Russian, Polish, Arabic have 3–6 plural forms; Japanese has 1 | Engine plural support |
| Using English text as the key | Changing English typo breaks every translation | Stable semantic keys |
| One Latin font | Chinese/Japanese show tofu | Fallback fonts per script |
| Translating keys in `Label.text` but setting text from code later | Code-set text isn't auto-translated | Call `tr()` in code; refresh on locale change |
| `FString` for UI text in Unreal | Not gathered or localised | `FText` with `LOCTEXT` |
| Mapping Steam `"schinese"` to `"zh"` | Simplified vs Traditional mix-up | Map explicitly: `schinese → zh_CN`, `tchinese → zh_TW` |
| Locale-dependent parsing of save files | `float("1,5")` crashes in French locale | Saves use invariant culture ([[Save Systems and Settings Menus]]) |
| Sending translators a raw CSV with no context | Wrong word choices everywhere | Context, max length, screenshots, glossary |

## FAQ

**Q: CSV or PO?**
CSV is easy to edit in spreadsheets and fine for UI with no plurals. PO (gettext) supports plurals, context and translator comments and is understood by every CAT tool. For games with counted items or enemies, use PO (Godot/Unreal) or the Unity package's own tables.

**Q: Machine translation for launch?**
Acceptable for low-stakes item names in a small game if a native speaker reviews it; risky for story and humour. Some players review-bomb bad translations; a "community-improved" label and an easy feedback path help.

**Q: Do I need to localise achievements?**
Yes if the language is listed; Steam achievements have per-language names/descriptions in Steamworks.

**Q: How do I handle player names in other scripts?**
Your font fallbacks must cover what players can type. For online games, don't restrict to Latin unless you have a reason; do filter and normalise ([[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]).

**Q: When is "string freeze"?**
Typically 2–4 weeks before release candidate for each language wave, leaving time for translation of late changes and LQA. Track new/changed keys after freeze explicitly.

**Q: Right-to-left?**
Mirror layouts (Godot `layout_direction`, Unity/TMP RTL support or plugins, Unreal's `FlowDirection`), keep numbers and Latin names in LTR runs, and test with a native reader. Budget it as a feature, not a translation.

## Pitfalls
- **Late localisation.** The longer you wait, the more literals, concatenations and baked-text images you must find.
- **Width-fixed UI.** Design labels with auto-size/shrink rules and 30–40% slack ([[Game UI Implementation in Engines]]).
- **Hidden strings.** Error messages, controller disconnect dialogs, save-slot dates, credits and platform-required texts get forgotten.
- **Fonts in exports.** Godot/Unity may strip unused font data or not include fallback fonts if they're not referenced by a theme or asset table.
- **Updating translations in patches.** Track source-text hashes so changed English lines get re-translated, not just new keys.
- **Culture-sensitive content.** Symbols, gestures, colours and maps can be sensitive in some regions; China has content review rules for official publishing (not the same as listing on Steam) — **check** if targeting a local release.

## Unverified / changes fast
- Unity Localization package: 1.5.13 listed in Unity 6.6 package docs; registry metadata showed up to 1.5.11 (search 2026-12-01). Check Package Manager.
- Godot runtime pseudolocalisation property name and POT Generation location in 4.7 — from Godot 4 docs as remembered.
- Steam language API names table — from memory of Valve's page; check before mapping.
- Translation rates and language-share numbers — **unverified**; use your own wishlist data and quotes.
- Unreal plural syntax is documented for UE 4.x/5.x; check the current Text Localization docs.

## Real-world references
- Store-side localisation and regional pricing: [[Localising the Store Page and Pricing]].
- Layout rules for long text and RTL: [[Localisation Layout - RTL and Text Expansion]].
- Tools for translation management: [[Localisation and Translation Tools]].
- Planning localisation as a roadmap item: [[Localisation Planning as a Roadmap Item]].
- Cultural motivation differences: [[Localisation and Cultural Differences in Motivation]].

## Sources
- Unity Localization package docs: https://docs.unity3d.com/Packages/com.unity.localization@1.5/manual/index.html and Unity 6.6 package list (search result 2026-12-01: 1.5.13 listed)
- Godot docs, Internationalizing games: https://docs.godotengine.org/en/stable/tutorials/i18n/internationalizing_games.html (from knowledge)
- Godot docs, Localization using gettext: https://docs.godotengine.org/en/stable/tutorials/i18n/localization_using_gettext.html (from knowledge)
- Unreal Engine docs, Localization overview and Text Formatting: https://dev.epicgames.com/documentation/en-us/unreal-engine/localization-overview-for-unreal-engine (from knowledge)
- Steamworks, Languages supported on Steam: https://partner.steamgames.com/doc/store/localization/languages (from knowledge, not fetched 2026-12-01)
- Unicode CLDR plural rules: https://cldr.unicode.org/index/cldr-spec/plural-rules (from knowledge)

## Related
- [[Dialogue and Narrative Tools]] · [[Game UI Implementation in Engines]] · [[Save Systems and Settings Menus]]
- [[Localisation of Roblox Games]] · [[Localisation for Desktop Apps]] · [[Localisation Layout - RTL and Text Expansion]]
- [[Publishing Indie Games]] · [[Marketing an Indie Game]] · [[Localising the Store Page and Pricing]]
- [[Modding Support and Steam Workshop in Your Own Game]] · [[Game Testing and QA]]
- [[Game Engines & Gamedev MOC]]
