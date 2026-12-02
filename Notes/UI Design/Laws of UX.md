---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, laws-of-ux]
source: claude-chat
cssclasses: [sec-uidesign]
type: concept
summary: "The 30 Laws of UX (Fitts, Hick, Jakob, Miller, Doherty, Gestalt, Peak-End, Goal-Gradient and more) with their formulas and origins, turned into concrete build rules and numbers for apps, desktop utilities and games."
use-when: ["deciding button size, placement or number of options", "explaining why a layout feels confusing", "designing progress, rewards or onboarding", "reviewing a screen before shipping"]
level: beginner
verified: 2026-11-27
---

# Laws of UX

Psychology rules of thumb, collected by Jon Yablonski at lawsofux.com (30 entries), with how to apply each one in apps and games. They are heuristics: they predict tendencies, not exact behaviour, so validate with tests.

> [!summary] TL;DR
> - **Fitts:** big + close = fast. Primary targets ≥ 44 pt / 48 dp touch, ≥ 32 px desktop; put frequent actions where the thumb/cursor already is; screen edges are "infinite" for a mouse.
> - **Hick:** fewer, grouped choices = faster decisions. Highlight one recommended option; ≤ 5–7 visible choices per decision.
> - **Jakob:** copy conventions (tab bars, Esc/B = back, gear = settings, WASD). Innovate in content, not controls.
> - **Miller/Cowan:** working memory holds ~4 chunks (7 ± 2 is the old ceiling). Chunk and show, don't make people remember.
> - **Doherty:** respond in < 400 ms; feedback in < 100 ms; progress after 1 s; cancel after 10 s.
> - **Gestalt (proximity, common region, similarity)** does grouping better than borders. **Peak-End** and **Goal-Gradient** explain why reward screens and pre-filled progress bars matter.

## Use this note when
- Making layout decisions (size, placement, grouping, number of options).
- Designing progress, rewards and onboarding.
- Read instead: [[Visual Design Fundamentals]] for the visual craft, [[Core Loops, Progression and Rewards]] and [[Player Motivation Models]] for deeper game psychology, [[Dark Patterns and Ethical Monetization]] for where persuasion becomes manipulation.

## The big ones (with application)

