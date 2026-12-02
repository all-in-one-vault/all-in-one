---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-dev, mobile, accessibility, a11y, localisation, i18n, rtl]
source: claude-chat
cssclasses: [sec-appdev]
type: walkthrough
summary: "Hands-on accessibility and localisation for Expo/React Native and Flutter: screen-reader props and Semantics, dynamic type and font scaling, reduce motion, touch targets, automated a11y checks, i18next + expo-localization, Flutter gen-l10n with ARB plurals, RTL layouts, per-app language and store listing translation."
use-when: ["making an Expo or Flutter app work with VoiceOver and TalkBack", "supporting large text sizes without broken layouts", "adding translations and plurals to a mobile app", "supporting Arabic or Hebrew right-to-left layouts", "adding automated accessibility checks to tests", "preparing a localised App Store and Play listing"]
stack: [expo, react-native, flutter, i18next, react-i18next, expo-localization, flutter_localizations, intl, gen-l10n, voiceover, talkback]
level: intermediate
---

# Mobile Accessibility and Localisation for Expo and Flutter

> [!summary] TL;DR
> - **Accessibility in four moves:** label every icon-only control, give every tappable thing a role and a 44 pt (iOS) / 48 dp (Android) target, let text scale to at least 200% without clipping, and respect reduce-motion. Then do a 15-minute VoiceOver + TalkBack pass per release.
> - **Expo/RN:** `accessibilityLabel`/`aria-label`, `accessibilityRole`/`role`, `accessibilityState`, `AccessibilityInfo`, `maxFontSizeMultiplier` only where layout truly can't grow. **Flutter:** `Semantics`, `semanticLabel`, `MergeSemantics`, `MediaQuery.textScalerOf`, and the built-in `meetsGuideline(...)` checks in widget tests.
> - **Localisation stack:** Expo → `expo-localization` + `i18next`/`react-i18next` with JSON v4 plural keys and `Intl` formatters. Flutter → `flutter_localizations` + `intl` + `gen-l10n` (ARB files, ICU plurals, typed `AppLocalizations`).
> - **RTL:** use start/end, never left/right (`marginStart`, `EdgeInsetsDirectional`), flip directional icons, test with a pseudo-RTL locale. RN needs an app reload after `I18nManager.forceRTL`.
> - **Ship translations in the store too:** localise the app name, subtitle, screenshots and permission strings (`NSCameraUsageDescription` etc.). The EU **European Accessibility Act** applies to many consumer apps from 2025-06-28; UK apps still fall under the Equality Act 2010.

## Use this note when
- You are making an Expo or Flutter app accessible, or adding a second language.
- **Read instead:** [[Accessibility Checklist]] for the cross-platform checklist (desktop, web, games); [[Web Accessibility WCAG 2.2 AA]] for web; [[Localisation for Desktop Apps]] for .NET/WPF resource files; [[Mobile Layout and Navigation]] for layout patterns; [[App Store Optimisation]] for which store fields to translate first; [[Mobile Testing in Depth]] for running these checks in CI.

## Part 1: accessibility

### What screen readers need

| Need | Expo / React Native | Flutter |
|---|---|---|
| A name for icon-only controls | `accessibilityLabel="Delete loadout"` (or `aria-label`) | `IconButton(tooltip: 'Delete loadout')` or `Semantics(label: ...)`; `Icon(..., semanticLabel: ...)` |
| What it is | `accessibilityRole="button"` (or `role="button"`) | `Semantics(button: true)`; Material buttons set this for you |
| State | `accessibilityState={{ selected, checked, disabled, expanded }}` | `Semantics(selected:, checked:, enabled:, toggled:, expanded:)` |
| Extra hint | `accessibilityHint="Removes it from all devices"` | `Semantics(hint: ...)` |
| Group a card into one stop | `accessible` on the container | `MergeSemantics` |
| Hide decoration | `accessibilityElementsHidden` (iOS) + `importantForAccessibility="no-hide-descendants"` (Android), or `aria-hidden` | `ExcludeSemantics`, `Image(excludeFromSemantics: true)` |
| Announce a change | `AccessibilityInfo.announceForAccessibility("Saved")`; `accessibilityLiveRegion="polite"` (Android) | `SemanticsService.announce(...)` (check for newer replacement API in Flutter 3.50, **unverified**); `Semantics(liveRegion: true)` |
| Custom actions (swipe-to-delete alternative) | `accessibilityActions` + `onAccessibilityAction` | `Semantics(customSemanticsActions: {...})` |
| Modal focus trap | `accessibilityViewIsModal` (iOS) on the modal root | Flutter routes/dialogs block background semantics by default |
| Headings (rotor navigation) | `accessibilityRole="header"` | `Semantics(header: true)` |
| Test ID (not read aloud) | `testID` | `Semantics(identifier: ...)` |

Everything that's swipe-only (swipe to delete, long-press menus, drag to reorder) needs a **visible or custom-action alternative**.

### Code: an accessible icon button and list row (Expo)

