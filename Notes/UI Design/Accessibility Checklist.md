---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, accessibility]
source: claude-chat
cssclasses: [sec-uidesign]
type: checklist
summary: "Tick-box accessibility checklist for apps, websites and games combining WCAG 2.2 AA/AAA numbers, Apple HIG, Windows UI Automation, Xbox (XAG) and Game Accessibility Guidelines, with platform APIs, test tools and code for web, WPF/WinUI and Roblox."
use-when: ["before shipping any screen, app or game build", "checking contrast, target size, focus and text scaling numbers", "adding screen reader, keyboard or controller support", "writing the accessibility section of a store page"]
stack: [web, aria, wpf, winui, uia, ios, android, roblox, unity]
level: intermediate
verified: 2026-11-28
---

# Accessibility Checklist (Apps and Games)

A tickable checklist that combines WCAG 2.2, Apple HIG, Windows UI Automation, Xbox Accessibility Guidelines (XAG) and Game Accessibility Guidelines (GAG). Windows-specific testing lives in [[Accessibility Testing for Windows Apps]]; security-app specifics in [[Accessibility and UX of Security Apps]].

> [!summary] TL;DR
> - **Contrast:** text 4.5:1 (large 3:1), UI parts/icons/focus 3:1, AAA text 7:1. Check light **and** dark.
> - **Targets:** WCAG floor 24×24 CSS px; build at **44×44 pt (iOS) / 48×48 dp (Android) / 32 px+ desktop** with spacing.
> - **Focus:** always visible, never hidden by sticky UI (2.4.11), ideally a 2 px ring with 3:1 change (2.4.13 AAA). Full keyboard and controller operation.
> - **Text:** scales to 200 % without loss, reflows at 320 CSS px width, games ≥ 26 px at 1080p console / 18 px PC.
> - **Redundancy:** never colour alone, never sound alone; captions; reduce motion; ≤ 3 flashes/s.
> - **Games:** remapping, subtitles with backgrounds, separate volume sliders, shake/flash/haptics toggles, difficulty/assist options.

## Use this note when
- You're about to ship or submit a build, or writing an accessibility statement.
- You want the exact numbers in one place.
- Read instead: [[Component State Matrix]] for focus/disabled visuals, [[Game Input and Readability]] for controller and text-size detail, [[Motion and Micro-interactions]] for motion rules.

## Key numbers

| Item | Target | Source |
|---|---|---|
| Body text contrast | **4.5:1** (AA), 7:1 (AAA) | WCAG 1.4.3 / 1.4.6 |
| Large text contrast (24 px regular, or 18.66 px / 14 pt bold) | **3:1** (AA), 4.5:1 (AAA) | WCAG 1.4.3. Apple: ≥ 18 pt or bold = 3:1 |
| UI components, focus indicators, meaningful graphics | **3:1** against adjacent colours | WCAG 1.4.11 |
| Focus appearance (AAA) | Indicator area ≥ a 2 CSS px perimeter of the component, 3:1 change between focused/unfocused pixels | WCAG 2.4.13 |
| Touch/pointer target | ≥ **24×24 CSS px** (AA) or spaced. 44×44 (AAA) | WCAG 2.5.8 / 2.5.5 |
| Platform targets | 44×44 pt iOS (28 min), 48×48 dp Android, ~32×32 px Windows mouse, 40×40 px Windows touch (Fluent, unverified exact) | Apple HIG, Google, Microsoft |
| Text resize | Up to **200 %** without losing content | WCAG 1.4.4, Apple, XAG |
| Reflow | No 2-D scrolling at **320 CSS px** width (400 % zoom) | WCAG 1.4.10 |
| Text spacing | Line 1.5×, paragraph 2×, letter 0.12em, word 0.16em without breaking | WCAG 1.4.12, XAG 101 |
| Game text minimum | 26 px at 1080p console, 18 px at 1080p PC | XAG 101 |
| Flashing | ≤ **3 flashes per second** | WCAG 2.3.1 |
| Auto-moving content > 5 s | Pause/stop/hide control | WCAG 2.2.2 |
| Time limits | Turn off, adjust or extend (≥ 10× or 20 s warning) | WCAG 2.2.1 |
| Default/minimum text (iOS) | 17 pt / 11 pt | Apple HIG |
| Windows minimum text | 12 px Regular / 14 px Semibold | Microsoft Learn typography |

## Vision