### Fitts's Law
Time to reach a target depends on its **distance and size**. Formula (Shannon form): `MT = a + b · log2(D / W + 1)`, where D is distance to the target and W its width along the motion axis (Paul Fitts, 1954).
- Make primary actions big and close to where the thumb or cursor already is.
- Screen edges and corners act as "infinite" targets for a mouse (the cursor stops there) — Windows Start button, macOS menu bar. On touch they are the hardest to reach (see thumb zone in [[Mobile Layout and Navigation]]).
- Minimum touch targets: 44×44 pt on iOS, 48×48 dp on Android, and 24×24 CSS px as the WCAG 2.2 AA floor.
- Context menus open **at the cursor** (distance ≈ 0); tray flyouts open next to the tray icon.
- Keep destructive buttons **away** from frequent ones (Fitts in reverse: make mistakes hard to reach).
- Games: put frequent actions under the resting thumb. Make the confirm button bigger than cancel. Mobile action buttons 64–80 pt for the main attack, 44–56 pt for secondary skills (convention, unverified exact).
- Keyboard shortcuts and hotkeys beat any target size for experts (Fitts doesn't apply to keys).

### Hick's Law (Hick–Hyman)
Decision time grows with the **number and complexity of choices**: `RT = a + b · log2(n + 1)` for equally likely options (Hick 1952, Hyman 1953).
- Cut options per screen. Highlight a recommended choice and group the rest.
- Split long flows into steps, such as onboarding wizards and character creators with tabs.
- Don't oversimplify into ambiguity. Hick's Law is about choice cost, not about hiding everything.
- Doesn't apply well to searching a known list (users scan alphabetically sorted lists faster than the law predicts) — sort long lists and add type-ahead.
- Shop/pricing pages: 3 tiers with one "Recommended" badge (see [[Paywalls and Upgrade Prompts in Desktop Apps]]).

### Jakob's Law
Users spend most of their time in **other** products, so they expect yours to work the same way.
- Use platform patterns: tab bars, back gestures, B/Circle = back on a controller, Esc closes dialogs, Ctrl+, opens settings in many desktop apps, gear icon = settings, magnifier = search.
- Game genre conventions count as well: WASD, minimap at the top-right or bottom-left, health at the top-left are common expectations (unverified as a universal norm, but widespread).
- If you must change a convention, introduce it gradually and let people opt back.

### Miller's Law (and Cowan's update)
Working memory holds roughly **7 ± 2** items (George Miller, 1956). The modern view (Nelson Cowan, 2001) is about **4 ± 1 chunks**, so treat 7 as a ceiling, not a target.
- Don't use it as a hard rule for menu length. Use it to justify **chunking**: phone numbers in groups, licence keys in blocks of 4–5 (`ABCD-EFGH-…`), inventory in categories, stats in groups.
- Show info instead of making people remember it (NN/g "recognition over recall").
- Recovery codes and TOTP secrets: show grouped, copyable, never ask users to retype long strings from memory.

### Doherty Threshold
Productivity jumps when the system responds in **under about 400 ms** (Doherty & Thadani, IBM, 1982).
- Give optimistic UI updates, skeleton screens and instant press states.
- If work takes longer, show progress and keep the UI interactive.
- Pair it with NN/g's response-time limits: **0.1 s** feels instant, **1 s** keeps flow (show a spinner after that), **10 s** is the attention limit (show progress, estimate and Cancel).

## Gestalt and perception

| Law | Rule | Apply it |
|---|---|---|
| Proximity | Near = related | Tighter spacing inside groups than between groups (≥ 2× ratio) |
| Common Region | Shared container = group | Cards and panels for related controls; settings cards |
| Similarity | Look-alike = same kind | Style all clickable things the same way; same icon style per category |
| Uniform Connectedness | Lines/shared styling link items | Steppers, connected chips, skill trees, segmented controls |
| Prägnanz | Simplest reading wins | Simple, bold icon shapes, especially for HUDs and tray icons at 16 px |
| (Figure/ground, closure, continuity) | Perception fills gaps | Partially visible cards signal "scroll for more"; carousels peek the next item by 16–32 px |

## Memory and attention

- **Serial Position Effect:** people remember the first and last items best (Ebbinghaus). Put key nav at the ends of tab bars and key info at the start and end of lists. Put "Exit" last in tray menus (users expect it there).
- **Von Restorff Effect (isolation effect, 1933):** the odd one out gets remembered. Use one accent colour for the main CTA. Don't make everything "special", or nothing is.
- **Selective Attention:** people filter out what seems irrelevant. Banner blindness means ads or promo-shaped UI gets ignored, so don't style important notices like ads.
- **Chunking / Cognitive Load / Working Memory:** reduce what users must hold in their head. Show state, keep labels visible and avoid hidden modes.
- **Zeigarnik Effect (1927):** unfinished tasks stick in the mind. Progress bars, "3/5 quests" and profile completeness meters use it. Use it ethically.
- **Goal-Gradient Effect:** effort rises near the goal. Show progress and start bars partly filled (e.g. "1 of 5 done" from the first step). The classic study (Kivetz et al., 2006) found a 12-stamp coffee card with 2 free stamps was completed faster than a 10-stamp card with none.
- **Peak-End Rule (Kahneman):** experiences are judged by their peak and their ending. Polish success moments, level-complete screens, uninstall/cancel flows and checkout confirmation (see [[Game Feel and Juice]]).

## Behaviour and systems

- **Aesthetic-Usability Effect** (Kurosu & Kashimura, 1995): attractive UIs are perceived as easier to use, which can hide real usability problems in tests. Watch what people do, not what they say.
- **Choice Overload:** too many options stall decisions. Use curated defaults and "recommended" tags.
- **Mental Model:** match how users think the system works, using their vocabulary and familiar metaphors ("Profiles" per game, not "process rules").
- **Paradox of the Active User:** people skip manuals. Teach in context (see [[Game Menus Inventory Shop and Onboarding]] and [[Onboarding Patterns That Work]]).
- **Pareto Principle:** about 20 % of features get about 80 % of use. Optimise and test those first; put them in the tray flyout or HUD.
- **Postel's Law:** be liberal in what you accept, for example in phone, date and hotkey formats, and strict in what you output.
- **Tesler's Law:** complexity can't be removed, only moved. Push it into the system (auto-detect the device, auto-detect the running app), not onto the user.
- **Parkinson's Law:** tasks expand to fill time. Autofill and smart defaults shorten them.
- **Occam's Razor:** prefer the simplest design that works.
- **Flow (Csikszentmihalyi):** keep challenge and skill balanced, with no interruptions. This is central for games; never interrupt gameplay with non-urgent popups.
- **Cognitive Bias / Framing:** how options are framed changes choices — keep pricing and consent framing honest.

## Laws → build rules (quick reference)

| Law | Concrete rule an AI can apply |
|---|---|
| Fitts | Primary button full-width on mobile forms; min 44/48 touch, 32 px desktop; destructive actions ≥ 16 px away from primary |
| Hick | ≤ 7 top-level nav items; ≤ 3 pricing tiers; one "Recommended" |
| Jakob | Esc/B = back, Enter/A = confirm, gear = settings, Ctrl+K = search on web |
| Miller | Group keys in 4–5 char blocks; settings in groups of ≤ 7 items |
| Doherty | Press feedback < 100 ms; result < 400 ms or skeleton; progress + cancel > 10 s |
| Proximity | Gap between groups ≥ 2× gap inside groups |
| Similarity | One button style per hierarchy level across the app |
| Von Restorff | One accent-coloured element per view |
| Serial position | Most-used tab first, account/settings last; Exit last in menus |
| Goal-gradient | Pre-fill progress (first step counts); show "2 of 5" |
| Peak-End | Spend polish budget on success and ending screens |
| Tesler | Auto-detect hardware and defaults; ask only what can't be detected |

## Decision guide

| Problem you see | Law to reach for | Fix |
|---|---|---|
| Users miss the main button | Von Restorff + Fitts | Make it the only accent element, bigger, nearer |
| Users stall on a choice screen | Hick + Choice overload | Fewer options, a default, a recommendation |
| Users ask "where is X?" | Jakob + Mental model | Move X to where similar apps put it; rename to their words |
| Users forget steps | Miller + Zeigarnik | Stepper with visible progress |
| App "feels slow" though it's fast | Doherty | Instant press state, optimistic updates |
| Layout looks messy | Proximity + Common region | Fix spacing ratios, group into cards |

## Working the formulas with real numbers

The formulas are rarely computed in practice, but running them once shows *which* change matters most.

**Fitts, tray flyout "Apply" button.** Index of difficulty `ID = log2(D / W + 1)` in bits.

| Layout | D (cursor to target) | W (width along motion) | ID |
|---|---|---|---|
| 80 px button, 300 px away | 300 | 80 | log2(4.75) ≈ 2.25 bits |
| Same button, 32 px wide icon-only | 300 | 32 | log2(10.4) ≈ 3.38 bits |
| 80 px button, 120 px away (moved next to slider) | 120 | 80 | log2(2.5) ≈ 1.32 bits |
| Context menu item at cursor | ~20 | 200 (menu width) | ≈ 0.14 bits |

With typical mouse constants (`a ≈ 0.1 s`, `b ≈ 0.1–0.15 s/bit`, **unverified** — constants vary by device and study) the move from 3.38 to 1.32 bits saves roughly 0.2–0.3 s per use. For an action done 20 times a day, distance beats decoration.

**Hick, game mode picker.** `log2(n + 1)`: 3 options = 2 bits, 7 options = 3 bits, 15 options = 4 bits. Doubling the options adds a constant step, so the real win is **removing the decision** (default + "Recommended") rather than shaving one item from fifteen.

**Doherty / response time budget for one click.**

| Stage | Budget |
|---|---|
| Visual press state | ≤ 16 ms (next frame), never after 100 ms |
| Result shown or optimistic update | ≤ 400 ms |
| Spinner appears (if still waiting) | at 1 s, not before (a flash of spinner under 300 ms reads as glitch) |
| Determinate progress + Cancel | at 10 s |

## Laws that conflict, and who wins

| Conflict | Example | Resolution |
|---|---|---|
| Hick vs Pareto | "Hide options to cut choices" vs "keep the top 20 % visible" | Show the top 3–5 actions; move the rest behind "More" or a command palette |
| Jakob vs Von Restorff | Convention says grey secondary button; isolation says make it pop | Only the single primary action gets isolation; everything else follows convention |
| Fitts vs safety | Big, close buttons are fast — including Delete | Make destructive actions small, far, and confirm or undo (undo beats confirm) |
| Aesthetic-usability vs honesty | Pretty UI scores well in interviews | Measure task time and error rate, not opinions |
| Goal-gradient vs ethics | Pre-filled bars push completion | Pre-fill only real progress the user made (first step counts); never fake progress to sell |

## Worked example

**Screen: focus-timer tray flyout (Windows 11, WinUI 3)** — applying the laws one by one to a 360 × 480 px flyout that opens above the tray icon.

| Law | Decision | Exact value |
|---|---|---|
| Fitts | Flyout anchored to tray icon corner, so first target is ≤ 120 px from where the cursor already is | Margin 12 px from taskbar, 12 px from screen edge |
| Fitts | Main control is the session-length slider at full flyout width | Track 312 px wide (360 − 2 × 24 padding), thumb 20 px, hit row 40 px tall |
| Hick | Only 3 decisions on the first screen: preset, session length, start/stop | "Open full app" link for everything else |
| Jakob | Matches Windows quick settings: rounded 8 px overlay, toggles right-aligned, Esc closes, click-outside closes | `CornerRadius="8"`, `Escape` key handler |
| Miller | Preset list shows max 5 recent presets, then search | Rows 40 px, list 200 px max |
| Doherty | Countdown updates live while the slider drags, throttled to 1 update per 33 ms | Press state on thumb within 1 frame |
| Von Restorff | Only the "On" toggle and slider fill use cyan `#03EDF7`; everything else is neutral `#B4B7BE` on `#1C1F25` | 1 accent per view |
| Serial position | Footer row: Settings (first), Quit (last) | Quit is the right-most item |
| Tesler | Foreground app auto-detected; preset selected automatically | "Detected: VS Code" chip |
| Peak-End | When a session ends, a 300 ms check animation and "25 min logged to Coding" toast | Toast auto-hides at 3 s |

Not run — check before use.
```xml
<!-- Flyout skeleton: one accent, big slider target, Quit last -->
<Grid Width="360" Padding="24" RowSpacing="16" Background="#1C1F25" CornerRadius="8">
  <Grid.RowDefinitions>
    <RowDefinition Height="Auto"/><RowDefinition Height="Auto"/>
    <RowDefinition Height="*"/><RowDefinition Height="Auto"/>
  </Grid.RowDefinitions>
  <Grid>
    <TextBlock Text="Detected: VS Code" Foreground="#B4B7BE" FontSize="12" VerticalAlignment="Center"/>
    <ToggleSwitch HorizontalAlignment="Right" IsOn="True" OnContent="" OffContent=""/>
  </Grid>
  <Slider Grid.Row="1" Minimum="5" Maximum="90" Value="25" MinHeight="40"
          Header="Session length (min)" StepFrequency="1"/>
  <ListView Grid.Row="2" MaxHeight="200" SelectionMode="Single"/>
  <Grid Grid.Row="3" ColumnSpacing="8">
    <HyperlinkButton Content="Settings"/>
    <Button Content="Quit" HorizontalAlignment="Right"/>
  </Grid>
</Grid>
```

**Screen: Roblox shop (second example).** Hick: 3 tabs only (Pets, Boosts, Gamepasses). Von Restorff: one "Best value" tile with lime `#8CF834` ribbon, the rest neutral `#15181E`. Fitts on phone: Buy button at the bottom of each tile, full tile width, ≥ 48 px tall (`UDim2.new(1, -16, 0, 48)`). Goal-gradient: "3/5 pets collected" bar starts at the real count. Peak-End: purchase reward pops with a 250 ms scale 0.8 → 1.0 `Back` ease and a coin sound, then the dialog closes itself — the ending is clean, not an upsell.

## What great looks like (law audit acceptance)

A screen "obeys the laws" when an AI or reviewer can answer yes to each, with a number:

- [ ] **Fitts:** the primary action is the largest interactive element in its region and within one thumb/cursor move of the previous step (desktop ≤ ~300 px, phone: lower half). Hit areas ≥ 44 pt / 48 dp / 32 px desktop.
- [ ] **Hick:** each decision point shows ≤ 5–7 options with one default or "Recommended"; everything else is behind search, "More" or a palette.
- [ ] **Jakob:** standard keys work (Esc/B back, Enter/A confirm, Ctrl/⌘+F search, Ctrl/⌘+, settings on desktop) and icons mean what they mean elsewhere.
- [ ] **Miller/Cowan:** nothing must be remembered across screens; codes are chunked in 3–5 character groups; current state is always visible.
- [ ] **Doherty:** press feedback within one frame; result or skeleton ≤ 400 ms; spinner not before ~300 ms; progress + Cancel by 10 s.
- [ ] **Gestalt:** between-group gap ≥ 2× within-group gap; one container style per grouping level.
- [ ] **Von Restorff:** exactly one accent-coloured call to action per view.
- [ ] **Peak-End:** success and ending screens are designed (not default toasts), and the last step never upsells by surprise.
- [ ] **Ethics:** Zeigarnik, goal-gradient and framing serve the user's goal, not guilt ([[Dark Patterns and Ethical Monetization]]).

## Laws by platform: the concrete move

| Law | Web / SaaS | Windows desktop | Mobile (iOS/Android) | PC/console game | Roblox |
|---|---|---|---|---|---|
| Fitts | Primary button at the end of the reading path (bottom-right of forms, right of toolbars); ⌘K palette for experts | Context menus at cursor; tray flyout anchored to icon; default button responds to Enter | Bottom-anchored primary, full width; FAB 56 dp; avoid top corners | Focus starts on the most likely option; radial menus centred on stick | Buy/Claim buttons ≥ 48 px at tile bottom; HUD buttons on left rail within thumb reach in landscape |
| Hick | Pricing ≤ 3 tiers + "Recommended"; settings search | "Basic / Advanced" settings split | ≤ 5 tabs; segmented controls ≤ 4 | Main menu ≤ 6 items; difficulty with a recommended default | Shop ≤ 4 tabs; ≤ 6 tiles visible per page |
| Jakob | Logo top-left → home; user menu top-right | Title bar, `File/Edit/View` order, Ctrl+S, F2 rename | Platform back, pull to refresh, swipe actions | A confirm / B back (Nintendo swap handled); Start = pause | Left-rail HUD buttons, X close top-right, red dot = claimable |
| Miller | Chunk IDs and API keys in the UI display; steppers ≤ 5 steps | Settings groups ≤ 7 rows | OTP fields grouped 3+3 | Inventory categories; loadout slots ≤ 6–8 | Pet inventory sorted with filters, not one 200-item grid |
| Doherty | Optimistic updates; skeleton ≤ 1 s | Instant UI thread response; long work on background thread with progress | Haptic + visual on press; prefetch next screen | Menu input response < 100 ms even while loading | Show purchase pending state instantly; server confirms after |
| Von Restorff | One filled button per view | Accent button style used once per dialog | One prominent button per screen | One highlighted reward/option | One "Best value" ribbon per shop page |
| Goal-gradient | Onboarding checklist shows "1 of 4 done" after sign-up | Setup wizard progress | Profile completeness | Battle pass/quest progress | "3/5 pets" progress, rebirth bar |
| Peak-End | Success screen after checkout with next step | Completed-task toast with "Open folder" | Celebration on milestones, calm exit | Level-complete screen, credits, clean quit | Reward reveal with juice, then auto-close |

## Spinner timing helper (Doherty without flicker)

Shows nothing for fast responses, shows a spinner only after a delay, and keeps it visible long enough not to flash. Not run — check before use.
```ts
// useDelayedPending.ts (React 18/19)
import { useEffect, useRef, useState } from "react";

/** pending=true while work runs; returns true only if work lasts > showAfter, and then for ≥ minVisible. */
export function useDelayedPending(pending: boolean, showAfter = 300, minVisible = 500) {
  const [visible, setVisible] = useState(false);
  const shownAt = useRef<number | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    if (pending) {
      t = setTimeout(() => { shownAt.current = Date.now(); setVisible(true); }, showAfter);
    } else if (shownAt.current !== null) {
      const remaining = Math.max(0, minVisible - (Date.now() - shownAt.current));
      t = setTimeout(() => { shownAt.current = null; setVisible(false); }, remaining);
    }
    return () => clearTimeout(t);
  }, [pending, showAfter, minVisible]);
  return visible;
}
// usage: const showSpinner = useDelayedPending(isSaving);  <Button disabled={isSaving}>{showSpinner ? <Spinner/> : "Save"}</Button>
```

## Fitts quick calculator (compare two layouts before building)

Not run — check before use.
```js
// fitts.js — node fitts.js 300 32 120 80   (D1 W1 D2 W2 in px)
const [D1, W1, D2, W2] = process.argv.slice(2).map(Number);
const id = (d, w) => Math.log2(d / w + 1);
const a = 0.1, b = 0.12; // seconds; typical mouse constants (unverified for any device)
for (const [name, d, w] of [ ["A", D1, W1], ["B", D2, W2] ]) {
  const bits = id(d, w);
  console.log(`${name}: ID=${bits.toFixed(2)} bits, MT≈${(a + b * bits).toFixed(2)} s`);
}
```
Use it to settle "move it closer or make it bigger?" arguments: halving distance and doubling width have the same effect on the index of difficulty.

## Second worked example: Discord bot first-run setup (`/setup`)

**Goal:** a server admin installs a moderation + welcome bot and has it working in under 2 minutes.

| Law | Decision | Exact value |
|---|---|---|
| Tesler | Bot auto-detects channels named like `#welcome`, `#rules`, `#mod-log` and pre-selects them | Suggestions shown as defaults in channel selects |
| Hick | One question per step, 3 steps total: Welcome channel → Log channel → Auto-mod level | Each step a single select menu or 3 buttons |
| Jakob | Uses Discord's own components (channel select, buttons, modals); no "type the channel ID" | `ChannelSelectMenu` with type filters |
| Goal-gradient | Header "Step 1 of 3" on the first message; after install, a checklist "Setup 1/3 done" because inviting counted | Progress shown in the embed title |
| Von Restorff | One Primary button per step ("Next"); "Skip" is Secondary | Button styles Primary/Secondary |
| Doherty | Every click acknowledged within 3 s (Discord's limit); defer when writing config | `deferUpdate()` then edit |
| Miller | Final summary lists the 3 choices so the admin does not need to remember them | Summary embed with 3 fields |
| Peak-End | Finish with "You're set" + a "Send a test welcome" button that shows the result immediately | Ephemeral confirmation, then a real test message |
| Fitts (Discord flavour) | Buttons sit in one action row under the message, nearest to where the admin's cursor already is after the select | ≤ 3 buttons in the row |

Acceptance: a first-time admin finishes setup without reading docs in a 5-person test; median time ≤ 120 s. Patterns: [[Discord Bot UX - Commands, Components V2, Modals and Embeds]], [[Discord Bot Features That Make a Great Bot]], dashboards in [[Discord Bot Dashboard and Website UI References]].

## Common AI mistakes when "applying UX laws"

| AI tends to… | Fix |
|---|---|
| Quote "7 ± 2" to justify a 7-item nav | Use Cowan's ~4 chunks for memory; nav length is about scanning and grouping |
| Hide everything to "reduce Hick" | Keep the top 20 % visible (Pareto), rest behind search/More |
| Make several buttons accent-coloured "to draw attention" | One accent CTA (Von Restorff only works on the odd one out) |
| Put a spinner on every action | Optimistic update; spinner only after ~300 ms |
| Use fake progress bars or fake scarcity | Real progress only; no fake timers |
| Ignore Fitts for destructive actions | Make Delete smaller, farther, undoable |
| Cite laws without numbers | Every rule gets a measurable value in code |

## Laws and "sleek" design

Sleek UIs are mostly the laws applied with restraint: one accent (Von Restorff), generous grouping space (proximity), one primary action (Hick), conventional controls with refined styling (Jakob), instant feedback (Doherty). The aesthetic-usability effect means a sleek UI will also be *rated* easier — so measure task success separately. Values: [[What Makes a UI Feel Sleek - Patterns and Recipes]].

## Pitfalls

| Mistake | Fix |
|---|---|
| Treating "7 ± 2" as a menu-length rule | It's about memory; use chunking and visibility |
| Using Hick to hide everything behind menus | Keep frequent actions visible (Pareto) |
| Making every CTA "pop" | One accent per view |
| Zeigarnik/goal-gradient used to nag | Use for the user's goals, not for streak guilt (see [[Dark Patterns and Ethical Monetization]]) |
| Trusting "it looks nice so it's easy" feedback | Aesthetic-usability effect — run task-based tests |
| Breaking platform conventions for originality | Jakob: innovate in content, not controls |

## Key takeaways

- Fitts sets **size and placement**, Hick sets **number of choices**, Jakob says **follow conventions**, Miller says **chunk it**, Doherty says **respond in under 400 ms**.
- Gestalt laws (proximity, common region, similarity) are your main tools for grouping, ahead of borders and colour.
- Peak-End and Goal-Gradient explain why success screens and progress bars matter so much in games.
- These are heuristics, not physics. Validate with playtests and usability tests.

## FAQ

**Is 7 ± 2 a rule for how many menu items I can have?**
No. Miller's number is about holding items in memory, and Cowan's later work puts it nearer 4 chunks. Menus are read, not memorised — use grouping, sensible order and search; keep top-level nav to about 5–7 for scanning, not for memory.

**What is the smallest clickable size I can ship on desktop?**
WCAG 2.2 AA needs 24 × 24 CSS px (or enough spacing); Windows controls are about 32 px tall by default. Use 32 px for anything clicked often and 40 px for primary actions. See [[Accessibility Checklist]].

**How do I make an app feel fast when the work is slow?**
Show the press state in the next frame, update optimistically, show a skeleton before 1 s and determinate progress with Cancel after 10 s (Doherty plus NN/g limits). See [[Motion and Micro-interactions]].

**Does Hick's Law mean I should hide advanced settings?**
Hide them behind a clear "Advanced" group, not a maze. Hick is about decision cost; frequent actions must stay visible (Pareto). A search box in settings removes the choice problem entirely — see [[Screen Blueprints - Common App and Web Screens]].

**Which law matters most for a Roblox simulator shop?**
Von Restorff (one highlighted "Best value"), Hick (3–4 tabs) and Fitts on mobile (≥ 48 px buy buttons in the thumb zone). Then Peak-End for the reward moment. See [[Game Menus Inventory Shop and Onboarding]].

**Can I use the Zeigarnik and goal-gradient effects for retention?**
Yes, for the user's own goals (finish setup, finish a quest). Not for guilt streaks or fake progress — that crosses into [[Dark Patterns and Ethical Monetization]] and may breach consumer-protection rules (UK CMA, EU Unfair Commercial Practices Directive, US FTC).

**Are these laws proven science?**
Fitts and Hick are measured motor and choice-time models with decades of replication. Most of the others are well-observed tendencies. Treat them as hypotheses and check with 5-user task tests.

**How do I explain a design decision to an AI assistant?**
Name the law and the number: "Fitts: Apply button within 120 px of the slider, 40 px tall." Rules with numbers survive into code; vague principles do not.
**Which laws matter most for a landing page?**
Von Restorff (one CTA colour), Hick (≤ 3 pricing tiers), Jakob (nav and footer where expected), serial position (key benefit first, CTA repeated last) and Peak-End (a clear final CTA section). See [[Sleek Landing Page and Marketing Site References]].

**How do laws change for controller-driven game menus?**
Fitts becomes "number of focus moves": put the default option where focus starts and keep frequent items within 1–2 presses. Hick still applies; Jakob means A confirm / B back with platform-correct glyphs. See [[Game Input and Readability]].

**What is the fastest way to apply Doherty in a Roblox game?**
Update the UI on the client immediately (button pressed, item "pending"), send the request to the server, and roll back with a message if it fails. Never wait for the server round trip before showing any feedback.

## Unverified / changes fast
- Fitts constants `a` and `b` in the worked numbers are typical textbook ranges, **unverified** for any specific device.
- Mobile game button sizes (64–80 pt main action) are a convention seen in popular games, not a published standard.
- Genre HUD placement conventions are widespread but not universal.
- The 300 ms spinner delay / 500 ms minimum visible time is common practice, not a published standard.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — tray flyout, pricing and Roblox shop blueprints where these laws are already applied.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — command palette, menus and toasts (Hick, serial position, Doherty in practice).
- [[Desktop and Tray App UI References]] — PowerToys, Raycast and Windows 11 quick settings as Jakob's-law baselines.
- [[Roblox UI References]] — simulator shops showing Von Restorff badges and goal-gradient bars.
- Laws of UX (Jon Yablonski) — https://lawsofux.com/
- NN/g, Response Times: The 3 Important Limits — https://www.nngroup.com/articles/response-times-3-important-limits/
- Fluent 2 design system (Windows conventions to follow) — https://fluent2.microsoft.design/
- GOV.UK Design System, "one thing per page" pattern (Hick in forms) — https://design-system.service.gov.uk/
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — the laws expressed as visual defaults.
- [[Sleek SaaS and Web App UI References]] — command palettes, one-accent CTAs and grouped settings in shipped products.
- [[Sleek Game and Roblox UI References]] — Von Restorff and goal-gradient in clean game menus.
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] — Hick and Jakob inside Discord's component limits.

## Sources
- Laws of UX (Jon Yablonski): https://lawsofux.com/
- NN/g – 10 Usability Heuristics: https://www.nngroup.com/articles/ten-usability-heuristics/
- NN/g – Response Times: The 3 Important Limits: https://www.nngroup.com/articles/response-times-3-important-limits/
- NN/g – Fitts's Law and Its Applications in UX: https://www.nngroup.com/articles/fitts-law/
- W3C – Understanding SC 2.5.8 Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum
- Apple HIG – Accessibility (control sizes): https://developer.apple.com/design/human-interface-guidelines/accessibility
- Google Accessibility – Touch target size (48 dp): https://support.google.com/accessibility/android/answer/7101858
- Cowan, N. (2001), "The magical number 4 in short-term memory" (Behavioral and Brain Sciences) — cited from memory.
- Kivetz, Urminsky & Zheng (2006), "The Goal-Gradient Hypothesis Resurrected" (Journal of Marketing Research) — cited from memory.
- Discord Developer Docs – Interactions (3-second initial response): https://discord.com/developers/docs/interactions/receiving-and-responding

## Related
- [[Visual Design Fundamentals]] · [[Mobile Layout and Navigation]] · [[Game UI Types and HUD Design]]
- [[Core Loops, Progression and Rewards]] · [[Player Motivation Models]] · [[Dark Patterns and Ethical Monetization]]
- [[Onboarding Patterns That Work]] · [[UI Patterns That Keep Users]]
- [[UI Review Checklist]] · [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]