Not run — check before use.
```tsx
// src/ui/IconButton.tsx
import { Pressable, StyleSheet, type PressableProps } from "react-native";
import { Ionicons } from "@expo/vector-icons";

type Props = PressableProps & {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;          // required: no unlabeled icon buttons
  hint?: string;
  selected?: boolean;
};

export function IconButton({ icon, label, hint, selected, disabled, ...rest }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled, selected: !!selected }}
      hitSlop={8}
      disabled={disabled}
      style={({ pressed }) => [styles.target, pressed && { opacity: 0.6 }]}
      {...rest}
    >
      <Ionicons name={icon} size={24} accessibilityElementsHidden importantForAccessibility="no" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { minWidth: 48, minHeight: 48, alignItems: "center", justifyContent: "center" },
});
```

Not run — check before use.
```tsx
// A list row read as one sentence, with a custom action instead of swipe-only delete
import { View, Text } from "react-native";
import { useTranslation } from "react-i18next";

export function LoadoutRow({ item, onOpen, onDelete }: { item: Loadout; onOpen(): void; onDelete(): void }) {
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={t("loadout.rowLabel", { name: item.name, game: item.game, count: item.items.length })}
      accessibilityActions={[{ name: "activate" }, { name: "delete", label: t("common.delete") }]}
      onAccessibilityAction={(e) => (e.nativeEvent.actionName === "delete" ? onDelete() : onOpen())}
    >
      <Text>{item.name}</Text>
      <Text>{item.game}</Text>
    </View>
  );
}
```

### Code: the same in Flutter

Not run — check before use. (After the Flutter 3.50 migration, Material widgets come from the `material_ui` package; the import below is the pre-migration path.)
```dart
// lib/shared/widgets/loadout_tile.dart
import 'package:flutter/material.dart';
import 'package:loadoutpal/l10n/app_localizations.dart';

class LoadoutTile extends StatelessWidget {
  const LoadoutTile({super.key, required this.loadout, required this.onOpen, required this.onDelete});
  final Loadout loadout;
  final VoidCallback onOpen;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Semantics(
      customSemanticsActions: {
        CustomSemanticsAction(label: l.delete): onDelete,
      },
      child: MergeSemantics(
        child: ListTile(
          minTileHeight: 56,
          title: Text(loadout.name),
          subtitle: Text(l.loadoutItems(loadout.items.length)),     // ICU plural from ARB
          onTap: onOpen,
          trailing: IconButton(
            icon: const Icon(Icons.delete_outline),
            tooltip: l.delete,                                       // tooltip doubles as the label
            onPressed: onDelete,
          ),
        ),
      ),
    );
  }
}
```

### Text scaling (dynamic type)

- iOS Dynamic Type goes up to about 310% with accessibility sizes; Android 14+ allows up to 200% with **non-linear** scaling (large text grows less than small text).
- **RN:** text scales by default. Read `useWindowDimensions().fontScale` to switch layouts (stack horizontally at ≤ 1.3, vertically above). Use `maxFontSizeMultiplier={1.5}` only on fixed chrome like tab labels, never on body text. Avoid fixed `height` on anything containing text; use `minHeight`.
- **Flutter:** `MediaQuery.textScalerOf(context)` returns a `TextScaler` (it replaced `textScaleFactor` in Flutter 3.16). Clamp only where needed with `TextScaler.clamp(maxScaleFactor: 1.5)` in a local `MediaQuery`. Wrap rows that might overflow in `Wrap` or switch to `Column` based on `textScaler.scale(16) > 24`.

Not run — check before use.
```tsx
// RN: responsive row that stacks at large text sizes
import { useWindowDimensions, View } from "react-native";
export function StatRow({ children }: { children: React.ReactNode }) {
  const { fontScale } = useWindowDimensions();
  return <View style={{ flexDirection: fontScale > 1.3 ? "column" : "row", gap: 12 }}>{children}</View>;
}
```

Not run — check before use.
```dart
// Flutter: same idea
class StatRow extends StatelessWidget {
  const StatRow({super.key, required this.children});
  final List<Widget> children;
  @override
  Widget build(BuildContext context) {
    final big = MediaQuery.textScalerOf(context).scale(16) > 21;   // ~1.3x
    return big
        ? Column(crossAxisAlignment: CrossAxisAlignment.start, spacing: 12, children: children)
        : Row(spacing: 12, children: children);
  }
}
```

### Motion, colour and contrast
- **Reduce motion:** RN `AccessibilityInfo.isReduceMotionEnabled()` plus the `reduceMotionChanged` event, or Reanimated's `useReducedMotion()`. Flutter `MediaQuery.disableAnimationsOf(context)`. Replace slides and parallax with fades or nothing.
- **Bold text / high contrast:** RN `AccessibilityInfo.isBoldTextEnabled()` (iOS); Flutter `MediaQuery.boldTextOf(context)` and `highContrastOf`.
- **Contrast:** 4.5:1 for body text, 3:1 for large text and UI component edges. Check both light and dark themes; neon-on-black accents often fail at small sizes (see [[Dark Mode, Glass and Neon Styles Done Right]]).
- **Never colour alone:** pair red/green status with an icon or word.

### Automated checks