- [ ] Text and icon contrast meets the table above in **both light and dark** mode, and on glass/translucent surfaces over a worst-case background.
- [ ] No information conveyed by **colour alone**: add an icon, shape, label or pattern (status, rarity, team, errors, charts, required fields).
- [ ] Test with colour-blind simulators for protanopia, deuteranopia and tritanopia (Chrome DevTools → Rendering → Emulate vision deficiencies). GAG recommends being colour-blind friendly **by default**, and filters are the fallback.
- [ ] Text scales with the OS (Dynamic Type / Android font scale / Windows "Text size") or an in-game slider, up to 200 %. Layouts reflow and don't truncate.
- [ ] Readable default font with a plain sans-serif option. No all-caps for sentences. Thin weights only at large sizes. No italics for long text (Windows type guidance cites dyslexia).
- [ ] Text over busy backgrounds gets an outline, shadow or backing plate.
- [ ] Support Increase Contrast / high-contrast modes and Reduce Transparency (important with Liquid Glass, Mica/Acrylic and glassmorphism). On Windows, test **contrast themes** (Aquatic, Desert, Dusk, Night sky).
- [ ] Screen reader labels: VoiceOver/TalkBack/Narrator/NVDA labels on every control, meaningful order, decorative images hidden. For games, at least menus. Apple offers Unity plug-ins for accessibility.
- [ ] Zoom: web pages work at 400 % zoom (reflow); desktop apps work at 200–225 % display scale.

## Motor

- [ ] Targets meet the sizes above, with enough spacing (Apple: about 12 pt around bezelled controls, about 24 pt around borderless ones).
- [ ] Every gesture has a simple alternative, such as a button for swipe-to-delete (Apple). Dragging has a single-pointer alternative (WCAG 2.5.7). Multi-finger/path gestures have single-tap alternatives (WCAG 2.5.1).
- [ ] Actions fire on **up-event** so users can slide off to cancel (WCAG 2.5.2), except in games where press-to-act is expected.
- [ ] Full keyboard / switch / controller navigation (WCAG 2.1.1), no keyboard traps (2.1.2). Visible focus (2.4.7) that is **not obscured** by sticky headers or overlays (2.4.11).
- [ ] Single-key shortcuts can be turned off or remapped (WCAG 2.1.4).
- [ ] Games: remappable controls, adjustable sensitivity, toggle vs hold options, haptics toggle and adjustable game speed (GAG). No "rapid tapping" or "hold for long" requirements without alternatives.
- [ ] No time-limited UI that auto-dismisses before people can read or act (Apple cognitive guidance). Otherwise allow extending time.

## Hearing

- [ ] Subtitles and captions for all important speech: large, clear, with an optional background and speaker names (GAG, XAG). Default on or asked at first launch.
- [ ] No essential info conveyed by **sound alone**. Pair it with visual cues, and for off-screen sounds add direction indicators (Apple, GAG).
- [ ] Separate volume sliders for music, effects and voice (GAG).
- [ ] Pair key sounds with haptics where available (Apple).
- [ ] Video content has captions; audio-only content has transcripts (WCAG 1.2.x).

## Cognitive

- [ ] Simple, consistent navigation and plain language. Consistent labels for the same function (WCAG 3.2.4).
- [ ] Interactive tutorials, and players advance text at their own pace (GAG).
- [ ] Don't re-ask for info already given (WCAG 3.3.7 Redundant Entry). Help is in a consistent place (WCAG 3.2.6).
- [ ] Logins don't require puzzles or memorisation. Allow paste and password managers (WCAG 3.3.8).
- [ ] Destructive actions are confirmed and undoable where possible. Games can offer difficulty and assist options (Apple).
- [ ] Error messages identify the field and suggest a fix (WCAG 3.3.1, 3.3.3).
- [ ] Nothing changes context on focus or input alone (WCAG 3.2.1, 3.2.2) — e.g. selecting a dropdown item shouldn't navigate away.

## Motion and photosensitivity

- [ ] Honour **Reduce Motion** / `prefers-reduced-motion`: swap slides, zooms and parallax for fades (see [[Motion and Micro-interactions]]).
- [ ] Toggles for screen shake, camera bob, motion blur and flashing effects (see [[Game Feel and Juice]]).
- [ ] No flashing more than 3 times per second. Avoid flickering images and repeating high-contrast patterns (stripes, checkerboards).
- [ ] Autoplaying audio or video has controls and an opt-out (Apple, WCAG 1.4.2).
- [ ] VR/visionOS: no head-locked content, gentle camera motion, comfortable FOV defaults (Apple, GAG).
- [ ] FOV slider for first-person games (motion sickness) (GAG).

## Platform APIs (what to set)

| Platform | Name | Role/state | Live updates | Reduce motion / transparency |
|---|---|---|---|---|
| Web | `<label>`, `aria-label`, `aria-labelledby` | Native elements first; `aria-pressed`, `aria-expanded`, `aria-selected`, `aria-invalid`, `aria-busy` | `aria-live="polite"` region, `role="status"` / `role="alert"` | `prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast`, `forced-colors` |
| WPF | `AutomationProperties.Name`, `.HelpText`, `.LabeledBy` | Use real controls (Button, ToggleButton) so UIA patterns exist | `AutomationProperties.LiveSetting` + raise `LiveRegionChanged` (.NET 4.7.1+) | `SystemParameters.ClientAreaAnimation`, `SystemParameters.HighContrast` |
| WinUI 3 | `AutomationProperties.Name` etc. | Built-in controls; custom ones need an `AutomationPeer` | `AutomationProperties.LiveSetting` | `UISettings.AnimationsEnabled`, `AccessibilitySettings.HighContrast`, `ThemeDictionaries` HighContrast |
| iOS | `accessibilityLabel`, `.accessibilityHint` | Traits | `UIAccessibility.post(notification:)` | `accessibilityReduceMotion`, `reduceTransparency` |
| Android | `contentDescription` / Compose `semantics {}` | Roles, `stateDescription` | `liveRegion` | Animator duration scale |
| Roblox | `GuiObject` text + `Selectable`/`NextSelection*` for gamepad | — | — | `GuiService.ReducedMotionEnabled`, `GuiService.PreferredTransparency` (**unverified** current names) |

