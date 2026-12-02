---
created: 2026-12-01
updated: 2026-12-01
tags: [buildkit, checklist, ui, polish, design-tokens, accessibility, motion]
source: claude-chat
cssclasses: [sec-buildkit]
type: checklist
summary: "A final 'make it feel premium' pass to run after a feature works: a universal 12-point check (tokens, type, colour, states, motion, feedback, empty/error/loading, focus, copy, density, icons, performance) then per-platform lists for web/SaaS, Windows WPF/WinUI, mobile (Expo/Flutter), Roblox, Discord bots, browser extensions, CLIs and games, with measurable pass marks, ready-made agent prompts and the shortcuts AIs take that make UIs look cheap."
use-when: ["a feature works but the UI looks generic, cheap or unfinished", "an AI built a screen and you need a concrete polish brief to hand back", "reviewing UI before a release or a store submission", "setting a quality bar for any app type, from CLI to Roblox", "deciding what 'premium' means in measurable terms"]
stack: [css, tailwind, react, svelte, wpf, winui, expo, flutter, roblox, discord]
level: intermediate
---

# Premium UI Polish Pass - Checklist per Platform

> [!summary] TL;DR
> - **Run this after the feature works and before release.** It is a pass, not a redesign: it fixes spacing, states, motion, feedback and copy so the same screens feel expensive.
> - **The rules come from [[What Makes a UI Feel Sleek - Patterns and Recipes]].** This note turns them into pass/fail checks per platform and prompts an AI can act on. Tokens: [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].
> - **Universal pass marks:** one spacing scale (4px grid), one accent colour, 2–3 radii, every interactive element has hover/pressed/focus/disabled states, no layout shift on load, motion 100–250 ms with reduced-motion honoured, every async action shows pending → success/failure within 100 ms of input.
> - **States beat style.** Most "cheap" UIs are missing empty, loading, error, long-text and offline states, not colours. Use [[Component State Matrix]].
> - **Measure, do not eyeball:** contrast ≥ 4.5:1 text / 3:1 UI, touch targets ≥ 44×44 pt (iOS) / 48×48 dp (Android), CLS < 0.1, INP < 200 ms, desktop idle CPU ~0%.

## Use this note when
- An AI produced a working screen that "looks like a template".
- You are writing the UI part of a brief ([[AI Task Brief and Acceptance Criteria Templates]]) or the UI rows of [[Definition of Done Checklists per App Type]].
- Read instead: the design theory → [[Visual Design Fundamentals]]; full accessibility audit → [[Accessibility Checklist]]; UI review of someone else's design → [[UI Review Checklist]]; reference screens → the Sleek notes in UI References ([[Sleek SaaS and Web App UI References]], [[Sleek Desktop App UI References]], [[Sleek Mobile App UI References]], [[Sleek Game and Roblox UI References]], [[Sleek Landing Page and Marketing Site References]]).

## How to run the pass (30–90 minutes per screen)

1. **Capture the baseline:** screenshot each screen at the platform's sizes (web: 375, 768, 1280, 1920 px wide; desktop: 100% and 150% scale; mobile: small and large phone; Roblox: phone, tablet, PC, console safe area), light and dark.
2. **Run the universal 12** below, then the platform list. Write failures as a numbered list.
3. **Fix tokens first** (spacing, type, colour, radius, shadow, motion), then states, then motion and feedback, then copy.
4. **Re-capture and compare side by side.** If nothing measurable changed, the pass did not happen.
5. **Record new learnings** in the matching UI note.

## The universal 12

| # | Check | Pass mark |
|---|---|---|
| 1 | Spacing system | Every gap is on the scale 4/8/12/16/24/32/48/64; related items closer than unrelated (proximity) |
| 2 | Type scale | ≤ 6 sizes on a screen; body 14–16 px (web/desktop) or platform default; headings tighter tracking; numbers in tables `tabular-nums` |
| 3 | Colour | Neutral ramp + one accent; accent used for primary actions and focus only; semantic red/amber/green reserved for status |
| 4 | Depth | Borders 1 px at low contrast, shadows only on floating layers; dark mode uses tone steps, not black + shadows |
| 5 | States | Every control: default, hover, pressed, focus-visible, disabled, loading; every view: empty, loading, error, partial, overflow |
| 6 | Feedback | Visible response < 100 ms; pending state on async buttons; success confirmation; errors say what happened and what to do |
| 7 | Motion | 100–150 ms micro, 150–250 ms overlays, ≤ 350 ms page; decelerate easing; reduced-motion respected; nothing animates on every render |
| 8 | Focus and keyboard | Visible focus ring everywhere; logical tab order; Esc closes overlays; primary shortcuts printed in menus/tooltips |
| 9 | Copy | Verb-first buttons ("Save changes", not "OK"); sentence case; no jargon or raw error codes; consistent names for the same thing |
| 10 | Density and alignment | One alignment edge per column; no orphan controls; consistent row heights; nothing wraps awkwardly at the widths above |
| 11 | Icons and imagery | One icon set, one stroke weight, one size per context; images have fixed aspect ratios (no layout shift) |
| 12 | Perceived speed | Skeletons in the real layout; optimistic updates where safe; no spinner for < 300 ms waits; no jank while scrolling |