Flutter ships guideline matchers; run them on key screens:

Not run — check before use.
```dart
// test/a11y_test.dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('paywall meets basic a11y guidelines', (tester) async {
    final handle = tester.ensureSemantics();
    await tester.pumpWidget(testApp(const PaywallScreen()));
    await expectLater(tester, meetsGuideline(androidTapTargetGuideline));   // 48x48
    await expectLater(tester, meetsGuideline(iOSTapTargetGuideline));       // 44x44
    await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
    await expectLater(tester, meetsGuideline(textContrastGuideline));
    handle.dispose();
  });
}
```

For RN, React Native Testing Library queries by role and label (`getByRole("button", { name: "Save loadout" })`) act as accessibility tests: if a test can't find it by role and name, VoiceOver users can't either. Add `eslint-plugin-react-native-a11y` for lint-time checks (community plugin; check it supports your RN version). On devices: Xcode **Accessibility Inspector** (audit button) and Google's **Accessibility Scanner** app on Android.

### The 15-minute manual pass (each release)
1. VoiceOver (iOS: triple-click side button shortcut) through onboarding → core loop → paywall → settings. Every stop has a sensible name, role and order.
2. TalkBack on Android, same path. Check custom actions appear in the actions menu.
3. Largest text size: nothing clipped, nothing overlapping, all buttons reachable.
4. Reduce motion on; dark mode; bold text.
5. Switch Control / keyboard (iPad, Android with keyboard): focus visible and reachable.

### Legal context (not legal advice)
- **EU European Accessibility Act (EAA):** applies from 2025-06-28 to products and services like e-commerce, banking, e-books, transport and electronic communications sold to EU consumers; references EN 301 549 (≈ WCAG 2.1 AA). Microenterprises (fewer than 10 staff and under €2M turnover/balance sheet) are exempt for services. A general utility app may be out of scope, but an app that sells things in-app to EU consumers may be in scope (**check with the official text**).
- **UK:** the EAA doesn't apply; the Equality Act 2010 requires reasonable adjustments; public-sector apps have stricter regulations.
- Apple's **Accessibility Nutrition Labels** on App Store product pages let you declare supported features (VoiceOver, larger text, sufficient contrast…); claim only what you've tested.

## Part 2: localisation

### What to localise, in order
1. **Store listing** (name, subtitle/short description, keywords, screenshots) for the top 3–5 markets by your analytics or keyword research.
2. **In-app UI strings**, including errors, empty states, notifications and paywall copy.
3. **System strings:** iOS permission descriptions (`NSCameraUsageDescription`…), app display name; Android `app_name`.
4. **Formats:** dates, numbers, currencies, units, plural and gender rules. Prices come from the store already localised; never format store prices yourself.
5. **Legal pages** and support replies for the biggest market.

Plan for **30–40% text expansion** (German, Finnish), much longer words, and scripts with taller glyphs (Thai, Hindi).

### Expo / React Native: i18next + expo-localization

Not run — check before use.
```sh
npx expo install expo-localization
npm i i18next react-i18next
```

Not run — check before use.
```ts
// src/i18n/index.ts
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { getLocales } from "expo-localization";
import en from "./locales/en.json";
import de from "./locales/de.json";
import ar from "./locales/ar.json";

export const resources = { en: { translation: en }, de: { translation: de }, ar: { translation: ar } } as const;
const supported = Object.keys(resources);
const device = getLocales()[0]?.languageCode ?? "en";

i18n.use(initReactI18next).init({
  resources,
  lng: supported.includes(device) ? device : "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },   // React already escapes
  returnNull: false,
});

export default i18n;

// Formatters that follow the user's region, not just language
const region = getLocales()[0]?.languageTag ?? "en-GB";
export const fmtDate = (d: Date) => new Intl.DateTimeFormat(region, { dateStyle: "medium" }).format(d);
export const fmtNumber = (n: number) => new Intl.NumberFormat(region).format(n);
```

Not run — check before use.
```json
// src/i18n/locales/en.json  (i18next JSON v4: plural suffixes use Intl.PluralRules categories)
{
  "loadout": {
    "items_one": "{{count}} item",
    "items_other": "{{count}} items",
    "rowLabel": "{{name}}, {{game}}, {{count}} items",
    "empty": "No loadouts yet. Tap New to make your first one."
  },
  "common": { "delete": "Delete", "save": "Save" },
  "paywall": { "headline": "Plan every raid, on every device" }
}
```

Arabic has six plural categories (`_zero`, `_one`, `_two`, `_few`, `_many`, `_other`); i18next picks the right one via `Intl.PluralRules`, which Hermes supports. Use `t("loadout.items", { count })`.

App name and permission strings per language go in the Expo config:

Not run — check before use.
```ts
// app.config.ts (excerpt)
export default {
  // ...
  locales: {
    de: "./src/i18n/native/de.json",   // { "CFBundleDisplayName": "LoadoutPal", "NSCameraUsageDescription": "..." }
    ar: "./src/i18n/native/ar.json",
  },
  ios: { infoPlist: { CFBundleAllowMixedLocalizations: true } },
  plugins: [
    ["expo-localization", { supportsRTL: true }],   // allows RTL; since SDK 58 it no longer forces RTL from the device locale
  ],
};
```