## Code

Not run — check before use.
```html
<!-- Icon button, status message and accessible error, no ARIA misuse -->
<button type="button" aria-label="Mute output" aria-pressed="false" class="icon-btn">
  <svg aria-hidden="true" focusable="false" width="20" height="20"><!-- icon --></svg>
</button>

<label for="volume">Volume</label>
<input id="volume" type="range" min="0" max="100" value="50"
       aria-describedby="volume-help" aria-valuetext="50 percent">
<p id="volume-help" class="muted">Applied to the output device that is playing now.</p>

<div role="status" aria-live="polite" class="sr-only" id="announcer"></div>
<script>
  // announce non-visual confirmations once
  function announce(msg){ const el = document.getElementById('announcer'); el.textContent = ''; requestAnimationFrame(() => el.textContent = msg); }
</script>
<style>
  .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
  @media (forced-colors: active){ .icon-btn{ border:1px solid ButtonText; } }
</style>
```

Not run — check before use.
```xml
<!-- WPF: names, help text and a live region for a status line -->
<Slider x:Name="VolumeSlider" Minimum="0" Maximum="100"
        AutomationProperties.Name="Volume"
        AutomationProperties.HelpText="Applied to the output device that is playing now"/>
<Button Content="&#xE713;" FontFamily="Segoe Fluent Icons" ToolTip="Settings"
        AutomationProperties.Name="Settings"/>
<TextBlock x:Name="StatusText" AutomationProperties.LiveSetting="Polite"/>
```
After changing `StatusText.Text`, raise the event: `UIElementAutomationPeer.FromElement(StatusText)?.RaiseAutomationEvent(AutomationEvents.LiveRegionChanged);` (create the peer with `UIElementAutomationPeer.CreatePeerForElement` if it is null).

## Process

- [ ] Run automated checks: axe DevTools / Lighthouse (web), **Accessibility Insights for Windows** (UIA tree, FastPass), Xcode Accessibility Inspector, Android Accessibility Scanner. Automated tools catch only part of the issues (commonly quoted as about 30–40 %, **unverified**).
- [ ] Do a manual pass with the screen reader on (Narrator/NVDA on Windows, VoiceOver, TalkBack), the largest text size, keyboard-only or controller-only, and greyscale.
- [ ] Ask players with disabilities for feedback (a GAG basic guideline). Document accessibility features in-game and on the store page. Apple's App Store has **Accessibility Nutrition Labels**, and Xbox has accessibility feature tags.

## Legal context (check for your market)

- **European Accessibility Act:** applies to many consumer digital products and services (e-commerce, e-books, banking, some apps) sold in the EU from **28 June 2025**, generally measured against EN 301 549 (which references WCAG 2.1 AA). Micro-enterprises providing services are exempt (**verify** whether your product type is in scope).
- **US:** ADA lawsuits commonly cite WCAG 2.1/2.2 AA for websites; the DOJ Title II rule sets WCAG 2.1 AA for state and local government web and mobile content; an interim final rule (2026-04-20) moved the deadlines to 2027-04-26 (50,000+ population) and 2028-04-26 (smaller entities), checked 2026-12-01.
- **UK:** Equality Act 2010 (reasonable adjustments) for all service providers; public-sector bodies must meet the accessibility regulations (WCAG 2.2 AA per GOV.UK guidance, **check**).
- Games have more exemptions, but storefronts increasingly surface accessibility tags.
- Legal/compliance notes for small sellers: [[Legal and Ops for Indie Software]].

## WCAG 2.2 additions (since 2.1)

AA: 2.4.11 Focus Not Obscured (Min), 2.5.7 Dragging Movements, 2.5.8 Target Size (Min), 3.3.8 Accessible Authentication (Min).
A: 3.2.6 Consistent Help, 3.3.7 Redundant Entry.
AAA: 2.4.12 Focus Not Obscured (Enhanced), 2.4.13 Focus Appearance, 3.3.9 Accessible Authentication (Enhanced).
4.1.1 Parsing was removed.

**WCAG 3.0** was still a working draft at the last check, with a different scoring model and APCA-style contrast under discussion; build to WCAG 2.2 AA (**unverified** status as of 2026-11, search budget ran out).