## Per platform

### Web app / SaaS (React, SvelteKit, Next.js, Vite)
- [ ] Design tokens as CSS custom properties (or Tailwind v4 `@theme`); no raw hex values in components.
- [ ] Layout holds at 320 px wide without horizontal scroll; max content width 1200–1440 px on wide screens.
- [ ] `:focus-visible` rings with 2 px outline + offset; never `outline: none` without a replacement.
- [ ] Buttons: pending text or spinner, disabled while pending, double-submit impossible.
- [ ] Forms: inline validation on blur, error text tied with `aria-describedby`, the first invalid field focused on submit ([[Forms and Validation UX]]).
- [ ] Toasts for background success, inline messages for errors the user must fix.
- [ ] Command palette (⌘K / Ctrl+K) once there are more than ~10 actions.
- [ ] Dark mode follows `prefers-color-scheme` with a manual override that persists.
- [ ] Core Web Vitals: LCP < 2.5 s, INP < 200 ms, CLS < 0.1 on a mid-range phone ([[Performance Budgets and Measurement Recipes]]).
- [ ] Favicon, `<title>` per page, Open Graph image, 404 and 500 pages styled like the app.

### Windows desktop (WPF, WinUI 3)
- [ ] Mica or acrylic backdrop on Windows 11 with a solid fallback; follows system light/dark and accent ([[Modern Windows Look and Fluent Design]]).
- [ ] Per-monitor DPI v2: crisp at 100/125/150/200%; no bitmap icons scaled up.
- [ ] Custom title bar keeps snap layouts, drag area and caption buttons working.
- [ ] Window size and position restored, clamped to a visible monitor.
- [ ] Keyboard: every action reachable; access keys (Alt+letter) on menus; Esc closes dialogs.
- [ ] Animations use Fluent timings (167/250/333 ms) and turn off with "Animation effects" off.
- [ ] Tray flyouts open next to the tray, close on focus loss, and respect the taskbar edge ([[Cookbook - WPF and WinUI UI Recipes]]).
- [ ] Idle CPU ≈ 0% and no busy timers when minimised.
- [ ] High-contrast themes readable; Narrator reads names for icon-only buttons ([[Accessibility for Desktop Apps]]).

### Mobile (Expo / React Native, Flutter)
- [ ] Safe areas respected (notch, home indicator, Android gesture bar).
- [ ] Touch targets ≥ 44×44 pt / 48×48 dp; spacing between targets ≥ 8 dp.
- [ ] Platform-native navigation patterns (back gesture, bottom tabs ≤ 5) ([[Mobile Layout and Navigation]]).
- [ ] Haptics on meaningful confirmations only (not on every tap).
- [ ] Keyboard never covers the focused input; "Next" moves between fields.
- [ ] Dynamic Type / font scale up to 200% does not truncate key text ([[Mobile Accessibility and Localisation for Expo and Flutter]]).
- [ ] Pull-to-refresh and skeletons on lists; offline banner when the network drops.
- [ ] 60 fps scrolling on a mid-range Android device; images sized and cached.
- [ ] Splash → first screen without a white flash; app icon and splash match in dark mode.