Per-app language: iOS shows a language picker in the app's Settings page when the app declares several localisations; Android 13+ needs a `localeConfig` (check whether the `expo-localization` plugin generates it for SDK 58, **unverified**). If the user changes language inside the app, call `i18n.changeLanguage()` and persist the choice.

### Flutter: gen-l10n with ARB files

Not run — check before use.
```yaml
# pubspec.yaml (excerpt)
dependencies:
  flutter_localizations:
    sdk: flutter
  intl: any          # pinned by flutter_localizations; let pub resolve it
flutter:
  generate: true
```

Not run — check before use.
```yaml
# l10n.yaml
arb-dir: lib/l10n
template-arb-file: app_en.arb
output-localization-file: app_localizations.dart
output-dir: lib/l10n          # generate into source; the old synthetic flutter_gen package is deprecated
nullable-getter: false
```

Not run — check before use.
```json
// lib/l10n/app_en.arb
{
  "@@locale": "en",
  "appTitle": "LoadoutPal",
  "delete": "Delete",
  "loadoutItems": "{count, plural, =0{No items} =1{1 item} other{{count} items}}",
  "@loadoutItems": { "placeholders": { "count": { "type": "int" } } },
  "lastSynced": "Last synced {when}",
  "@lastSynced": { "placeholders": { "when": { "type": "DateTime", "format": "yMMMd" } } }
}
```

Not run — check before use.
```dart
// lib/app.dart (excerpt)
MaterialApp.router(
  routerConfig: router,
  onGenerateTitle: (ctx) => AppLocalizations.of(ctx).appTitle,
  localizationsDelegates: AppLocalizations.localizationsDelegates,   // includes Material/Cupertino/Widgets delegates
  supportedLocales: AppLocalizations.supportedLocales,
  locale: ref.watch(localeOverrideProvider),                         // null = follow the device
);
```

Run `flutter gen-l10n` (or just `flutter run`; generation happens automatically). On iOS also list the languages in `ios/Runner/Info.plist` under `CFBundleLocalizations`, or iOS won't offer them. Alternatives: `slang` (type-safe, JSON/YAML) and `easy_localization` (runtime JSON, simpler, less type safety).

Formatting: `DateFormat.yMMMd(locale).format(d)` and `NumberFormat.decimalPattern(locale)` from `intl`. Use `NumberFormat.simpleCurrency` only for your own server prices; for store prices show the store's formatted string.

### Right-to-left (Arabic, Hebrew, Persian, Urdu)

| Concern | Expo / RN | Flutter |
|---|---|---|
| Turn RTL on | `I18nManager.allowRTL(true)`; switching direction at runtime needs `I18nManager.forceRTL(bool)` then a reload (`Updates.reloadAsync()`). **Expo SDK 58:** the `expo-localization` plugin's `supportsRTL` no longer forces RTL from the device locale, so set direction explicitly for RTL languages (changelog, checked 2026-12-01) | Automatic from locale via `Directionality` |
| Spacing | `marginStart`/`marginEnd`, `paddingStart`, `start`/`end` positions | `EdgeInsetsDirectional`, `AlignmentDirectional`, `PositionedDirectional` |
| Row order | `flexDirection: "row"` flips automatically under RTL | `Row` follows `Directionality` |
| Icons | Flip back/forward/arrow icons with `transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }]` | `Icon(..., )` with `matchTextDirection: true` on directional icons |
| Don't flip | Media play buttons, clocks, logos, charts' time axes (usually), phone numbers | Same |
| Mixed text | Wrap Latin names inside RTL text with Unicode isolates (U+2068 … U+2069) | `Bidi` helpers in `intl`, or the same isolates |

**Test:** Android developer options → "Force RTL layout direction"; iOS scheme → Application Language → "Right-to-Left Pseudolanguage". Flutter: wrap a test in `Directionality(textDirection: TextDirection.rtl, ...)`.

### Translation workflow for a solo dev
1. Keys by screen and meaning (`paywall.headline`), never by English text.
2. Keep English as the source; add a short **context comment** per key (`@key` description in ARB; a separate `en.context.json` or a TMS field for i18next).
3. Draft translations with an LLM given the context and a glossary (product name, "loadout", "Pro" stay untranslated), then have a native speaker review paywall, onboarding and store listing at minimum (see [[Building with AI]]).
4. Use a TMS when you pass 3 languages: Crowdin, Lokalise, Tolgee or Weblate (self-hostable). They sync JSON/ARB via GitHub.
5. CI check: every key present in every locale, no unused keys, placeholders match (`i18next-parser`, or the `untranslated-messages-file` option in `l10n.yaml`).
6. **Pseudo-localise** in dev (`[!!! Ŝàvé ļóàðóûţ !!!]`) to find hard-coded strings and clipping before paying translators.

## Decision guide