**Update 2026-11-28 (checked):** WCAG 3.0 is still a **W3C Working Draft**; the latest draft is dated 2026-09-10 (structure: core requirements, supplemental requirements, assertions, recommended practices). W3C says it is not expected to be a finished standard for a few more years, and WCAG 2 will not be deprecated for several years after that. A Candidate Recommendation in Q4 2027 is reported by AbilityNet only (**unverified**). Conclusion unchanged: build to WCAG 2.2 AA.

## Exact recipes for the most-failed checks

| Check | Web | WPF / WinUI | Roblox (Luau) |
|---|---|---|---|
| Focus ring | `:focus-visible { outline: 2px solid #03EDF7; outline-offset: 2px; }` on `#0F1217` (≈ 12:1) | `FocusVisualStyle` with 2 px border; WinUI `UseSystemFocusVisuals="True"` (primary 2 px + secondary 1 px) | `SelectionImageObject` = Frame with `UIStroke` 3 px `#03EDF7` |
| Target size | `min-width: 24px; min-height: 24px` floor, 40–48 px for primary | `MinHeight="32"` controls, 40 px primary | Buttons ≥ 48 px absolute on phone (`UDim2.new(0, 160, 0, 48)`) |
| Error announced | `aria-invalid="true"` + `aria-describedby="err-id"` + `role="alert"` on summary | `AutomationProperties.LiveSetting="Assertive"` + raise `LiveRegionChanged` | Error text in red **and** an icon; play sound + text |
| Status announced | `role="status"` region | `LiveSetting="Polite"` | Toast text stays ≥ 4 s |
| Reduced motion | `@media (prefers-reduced-motion: reduce)` | `UISettings.AnimationsEnabled` (WinUI), `SystemParameters.ClientAreaAnimation` (WPF) | In-game "Reduce motion" toggle that skips tweens |
| Text scaling | `rem` units, no fixed heights on text containers | Don't set fixed `Height` on text rows; test at Text size 200 % | `TextScaled` with `UITextSizeConstraint` max, or user text-size setting |
| Colour not alone | Icon + text with status colour | Same; plus High Contrast `ThemeDictionaries` | Rarity = colour + border shape + label |

Contrast pairs from the vault palette, checked against WCAG ratios (computed values): `#FAFAFB` on `#0F1217` ≈ 18:1 (body text), `#B4B7BE` on `#0F1217` ≈ 9.3:1 (secondary), `#9498A0` on `#0F1217` ≈ 6.5:1 (captions, OK), `#60636A` ≈ 3:1 (disabled only — exempt), `#FF40D0` magenta on `#0B0D12` ≈ 6.4:1 (text OK), `#9C6BFF` violet ≈ 5.5:1 (text OK, but drops below 4.5:1 on lighter panels — check).

## Worked example

**Audit: invoicing app sign-in screen (WinUI 3, dark) — WCAG 2.2 AA pass with fixes.**

Screen: 480 × 560 centred card on Mica, `#0F1217` card, logo 48 px, title "Sign in" 28 px Semibold, password field 40 px tall, "Sign in" primary button 40 px, "Use Windows Hello" secondary, "Forgot password?" link.

| SC | Check | Result | Fix (exact) |
|---|---|---|---|
| 1.1.1 | Logo has text alternative | Fail — Narrator reads "image" | `AutomationProperties.AccessibilityView="Raw"` (decorative) |
| 1.3.1 / 4.1.2 | Field has programmatic label | Fail — placeholder only | `Header="Password"` on `PasswordBox` (becomes UIA Name) |
| 1.4.3 | Placeholder/hint text contrast | Fail — `#5A5E66` (2.7:1) | `#9498A0` (6.5:1) |
| 1.4.11 | Field border vs card | Fail — `#1C1F25` border on `#0F1217` (≈ 1.2:1) | Bottom border 1 px `#9498A0` (≥ 3:1), 2 px `#03EDF7` when focused |
| 2.1.1 | Keyboard: Tab → field → Sign in → Hello → link | Pass; Enter in field triggers Sign in | — |
| 2.4.7 / 2.4.11 | Focus visible, not hidden | Pass with system focus visuals | — |
| 2.5.8 | Targets ≥ 24 px | "Show password" eye icon 16 × 16 | `MinWidth/MinHeight="32"` hit area around the 16 px glyph |
| 3.3.1 | Error identified in text | Fail — red border only | Text below field: "That password doesn't match this account." with error icon; `LiveSetting="Assertive"` |
| 3.3.8 | Accessible authentication | Pass if paste allowed; **fail** — paste blocked in `PasswordBox` handler | Remove the paste block (password managers and paste are allowed by 3.3.8); Windows Hello offered as non-cognitive alternative |
| 2.2.1 | Timing | Session signs out after 5 min idle with no warning | 30 s warning dialog with "Stay signed in"; session timeout setting (1–60 min) |
| 1.4.4 | 200 % text | Card clips the error text | Card `MinHeight` instead of fixed `Height`; content in `ScrollViewer` |
| High contrast | Night sky theme | Custom cyan focus ring disappears | Use `SystemColorHighlightColor` in the `HighContrast` theme dictionary |