### Roblox
- [ ] UI built with `UIScale`/`AspectRatio` and scale-based sizing; tested on phone, tablet, PC and console (10-foot) layouts.
- [ ] Respects `GuiService:GetGuiInset()` and the top-bar area; nothing under the jump button on mobile.
- [ ] Buttons have hover (PC), press (all) and selection (gamepad) states; gamepad navigation works with `SelectionGroup`s.
- [ ] Tweens 0.1–0.25 s with `Quad`/`Quint` out easing; no tween on every Heartbeat.
- [ ] One font family, ≤ 3 text sizes per panel; `TextScaled` only with `UITextSizeConstraint`.
- [ ] Purchase prompts show price and what you get before the prompt; success feedback after `ProcessReceipt` confirms.
- [ ] Shop, inventory and settings panels close with the same control in the same place.
- References: [[Sleek Game and Roblox UI References]], [[Roblox UI References]], [[Game Menus Shops and Inventory References]].

### Discord bot
- [ ] Every command and option has a clear description; autocomplete wherever the value comes from data.
- [ ] Replies ephemeral by default for errors and personal info; public only when the channel benefits.
- [ ] Embeds/containers: one accent colour, short title, fields aligned, no walls of text; Components V2 layouts where they help ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).
- [ ] Buttons disabled or removed after use; expired views say so instead of "Interaction failed".
- [ ] Long work deferred with a "thinking" state; nothing times out at 3 s.
- [ ] Error messages are one human sentence plus the fix (permissions, cooldown time).
- [ ] Dashboard (if any) matches the bot's accent and voice ([[Discord Bot Dashboard and Website UI References]]).

### Browser extension
- [ ] Popup opens in < 100 ms with content (no blank flash); fixed width 320–400 px.
- [ ] Matches the browser's light/dark theme; icon readable on both toolbar themes.
- [ ] Options page uses the same tokens as the popup; settings save automatically with a quiet confirmation.
- [ ] Injected UI uses Shadow DOM so site CSS cannot break it, and it never shifts the host page layout.
- [ ] Permission prompts explained in plain language before they appear.

### CLI tool
- [ ] `--help` fits one screen, groups options, shows examples first.
- [ ] Colour only when stdout is a TTY and `NO_COLOR` is unset; meaning never carried by colour alone.
- [ ] Progress for anything > 1 s; spinners clear themselves; final line says what happened and where.
- [ ] Errors: what failed, why, and the command to fix it; exit codes documented.
- [ ] `--json` output for scripting; no decoration in piped output.
- References: [[CLI Tools Build Guide]].

### Indie game (Godot, Unity)
- [ ] UI scales by resolution with anchors/containers; tested at 16:9, 16:10, 21:9 and Steam Deck (1280×800).
- [ ] Controller, mouse and keyboard all drive menus; input prompts switch to the active device.
- [ ] Juice on core actions: hit-stop, screen shake (with an option to turn off), sound on every button ([[Game Feel and Juice]]).
- [ ] Text readable at 1 m on a TV: minimum ~28 px at 1080p for body text ([[Game Input and Readability]]).
- [ ] Pause menu reachable from everywhere; settings for volume, sensitivity, subtitles, colour-blind modes.

## Agent prompts (copy into a brief)

Not run — check before use. Adjust the platform line.

```text
Run a premium UI polish pass on <screen/component> (<platform>).
Do not change behaviour or data flow. Work in this order:
1. Replace raw values with tokens (spacing 4/8/12/16/24/32, type scale, one accent, radii, motion durations).
2. Add every missing state: hover, pressed, focus-visible, disabled, loading, empty, error, long text.
3. Add feedback: pending state on async actions, success confirmation, human error messages.
4. Motion: 100-250 ms, decelerate easing, respect reduced motion.
5. Copy: verb-first buttons, sentence case, consistent nouns.
Then list each change as "before -> after" and attach before/after screenshots at <sizes>.
Fail the task if contrast < 4.5:1 for text or any interactive element lacks a visible focus state.
```

```text
Audit this screenshot against the universal 12 in "Premium UI Polish Pass - Checklist per Platform".
Return a table: check number, pass/fail, evidence (what you see), fix (token or component change).
Do not suggest new features. Rank fixes by visible impact per minute of work.
```

## Worked example A: settings page in a SaaS app

Before: default component library, grey everywhere, Save button with no feedback, 7 font sizes, inputs of different widths.

1. Tokens: spacing collapsed to 8/16/24/32; type to 13/14/16/20/24; one accent (`#4F46E5`) for the primary button and focus ring only.
2. Layout: two-column on ≥ 1024 px (section titles left, controls right), single column below; all inputs 360 px max width, aligned to one edge.
3. States: Save disabled until a field changes; pending "Saving…" ; success toast "Changes saved"; unsaved-changes guard on navigation.
4. Errors: inline under the field, focus moves to the first error.
5. Motion: section expand 200 ms ease-out; none on load.
6. Result: same features, CLS 0.00, every control keyboard reachable, screenshots show aligned edges at 375 and 1280 px.