| If… | Then… |
|---|---|
| English-only for now | Still route every string through `t()` / `AppLocalizations` from day 1; retrofitting costs 10× more |
| First extra languages | Pick by store data: for an English-language app a common order is German, French, Spanish, Brazilian Portuguese, Japanese (**check your analytics**) |
| Arabic/Hebrew planned | Use start/end everywhere now, even before RTL ships |
| Need plurals/gender | ICU in ARB (Flutter) or i18next plural suffixes + context (RN) |
| Paid gaming audience | Localise store listing first; it moves installs more than in-app strings |
| Selling to EU consumers in-app | Read the EAA scope and aim for WCAG 2.1 AA (EN 301 549) |

## Worked example

**App:** an example Expo workout logger ("RepLog"). Its core controls are an **intensity slider** and a grid of colour-coded workout cards (one colour per muscle group), both risky for screen-reader and colour-blind users. Target for this release: VoiceOver/TalkBack usable end to end, 200% text, and German as the first extra language.

**Step 1 — make the slider adjustable, not just draggable.** A custom slider built from `Pressable` and gestures is invisible to screen readers. Give it the `adjustable` role and increment/decrement actions so a swipe up/down changes the value by 5.

Not run — check before use.

```tsx
// src/ui/IntensitySlider.tsx
import { View } from "react-native";
import { useTranslation } from "react-i18next";

export function IntensitySlider({ value, onChange }: { value: number; onChange(v: number): void }) {
  const { t } = useTranslation();
  const clamp = (v: number) => Math.max(0, Math.min(100, v));
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={t("workout.intensity")}                // "Intensity" / "Intensität"
      accessibilityValue={{ min: 0, max: 100, now: value, text: t("workout.percent", { value }) }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === "increment") onChange(clamp(value + 5));
        if (e.nativeEvent.actionName === "decrement") onChange(clamp(value - 5));
      }}
      style={{ minHeight: 48, justifyContent: "center" }}
    >
      {/* visual track + thumb drawn here, hidden from accessibility */}
    </View>
  );
}
```

**Step 2 — don't rely on colour.** Each workout card shows its muscle-group colour *and* a text summary ("Legs, 5 exercises, about 45 min"). The card's `accessibilityLabel` is the name plus that summary. Start buttons say what they do: "Start Leg day workout".

**Step 3 — announce results.** After a set is saved, call `AccessibilityInfo.announceForAccessibility(t("workout.setSaved", { set }))` so a VoiceOver user knows it worked without hunting for a toast.

**Step 4 — large text.** At 200%, the 2-column workout grid becomes 1 column using `useWindowDimensions().fontScale > 1.3`; the slider's value label moves under the slider instead of beside it.

**Step 5 — German.** Add `de.json` with keys for every string, the plural `workouts_one` / `workouts_other`, and native strings (`NSMotionUsageDescription`, `NSHealthShareUsageDescription`) in `src/i18n/native/de.json`. Check expansion: "Start workout" becomes "Training starten" and "Save set" becomes "Satz speichern"; longer phrases often double, so buttons must wrap or grow.

Not run — check before use.

```json
// src/i18n/native/de.json
{
  "CFBundleDisplayName": "RepLog",
  "NSMotionUsageDescription": "RepLog nutzt Bewegungsdaten, um deine Wiederholungen zu zählen.",
  "NSHealthShareUsageDescription": "RepLog liest deine Trainings aus Apple Health, damit dein Verlauf vollständig ist."
}
```

(German strings drafted for illustration; have a native speaker review before shipping.)

**Step 6 — store listing.** Translate Play title, short description and the first 3 screenshot captions for German before translating help pages; check German keywords separately rather than translating English ones.

**Step 7 — verify.** One Maestro flow run with TalkBack off but using accessibility labels as selectors (`tapOn: "Start Leg day workout"`), the 15-minute manual pass above, and the Android Accessibility Scanner on the workout grid.

## What great looks like (accessibility and localisation acceptance bar)

- [ ] **Core loop, paywall and settings** can be completed with VoiceOver and TalkBack alone, with a logical reading order and no unlabeled stops (recorded once per release as a short screen recording).
- [ ] **Largest accessibility text size** (iOS AX5, Android 200%): nothing clipped, nothing overlapping, horizontal layouts stack, buttons remain reachable without horizontal scrolling.
- [ ] **Touch targets** ≥ 44×44 pt (iOS) and 48×48 dp (Android) including `hitSlop`; spacing so adjacent targets aren't mis-tapped.
- [ ] **Contrast** ≥ 4.5:1 for body text and ≥ 3:1 for large text and control boundaries, in light, dark and over glass/blur surfaces; **Reduce Transparency** replaces blur with solid fills.
- [ ] **Motion:** Reduce Motion disables parallax, large slides and auto-playing animation; no flashing more than 3 times per second.
- [ ] **No information by colour alone**; charts have text summaries; images that carry meaning have descriptions.
- [ ] **Media:** videos have captions; audio-only content has a transcript.
- [ ] **Voice Control / Switch Control / keyboard** can reach every control; visible labels match accessibility labels so "Tap Save" works.
- [ ] **Every user-visible string is externalised**; pseudo-localisation shows no hard-coded text and no clipping at +40% length.
- [ ] **Dates, numbers, units, plurals and names** use locale-aware APIs; store prices come from the store.
- [ ] **RTL** layout mirrors correctly with directional icons flipped; numbers and Latin names render correctly inside RTL text.
- [ ] **Store listing, permission strings and notifications** are localised for every shipped language.