Not run — check before use.
```xml
<PasswordBox x:Name="AccountPassword" Header="Password" Width="360"
             PlaceholderText="Enter your password"
             AutomationProperties.HelpText="Stays signed in on this device only"/>
<TextBlock x:Name="SignInError" Foreground="#FF958E" TextWrapping="Wrap"
           Visibility="Collapsed" AutomationProperties.LiveSetting="Assertive"
           Text="That password doesn't match this account. Check Caps Lock and try again."/>
<Button x:Name="SignInButton" Content="Sign in" Style="{StaticResource AccentButtonStyle}"
        MinHeight="40" Width="360"/>
```
WinUI 3 `Button` has no `IsDefault` (that is WPF only); trigger Sign in on Enter from the `PasswordBox` `KeyDown` handler (`e.Key == VirtualKey.Enter`) or a `KeyboardAccelerator`.

## What great looks like (accessibility acceptance)

"Accessible" is proven, not claimed. A build passes when:

- [ ] **Automated scan clean** (axe / Accessibility Insights FastPass / Xcode Accessibility Inspector / Android Accessibility Scanner) with zero serious or critical issues.
- [ ] **Keyboard-only or controller-only run** of the three main tasks completes with focus always visible and no traps.
- [ ] **Screen-reader run** (NVDA or Narrator, VoiceOver, TalkBack) of the main task: every control announces name, role, state; order matches reading order; errors are announced.
- [ ] **200 % text** and **320 px reflow** (web) / largest Dynamic Type (iOS) / font scale 2.0 (Android) / display scale 200 % (Windows) show no clipped or overlapping text.
- [ ] **Every colour pair** in the token file has a computed contrast ratio recorded (script below), in every theme.
- [ ] **Reduce motion, reduce transparency, high contrast / forced colours** each tested once per release.
- [ ] **Games:** remapping, subtitles with background and size options, separate volume sliders, shake/flash toggles, colour-blind-safe defaults, HUD scale. Listed on the store page.
- [ ] **Accessibility statement** (web/app) or feature list (games) is published and honest.

## Contrast checker you can run in CI

Implements the WCAG 2.x relative-luminance formula. Not run — check before use (formula from WCAG 2.2 definitions).
```js
// contrast.mjs — node contrast.mjs  (edit PAIRS or import your tokens)
const hexToRgb = h => { const n = parseInt(h.replace("#", ""), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = hex => { const [r, g, b] = hexToRgb(hex).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const PAIRS = [ // [fg, bg, minimum, label]
  ["#FAFAFB", "#0F1217", 4.5, "text on surface (dark)"],
  ["#9498A0", "#0F1217", 4.5, "muted text on surface (dark)"],
  ["#71717A", "#FFFFFF", 4.5, "muted text on panel (light)"],
  ["#D4D4D8", "#FFFFFF", 3.0, "input border on panel (light)"],
  ["#03EDF7", "#0F1217", 3.0, "focus ring on surface (dark)"],
];
let failed = 0;
for (const [fg, bg, min, label] of PAIRS) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${r.toFixed(2)}:1 (need ${min}) ${label}`);
}
process.exit(failed ? 1 : 0);
```
Note: `#D4D4D8` on white is only about 1.5:1, so a light-theme input border at that value fails 1.4.11 on its own; WCAG accepts it only if the field is identifiable another way (e.g. a filled background or label + other cues). Many sleek SaaS UIs rely on this; for strict AA use a darker border such as `#A1A1AA` (≈ 2.6:1 — still under 3:1) or `#8E8E96`-class greys and check with the script.

## Native mobile code (SwiftUI and Compose)

SwiftUI. Not run — check before use.
```swift
struct StreakRow: View {
    let habit: String; let days: Int; let doneToday: Bool
    @Environment(\.dynamicTypeSize) private var typeSize
    var body: some View {
        let layout = typeSize.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading)) : AnyLayout(HStackLayout())
        layout {
            Text(habit).font(.body)
            Spacer()
            Label("\(days) days", systemImage: "flame.fill").font(.subheadline)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(habit), streak \(days) days")
        .accessibilityValue(doneToday ? "Done today" : "Not done today")
        .accessibilityAddTraits(.isButton)
        .accessibilityAction(named: "Mark done") { /* … */ }
    }
}
```

Jetpack Compose. Not run — check before use.
```kotlin
@Composable
fun StreakRow(habit: String, days: Int, doneToday: Boolean, onToggle: () -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = 56.dp)
            .toggleable(value = doneToday, role = Role.Checkbox, onValueChange = { onToggle() })
            .semantics(mergeDescendants = true) {
                stateDescription = if (doneToday) "Done today" else "Not done today"
            }
            .padding(horizontal = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(habit, Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge)
        Icon(Icons.Filled.LocalFireDepartment, contentDescription = null)   // decorative; text says it
        Text("$days days", style = MaterialTheme.typography.bodyMedium)
    }
}
```