## Worked example B: Roblox shop panel

Before: panel fills the phone screen, close button top-left on PC but bottom on mobile, prices in three fonts.

1. Panel width via `UISizeConstraint` (max 720 px) and `UIScale` driven by viewport; close button always top-right with a 44 px hit area.
2. Item cards: one corner radius, price row uses the currency icon + number in the same font weight; "Owned" state greys out and replaces the price.
3. Buy press: 0.08 s scale tween to 0.96 then back; prompt opens; after `ProcessReceipt` confirms, a 0.25 s pop + sound on the item card.
4. Gamepad: `SelectionGroup` on the grid, the first item selected on open, B closes.
5. Result: tested in Studio's device emulator on phone, tablet and console; no overlap with the top bar.

## What great looks like
- [ ] Before/after screenshots at every required size and theme, attached to the PR.
- [ ] Zero raw colour/spacing values outside the token file.
- [ ] Every interactive element passes the state matrix, including focus-visible and disabled.
- [ ] Contrast, target size and reduced-motion checks pass with a tool, not by eye.
- [ ] Every async action has pending, success and failure UI.
- [ ] No layout shift on load; skeletons match the real layout.
- [ ] Copy reviewed: verb-first, consistent nouns, no raw error codes.
- [ ] Platform list above ticked for the target platform.

## Common AI mistakes

| Mistake | Looks like | Do instead |
|---|---|---|
| Adding gradients, glows and shadows to "make it premium" | Busy, dated, cheap | Remove decoration; fix spacing, type and states first |
| Using several accent colours | Nothing stands out | One accent for primary action and focus |
| `outline: none` / removing focus visuals | Keyboard users lost | Styled `:focus-visible` ring |
| Spinners everywhere, even for 100 ms waits | Flicker | Delay spinners ~300 ms; skeletons for content |
| Animating everything on mount | Slow, distracting | Animate state changes only; ≤ 250 ms |
| Ignoring empty and error states | Blank panels, raw stack traces | Designed empty state with a next action; human error copy |
| Hard-coded pixel sizes on Roblox | Broken on phone or console | Scale + constraints + `UIScale` |
| Inventing a new component instead of using the library's | Inconsistent behaviour | Extend the existing component and its tokens |
| Lorem ipsum and perfect data in screenshots | Breaks with real names and long numbers | Test with long text, 0, 1 and 10,000 items |
| Claiming "polished" without screenshots | Unverifiable | Before/after captures at the listed sizes |

## Pitfalls
- **Polishing before the feature is stable** wastes the pass; do it once behaviour is frozen.
- **Changing tokens mid-pass** without updating every screen leaves two styles. Change the token file, then re-capture all screens.
- **Dark mode as an afterthought**: run the whole pass in both themes.
- **Skipping real devices**: emulators hide touch-target and performance problems.

## FAQ
**How long should a pass take?** 30–90 minutes per screen the first time; much less once tokens are in place.

**Is this the same as an accessibility audit?** No, but it covers the parts that overlap (focus, contrast, targets, motion). Run [[Accessibility Checklist]] as well before release.

**Can an AI do the pass alone?** It can apply tokens and states well; it needs screenshots (or a browser it can drive) to judge alignment and motion. Always review the before/after captures yourself.

## Unverified / changes fast
- Platform guidance on materials (Mica, Liquid Glass on Apple platforms) and Roblox UI services changes with OS and engine releases; check the platform notes' verified dates.
- Core Web Vitals thresholds are stable as of 2026-12-01 but are set by Google.

## Sources
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] (verified 2026-11-30) for timings, colour and depth rules.
- WCAG 2.2 contrast (1.4.3, 1.4.11), focus visible (2.4.7) and target size (2.5.8) criteria.
- Apple Human Interface Guidelines (44 pt targets), Material Design (48 dp targets), Microsoft Fluent motion (167/250/333 ms).
- web.dev Core Web Vitals thresholds.

## Related
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] · [[Component State Matrix]]
- [[UI Review Checklist]] · [[Accessibility Checklist]] · [[Motion and Micro-interactions]]
- [[Definition of Done Checklists per App Type]] · [[Release Readiness Checklist - Any App]] · [[AI Build Kit MOC]]