Look and feel reference: [[Sleek Mobile App UI References]] shows how polished apps keep contrast and hierarchy while using glass, gradients and large type; [[Dark Mode, Glass and Neon Styles Done Right]] covers the contrast traps.

## Native SwiftUI and Compose equivalents

| Need | SwiftUI | Jetpack Compose |
|---|---|---|
| Label | `.accessibilityLabel("Delete loadout")` | `Modifier.semantics { contentDescription = "Delete loadout" }`; `Icon(contentDescription = ...)` |
| Combine children | `.accessibilityElement(children: .combine)` | `Modifier.semantics(mergeDescendants = true) {}` / `clearAndSetSemantics` |
| Custom action | `.accessibilityAction(named: "Delete") { delete() }` | `customActions = listOf(CustomAccessibilityAction("Delete") { delete(); true })` |
| Adjustable value | `.accessibilityAdjustableAction { dir in ... }` | `Modifier.semantics { progressBarRangeInfo = ...; setProgress { ... } }` or `Slider` |
| Heading | `.accessibilityAddTraits(.isHeader)` | `Modifier.semantics { heading() }` |
| Dynamic type | Built in with text styles (`.font(.body)`); `@Environment(\.dynamicTypeSize)` for layout switches; `ViewThatFits` | `sp` units scale; check `LocalDensity.current.fontScale` |
| Reduce motion | `@Environment(\.accessibilityReduceMotion)` | `Settings.Global.ANIMATOR_DURATION_SCALE` / `LocalAccessibilityManager`; check animator scale |
| Reduce transparency | `@Environment(\.accessibilityReduceTransparency)` | No direct equivalent; respect high-contrast text setting |
| Strings | String Catalogs (`Localizable.xcstrings`) with plural variants | `strings.xml`, `pluralStringResource(R.plurals.items, count, count)` |
| Per-app language | Automatic in Settings when localisations exist | `locales_config.xml` + `android:localeConfig`; `AppCompatDelegate.setApplicationLocales` |

Not run — check before use.

```swift
// SwiftUI: a stat card read as one sentence, stacking at accessibility sizes
struct StatCard: View {
    let title: String; let value: String; let trend: String
    @Environment(\.dynamicTypeSize) private var size
    var body: some View {
        let layout = size.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading)) : AnyLayout(HStackLayout())
        layout {
            Text(title).font(.subheadline).foregroundStyle(.secondary)
            Spacer(minLength: 8)
            Text(value).font(.title2.bold())
            Image(systemName: trend == "up" ? "arrow.up.right" : "arrow.down.right")
                .accessibilityHidden(true)
        }
        .padding()
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(title), \(value), trending \(trend)")
    }
}
```

```kotlin
// Compose: toggle row that is one stop with a state description
@Composable
fun ReminderRow(enabled: Boolean, onToggle: (Boolean) -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = 56.dp)
            .toggleable(value = enabled, role = Role.Switch, onValueChange = onToggle)
            .padding(horizontal = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(stringResource(R.string.daily_reminder), Modifier.weight(1f))
        Switch(checked = enabled, onCheckedChange = null) // row handles the toggle; avoids two focus stops
    }
}
```

## Accessible charts, games and custom canvases

- **Charts:** give the chart container a summary label ("Bench press, last 8 weeks, up from 60 to 72 kilograms") and offer a data table or list view. Swift Charts supports audio graphs via `accessibilityChartDescriptor`; elsewhere provide the text summary ([[Data Visualisation and Chart Design]]).
- **Games and canvases** (Flutter `CustomPaint`, Skia, game engines) have no semantics by default. Expose key UI (menus, HUD values) through semantics nodes or native overlays, offer colour-blind palettes, adjustable timing, remappable or simplified controls, and subtitles. See [[Game Input and Readability]].
- **Haptics as information:** pair haptic feedback with a visible or spoken change; some users have haptics off.

## Second worked example — an accessible mobile puzzle game (Flutter)

**Game:** an example Flutter match-3 style puzzle game. Board drawn with `CustomPaint`, timer-based levels, colour-coded tiles.

| Barrier | Fix |
|---|---|
| Tiles differ only by colour | Each tile type has a distinct shape and an optional pattern overlay; a colour-blind palette setting (deuteranopia, protanopia, tritanopia presets) |
| Board invisible to screen readers | A `Semantics` grid overlay: each cell is a node labelled "Row 3, column 5, blue star"; double-tap selects, custom actions "Swap left/right/up/down" |
| Timed levels | "Relaxed mode" setting removes timers or extends them ×3 (WCAG timing adjustable) |
| Small targets on phones | Minimum 48 dp cells; zoomable board on small screens |
| Effects and flashes | Reduce Motion lowers particle count and removes screen shake; never flash > 3 times/second |
| Audio cues | Every sound cue has a visual equivalent; subtitles for any voiced lines |
| Menus | Standard Material widgets, so semantics come for free; tested with `meetsGuideline` matchers |
| Localisation | Level names and tutorials in ARB files; numbers via `NumberFormat`; tutorial images contain no text |