## Game engines: what exists in 2026

| Engine | Screen reader / UI semantics | Practical minimum |
|---|---|---|
| Unity | Unity 6 added an accessibility API for mobile screen readers (`UnityEngine.Accessibility` hierarchy; **check** current version and platform support); Apple's Unity accessibility plug-ins for iOS | Menus readable by screen reader on mobile; text scaling, remapping via Input System rebinding UI |
| Godot | Godot 4.5 added screen-reader support for Control nodes via AccessKit (**check** platform coverage in current release notes) | Set `accessibility_name`-type properties on custom controls; focus neighbours for gamepad |
| Unreal | Slate/UMG accessibility with screen-reader support on Windows/consoles (partial) | CommonUI focus handling; subtitles system |
| Roblox | No player screen reader for experiences; engine text and selection only | Gamepad selection (`Selectable`, `NextSelection*`, `GuiService.SelectedObject`), text size options, colour-blind-safe rarity, subtitles for voiced lines |

## Roblox accessibility settings module

A minimal settings pattern: colour-blind palette, reduce motion, text scale, shake toggle, saved as player attributes (persist with your data layer). Not run — check before use.
```lua
--!strict
-- ReplicatedStorage/Shared/A11y.lua
local Players = game:GetService("Players")
local A11y = {}

export type Palette = { Common: Color3, Rare: Color3, Epic: Color3, Legendary: Color3 }
local PALETTES: { [string]: Palette } = {
	Default = { Common = Color3.fromHex("B4B7BE"), Rare = Color3.fromHex("4DA6FF"), Epic = Color3.fromHex("9C6BFF"), Legendary = Color3.fromHex("FFB020") },
	-- Okabe–Ito-derived set that stays distinct for common colour-vision deficiencies
	CVD = { Common = Color3.fromHex("BBBBBB"), Rare = Color3.fromHex("0072B2"), Epic = Color3.fromHex("CC79A7"), Legendary = Color3.fromHex("E69F00") },
}

function A11y.get(name: string, default: any): any
	local v = Players.LocalPlayer:GetAttribute(name)
	if v == nil then return default end
	return v
end

function A11y.palette(): Palette
	return PALETTES[if A11y.get("ColourVisionMode", false) then "CVD" else "Default"]
end

function A11y.tweenTime(seconds: number): number
	return if A11y.get("ReduceMotion", false) then 0 else seconds
end

function A11y.textSize(base: number): number
	return math.floor(base * math.clamp(A11y.get("TextScale", 1) :: number, 0.8, 1.5) + 0.5)
end

return A11y
```
Rarity still gets a label and frame shape, not only colour.

## Discord bots and accessibility

- Put meaning in text, not only in the embed colour bar (screen readers do not announce embed colour).
- Give images alt text where the API allows (attachment `description`), and do not put essential text only inside generated images (rank cards need a text summary).
- Button labels are words; emoji-only buttons read as emoji names ("white check mark").
- Avoid long tables built from spaces/monospace art; screen readers read them line by line.
- Time-limited components (giveaways, polls) state the end time in Discord timestamp format so it localises.
See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

## Second worked example: Roblox simulator accessibility pass (phone + gamepad)

| Area | Finding | Fix |
|---|---|---|
| Gamepad | Shop tiles not reachable; focus jumps to hidden frames | `Selectable = true` on tiles only, `GuiService:Select(shopRoot)` when the shop opens, hidden frames `Visible = false` (not just transparent), `NextSelectionDown` set between tab row and grid |
| Focus visibility | Default selection image invisible on cyan tiles | Custom `SelectionImageObject`: Frame + 3 px white `UIStroke` + 2 px dark outer stroke (works on any tile colour) |
| Text | Item descriptions 12 px on a 6-inch phone | `A11y.textSize(18)` minimum; descriptions truncated to 2 lines with "More" |
| Colour | Rarity only by tile colour | Rarity label + frame shape (legendary has a crown corner), CVD palette option |
| Motion | Hatch animation spins camera and flashes white 6 times in 1 s | Flash ≤ 3/s; "Reduce motion" skips the spin and fades instead |
| Audio | "Egg ready" cue is sound only | Toast text + icon bounce + sound |
| Time limits | Limited offer closes the purchase prompt after 10 s | Remove the auto-close; the offer timer counts but the prompt waits |

Result: playable with a gamepad only and on a small phone; settings menu lists Reduce motion, Text size, Colour-vision mode and Screen shake. References: [[Sleek Game and Roblox UI References]], [[Game Input and Readability]].

## Common AI mistakes with accessibility