The store listing then can truthfully declare features in Apple's Accessibility Nutrition Labels and mention "colour-blind modes" in the description, which also helps discovery.

## Common AI mistakes on accessibility and localisation

| Mistake | Fix |
|---|---|
| `accessibilityLabel` that repeats the role ("Save button") | Label "Save"; the role adds "button" |
| `allowFontScaling={false}` / clamped `textScaler` app-wide | Fix layouts; clamp only fixed chrome |
| Fixed `height` on text rows | `minHeight` / intrinsic sizing |
| Hard-coded English in `Alert.alert`, toasts and notifications | Route every string through `t()` / `AppLocalizations` |
| String concatenation for sentences | One key with placeholders and plurals |
| `marginLeft` / `EdgeInsets.only(left:)` everywhere | Start/end and directional insets |
| Translating with an LLM and shipping unchecked paywall copy | Native-speaker review of money screens |
| Using `toLocaleString()` without a locale on Hermes and assuming output | Explicit `Intl` formatters with the user's tag |
| Forgetting Expo SDK 58's `supportsRTL` behaviour change | Set RTL explicitly for RTL locales and reload |

## Pitfalls
- **Icon buttons with no label.** VoiceOver reads "button". Make `label` a required prop.
- **Fixed heights on text containers.** Clips at large sizes. Use `minHeight` and wrapping.
- **`allowFontScaling={false}` everywhere** to "fix" layouts. Fails users and review checks; fix the layout instead.
- **Concatenating strings** (`"You have " + n + " items"`). Breaks grammar in most languages. One key with placeholders and plurals.
- **Formatting store prices yourself.** Wrong currency or tax display. Use the store's formatted price.
- **left/right margins.** RTL layouts break. start/end only.
- **Forgetting `CFBundleLocalizations`** in Flutter iOS builds: translations never appear on iOS.
- **Translating the bundle ID or deep-link paths.** Only user-visible text gets translated.
- **Machine translation with no review on the paywall.** Awkward copy kills conversion; review the money screens.
- **Changing RTL direction without a reload in RN.** Layout stays half-flipped.

## Checklist
- [ ] Every icon-only control has a label; every tappable has a role and ≥ 44 pt / 48 dp target.
- [ ] Swipe/long-press actions have custom-action or visible alternatives.
- [ ] Text scales to 200% without clipping on the core loop and paywall.
- [ ] Reduce motion respected; contrast checked in light and dark.
- [ ] Flutter `meetsGuideline` tests (or RNTL role queries) on key screens.
- [ ] VoiceOver + TalkBack pass done this release.
- [ ] All strings externalised; plurals via ICU/i18next suffixes; dates and numbers via `Intl`/`intl`.
- [ ] Permission strings and app name localised; `CFBundleLocalizations` set.
- [ ] RTL tested with pseudo-locale; directional icons flipped.
- [ ] Missing-key CI check; store listing localised for top markets.

## Quick reference

| Task | Expo / RN | Flutter |
|---|---|---|
| Label | `accessibilityLabel` / `aria-label` | `Semantics(label:)`, `tooltip`, `semanticLabel` |
| Role | `accessibilityRole` / `role` | `Semantics(button:, header:, ...)` |
| Announce | `AccessibilityInfo.announceForAccessibility` | `SemanticsService.announce` |
| Font scale | `useWindowDimensions().fontScale` | `MediaQuery.textScalerOf(context)` |
| Reduce motion | `AccessibilityInfo.isReduceMotionEnabled()` | `MediaQuery.disableAnimationsOf(context)` |
| Device locale | `getLocales()` (expo-localization) | `PlatformDispatcher.instance.locales`, `Localizations.localeOf(context)` |
| Translate | `t("key", { count })` | `AppLocalizations.of(context).key(count)` |
| Date | `Intl.DateTimeFormat(tag, {...})` | `DateFormat.yMMMd(locale)` |
| RTL check | `I18nManager.isRTL` | `Directionality.of(context)` |

## FAQ

**What's the minimum accessibility work for a small app?**
Labels on icon-only controls, roles and 44 pt / 48 dp targets, text that scales to 200%, reduce-motion support, and one VoiceOver and TalkBack pass per release.

**Is a custom slider or swipe gesture accessible?**
Not by default. Give sliders the `adjustable` role (RN) or `Semantics(slider: true, onIncrease, onDecrease)` (Flutter), and give swipe actions a custom-action alternative.

**Does the European Accessibility Act apply to my app?**
It depends on what the app does and who it sells to; many consumer services sold to EU users are in scope from 2025-06-28, and microenterprises are exempt for services. Check the official text; it doesn't apply in the UK.

**Which languages should an English-language app add first?**
Pick from your store data; German, French and Spanish are common first picks. Translate the store listing before the in-app help.