| AI tends to… | Fix |
|---|---|
| Add `aria-label` to everything, including elements with visible text | Visible text is the name; `aria-label` only where there is no text, and it must include the visible label (2.5.3) |
| Use `role="button"` on a `div` | Native `<button>` |
| Write `outline: none` for a clean look | `:focus-visible` ring with 3:1 contrast |
| Claim "WCAG compliant" after one Lighthouse run | Automated + manual passes |
| Set `user-scalable=no` / `maximum-scale=1` | Never block zoom |
| Use placeholder as label | Visible label |
| Ignore Windows high contrast | Use system brushes in the HighContrast dictionary |
| Hide decorative icons inconsistently | `aria-hidden="true"` on decorative SVG, `AccessibilityView="Raw"` in XAML, `contentDescription = null` in Compose |
| Assume games are exempt | Follow XAG/GAG; storefronts list accessibility features |

## Pitfalls

| Mistake | Fix |
|---|---|
| `outline: none` on focus | Style `:focus-visible` instead |
| Placeholder as the only label | Visible label above the field |
| Icon-only buttons without names | `aria-label` / `AutomationProperties.Name` + tooltip |
| `div` buttons | Real `<button>` / WPF `Button` for free keyboard and UIA support |
| Contrast checked in light mode only | Check every theme and glass surface |
| Captions off by default, tiny, no background | Ask at first launch, size options, background plate |
| Rarity shown by colour only | Colour + border shape + label |
| Hover-only info in games | Same info on focus/select |
| Reduced motion ignored in "juicy" menus | Respect OS setting + in-game toggles |

## Key takeaways

- Remember 4.5:1 for text, 3:1 for large text and UI parts, 24 px minimum targets (44 pt/48 dp in practice) and text scalable to 200 %.
- Never use colour or sound alone. Always provide a redundant cue.
- Games: remapping, subtitles, separate volume sliders, shake and flash toggles, and 26 px or larger console text.
- Test with real settings on: big text, screen reader, reduced motion, high contrast, controller-only.

## FAQ

**Is WCAG 2.2 AA the right target for a small developer?**
Yes. It is what the EAA (via EN 301 549), most lawsuits and most procurement point at, and WCAG 3.0 is still a working draft (checked 2026-11-28). See [[Web Accessibility WCAG 2.2 AA]].

**Does the European Accessibility Act apply to a Windows utility?**
Possibly, if it counts as a consumer e-commerce service or covered product sold in the EU; micro-enterprises (under 10 staff and ≤ €2 m turnover) providing services are exempt. Check the official text before relying on it — see [[Legal and Ops for Indie Software]].

**Should I switch to APCA contrast?**
Not as the compliance measure. APCA is a WCAG 3 candidate; pass WCAG 2 ratios first. You can use APCA as a second opinion for dark themes, where WCAG 2 sometimes over-rates light text on dark.

**Can I block paste in a password field for security?**
No. WCAG 3.3.8 treats blocking paste or password managers as a failure of accessible authentication, and it adds no real security. See [[Accessibility and UX of Security Apps]].

**Roblox has no screen reader — what still counts?**
Text size and contrast, colour-blind-safe rarity, gamepad navigation (`Selectable`, `NextSelection*`), subtitles for voiced lines, motion/shake toggles and generous touch targets. See [[Game Input and Readability]].

**What's the minimum test pass before I ship a desktop app?**
Accessibility Insights FastPass, a keyboard-only walk, Narrator on the main flow, 200 % text size, a contrast theme and 150 % display scale. See [[Accessibility Testing for Windows Apps]].

**How do I write the accessibility section of a store page?**
List concrete features (keyboard support, screen reader labels, high-contrast support, text size, reduced motion, remapping), not "fully accessible". Apple's Accessibility Nutrition Labels follow the same idea.

**Which control behaviours should I copy instead of inventing?**
WAI-ARIA APG patterns, summarised for each control with WPF/WinUI equivalents in [[UI Component Behaviour Specs - Inputs and Selection]] and [[UI Component Behaviour Specs - Navigation, Overlays and Data]].
**Do sleek, low-contrast borders fail WCAG?**
A 1 px border below 3:1 fails 1.4.11 only if it is the *only* thing identifying the control. Inputs with a visible label and a filled background, or cards that are not interactive, can use subtle borders. Focus rings and essential boundaries must reach 3:1.

**Does my Discord bot need to be accessible?**
Discord's client handles the screen reader; your job is text meaning, alt text, readable button labels and not relying on embed colour or images for information.

**What does the UK require?**
The Equality Act 2010 requires reasonable adjustments for services; UK public-sector sites and apps must meet WCAG 2.2 AA under the Public Sector Bodies Accessibility Regulations 2018 (as updated). Private products are not bound by a specific WCAG level in UK law but WCAG 2.2 AA is the usual benchmark (**check** with official guidance).

## Unverified / changes fast
- WCAG 3.0 status re-checked 2026-11-28 (working draft dated 2026-09-10); the Q4 2027 Candidate Recommendation date is from AbilityNet only.
- WCAG 3.0 status and any APCA adoption.
- Roblox `GuiService` accessibility property names.
- EAA scope details and US DOJ deadlines — legal, check with current official sources.
- Windows touch target exact numbers.
- **Corrected 2026-12-01:** the US DOJ Title II web/mobile rule deadlines were extended by an interim final rule published 2026-04-20: **2027-04-26** for public entities serving 50,000+ people and **2028-04-26** for smaller entities and special districts (Federal Register, checked 2026-12-01). Further changes have been proposed; re-check.
- Unity 6 accessibility API scope and Godot 4.5 AccessKit coverage per platform.
- UK PSBAR reference to WCAG 2.2 AA (GOV.UK guidance) — re-check wording.

## Real-world references
- [[UI Component Behaviour Specs - Inputs and Selection]] — keyboard maps and roles per input control.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — dialogs, menus, toasts, grids.
- [[Web Accessibility WCAG 2.2 AA]] · [[Accessibility for Desktop Apps]] — deeper web and Windows implementation.
- [[Screen Blueprints - Common App and Web Screens]] — sign-in and settings blueprints with accessibility notes.
- WCAG 2.2 — https://www.w3.org/TR/WCAG22/
- WCAG 3 Introduction (status) — https://www.w3.org/WAI/WCAG3
- WAI-ARIA Authoring Practices Guide — https://www.w3.org/WAI/ARIA/apg/
- GOV.UK Design System (accessible components and error patterns) — https://design-system.service.gov.uk/
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — sleek defaults with contrast minimums built in; read its "sleek mistaken for low contrast" pitfall.
- [[Sleek SaaS and Web App UI References]] · [[Sleek Mobile App UI References]] — check reference palettes with the contrast script before copying.
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] — message design that works with Discord's screen-reader support.

## Sources
- W3C – What's new in WCAG 2.2: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- W3C – Understanding SC 2.5.8 Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum
- W3C – Understanding SC 1.4.11 Non-text Contrast: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- W3C – Understanding SC 2.4.13 Focus Appearance (2 px perimeter, 3:1; checked 2026-11): https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html
- W3C – Understanding SC 1.4.10 Reflow: https://www.w3.org/WAI/WCAG22/Understanding/reflow.html
- Apple HIG – Accessibility: https://developer.apple.com/design/human-interface-guidelines/accessibility
- Microsoft Learn – Typography in Windows (minimum sizes; checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography
- Microsoft Learn – UI Automation for WPF/WinUI (AutomationProperties): https://learn.microsoft.com/en-us/windows/apps/design/accessibility/basic-accessibility-information
- Accessibility Insights for Windows: https://accessibilityinsights.io/docs/windows/overview/
- Xbox Accessibility Guideline 101: https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101
- Game Accessibility Guidelines – Basic: https://gameaccessibilityguidelines.com/basic/
- IGDA GA-SIG – Game Accessibility Top Ten: https://igda-gasig.org/how/game-accessibility-top-ten-se/
- MDN – prefers-reduced-motion: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- Google Accessibility – Touch target size: https://support.google.com/accessibility/android/answer/7101858
- W3C – WCAG 3 Introduction (working draft status, checked 2026-11-28): https://www.w3.org/WAI/WCAG3
- W3C – WCAG 3.0 Working Draft: https://www.w3.org/TR/wcag-3.0/
- AbilityNet – What to expect from WCAG 3.0 (Q4 2027 CR claim, unverified): https://abilitynet.org.uk/resources/digital-accessibility/what-expect-wcag-30-web-content-accessibility-guidelines
- European Commission – European Accessibility Act: https://commission.europa.eu/strategy-and-policy/policies/justice-and-fundamental-rights/disability/union-equality-strategy-rights-persons-disabilities-2021-2030/european-accessibility-act_en
- Federal Register – Extension of compliance dates, ADA Title II web and mobile accessibility (2026-04-20): https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web
- UNC School of Government – Deadlines extended by one year (2026-04-20): https://canons.sog.unc.edu/blog/2026/04/20/deadlines-to-comply-with-ada-web-accessibility-requirements-extended-by-one-year/
- W3C – WCAG 2.2 relative luminance and contrast ratio definitions: https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
- Apple Developer – SwiftUI accessibility modifiers: https://developer.apple.com/documentation/swiftui/view-accessibility
- Android Developers – Semantics in Compose: https://developer.android.com/develop/ui/compose/accessibility/semantics
- GOV.UK – Understanding accessibility requirements for public sector bodies: https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps

## Related
- [[Accessibility Testing for Windows Apps]] · [[Accessibility and UX of Security Apps]]
- [[Visual Design Fundamentals]] · [[Component State Matrix]] · [[Motion and Micro-interactions]]
- [[Game Input and Readability]] · [[Game Feel and Juice]] · [[Dark Mode, Glass and Neon Styles Done Right]]
- [[UI Review Checklist]] · [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Sleek Game and Roblox UI References]]