**Can I use an LLM to translate?**
For drafts, yes, with context and a glossary; have a native speaker review the paywall, onboarding and store listing. See [[Localisation and Translation Tools]].

**Do I need to translate iOS permission strings?**
Yes. They appear in system dialogs, and an English string in a German app looks broken. Use Expo's `locales` config or Flutter's per-locale `InfoPlist.strings`.

**How do I test RTL without speaking Arabic?**
Use Android's "Force RTL layout direction" and iOS's right-to-left pseudolanguage, and look for left/right margins and unflipped arrows.

**Should I disable font scaling to keep my layout tidy?**
No. Fix the layout with `minHeight`, wrapping and stacking; limit scaling only on fixed chrome like tab labels.

**Do glass / Liquid Glass effects hurt accessibility?**
They can lower contrast. Test text over the busiest background, honour Reduce Transparency (solid fill instead of blur) and Increase Contrast. iOS 26 SDK builds adopt the system glass look for native components by default, so recheck contrast after upgrading.

**How do I localise a native iOS or Android app?**
iOS: String Catalogs (`.xcstrings`) with plural variants, exported for translators from Xcode. Android: `strings.xml` per locale with `<plurals>`, plus `locales_config.xml` for per-app language on Android 13+.

**Is accessibility worth it for a small game?**
Yes: colour-blind modes, adjustable timing and subtitles are cheap, widen the audience, and are noticed by players and store editors.

## Unverified / changes fast
- Exact `expo-localization` config-plugin options (Android `localeConfig` generation) for SDK 58. The `supportsRTL` behaviour change (no longer forces RTL from device locale) was confirmed in the SDK 58 changelog on 2026-12-01.
- SwiftUI/Compose accessibility API names in the native table and the Swift Charts audio-graph API are general knowledge (not re-checked 2026-12-01).
- Whether `SemanticsService.announce` has a newer replacement in Flutter 3.50.
- `eslint-plugin-react-native-a11y` support for RN 0.88.
- EAA scope for specific app types; consult the directive and national transpositions.
- Language priority list for an English-language app: depends on your category and analytics.
- `accessibilityValue.text` behaviour with `adjustable` on both platforms in RN 0.88; German example strings not reviewed by a native speaker.

## Real-world references
- [[UI Component Behaviour Specs - Inputs and Selection]] — expected behaviour of sliders, toggles and pickers.
- [[Standards, RFCs and Specs Every App Developer Meets]] — WCAG, EN 301 549, Unicode bidi.
- [[Reference Repos - Mobile Apps]] — apps with good accessibility and i18n setups.
- [[Localisation and Translation Tools]] — TMS and translation tool choices.
- React Native accessibility docs: https://reactnative.dev/docs/accessibility
- Flutter accessibility docs: https://docs.flutter.dev/ui/accessibility-and-internationalization/accessibility
- Flutter internationalization docs: https://docs.flutter.dev/ui/accessibility-and-internationalization/internationalization
- WCAG 2.2: https://www.w3.org/TR/WCAG22/

## Sources
- https://reactnative.dev/docs/accessibility — RN accessibility props, actions, `AccessibilityInfo` (from knowledge, not re-fetched 2026-11)
- https://docs.expo.dev/guides/localization/ — `expo-localization`, `locales` config for native strings (from knowledge)
- https://www.i18next.com/translation-function/plurals — JSON v4 plural suffixes via `Intl.PluralRules` (from knowledge)
- https://docs.flutter.dev/ui/accessibility-and-internationalization/accessibility — Semantics, guideline matchers (from knowledge)
- https://docs.flutter.dev/ui/accessibility-and-internationalization/internationalization — gen-l10n, ARB, `CFBundleLocalizations` (from knowledge)
- https://commission.europa.eu/strategy-and-policy/policies/justice-and-fundamental-rights/disability/union-equality-strategy-rights-persons-disabilities-2021-2030/european-accessibility-act_en — EAA application date 2025-06-28 (from knowledge)
- Web search was used this session for other notes; none of the facts above were re-checked live, so treat version-specific API names as **unverified**.

- https://expo.dev/changelog/sdk-58.md — `expo-localization` RTL change (checked 2026-12-01)
- https://developer.apple.com/news/upcoming-requirements/ — iOS 26 SDK builds adopt Liquid Glass by default (search snippet, 2026-12-01)

## Related
- [[Sleek Mobile App UI References]] · [[Localisation Layout - RTL and Text Expansion]] · [[Game Input and Readability]] · [[Data Visualisation and Chart Design]]
- [[Accessibility Checklist]] · [[Web Accessibility WCAG 2.2 AA]] · [[Localisation for Desktop Apps]] · [[Mobile Layout and Navigation]] · [[Mobile App UI References]] · [[App Store Optimisation]] · [[Mobile Testing in Depth]] · [[Mobile App Build Walkthrough with Expo]] · [[Mobile App Build Walkthrough with Flutter]] · [[Dark Mode, Glass and Neon Styles Done Right]] · [[App Development MOC]]
- [[Mobile Forms, Keyboard Handling and Autofill]] — accessible inputs, error announcements, WCAG 2.2 paste and autofill rules
