---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, components, states, interaction]
source: claude-chat
cssclasses: [sec-uidesign]
type: reference
summary: "Every state (default, hover, pressed, focus, selected, disabled, loading, error, empty, read-only, drag) for buttons, inputs, toggles, lists, cards, tabs, sliders and game buttons, with exact visual changes, timings, ARIA/automation properties and paste-ready CSS and XAML."
use-when: ["building or reviewing any interactive component", "an AI-generated UI is missing hover, focus or loading states", "making a UI work with keyboard and controller", "writing a component spec for handoff"]
stack: [css, tailwind, react, wpf, winui, xaml, luau]
level: intermediate
verified: 2026-11-27
---

# Component State Matrix

Most UI bugs that ship are **missing states**, not bad colours. This note lists every state each common component needs, what visually changes, how fast, and how to code it. Colours refer to the roles in [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].

> [!summary] TL;DR
> - Interaction states: **default → hover → pressed → focus-visible → selected → disabled**. Data states: **loading → empty → error → success → partial/offline**.
> - Hover = surface +4–8 % lighter/darker (state layer). Pressed = +10–12 % and optional scale 0.97–0.98. Changes take **≤ 100 ms**, no delay.
> - Focus = **2 px outline, 2 px offset, ≥ 3:1** against neighbours, shown only for keyboard/controller (`:focus-visible`). Never remove it.
> - Disabled = 38–40 % opacity (or muted tokens), no hover, still readable, with a tooltip or helper text saying **why**.
> - Loading keeps the control's size (spinner replaces label, width locked), disables re-submit, and shows progress after ~1 s.
> - Controller/TV focus is a **big** state: scale 1.05–1.1, glow or thick border. It must be obvious from 3 m.

## Use this note when
- You are writing or reviewing a component and want to be sure no state is missing.
- An AI tool produced only the default look (very common) and you need a spec to give it.
- Read instead: [[Motion and Micro-interactions]] for animation curves, [[Accessibility Checklist]] for the full a11y list, [[Game Input and Readability]] for controller navigation rules.

## The state model

**State layers** (Material's approach, works everywhere): instead of picking new colours for each state, put a translucent overlay of the *content* colour on top of the container.

| State | Overlay opacity (Material 3) | Typical alternative |
|---|---|---|
| Hover | 8 % | Surface one step lighter (dark) / darker (light) |
| Focus | 10 % (+ focus ring) | Focus ring only |
| Pressed | 10 % (+ ripple on Android) | Two steps darker, scale 0.97–0.98 |
| Dragged | 16 % | Elevation +1 or +2, slight rotate in games |
| Disabled container | 12 % of on-surface | 38 % opacity of whole control |
| Disabled content | 38 % of on-surface | Muted text token |

(M3 state-layer opacities from memory of the M3 States page, **unverified** for 2026; they have been stable since 2021.)

**Windows / Fluent pattern:** each control has separate brushes per state, for example `ControlFillColorDefaultBrush` → `ControlFillColorSecondaryBrush` (hover) → `ControlFillColorTertiaryBrush` (pressed) → `ControlFillColorDisabledBrush`, and accent buttons use `AccentFillColorDefaultBrush` / `Secondary` / `Tertiary` / `Disabled`. Pressed text often drops to `TextFillColorSecondaryBrush`. Fluent does not scale buttons on press.

## Universal timing

| Change | Duration | Easing |
|---|---|---|
| Hover in | 0–100 ms (Windows uses ~83 ms fades) | linear or ease-out for colour |
| Hover out | 100–150 ms | ease-out |
| Pressed | instant (0–50 ms) | — |
| Release / spring back | 100–150 ms | ease-out or a light spring |
| Focus ring | instant | — |
| Disabled ↔ enabled | 150 ms | standard |
| Loading spinner appears | after 300–500 ms delay (avoid flicker on fast responses) | fade 150 ms |
| Skeleton → content | 150–200 ms cross-fade | standard |
| Error shake (invalid) | 300–400 ms, 3–4 cycles, ±4–6 px | ease-in-out |

## Button

| State | Visual change | Behaviour / a11y |
|---|---|---|
| Default | Filled primary: `primary` bg, `on-primary` text, radius 4–8 px, height 32–36 px (desktop) / 44–48 (touch), padding 12–20 px | Role button. Label is a verb ("Save changes") |
| Hover | bg → `primary-hover` (or +8 % overlay); cursor stays default on Windows desktop, `pointer` on web | No tooltip needed if labelled |
| Pressed | bg one step darker; optional `scale(0.97)`; text may dim slightly (Fluent) | Fires on **release**, not press (lets users slide off to cancel). Games may fire on press for responsiveness |
| Focus-visible | 2 px ring `focus` colour, 2 px offset (Fluent uses a 2 px outer + 1 px inner contrasting stroke) | Enter/Space activate. Controller A activates |
| Disabled | 38–40 % opacity or `text-disabled` + muted bg; no hover | Prefer `aria-disabled="true"` + explanation, so it stays focusable and can show why. Real `disabled` removes it from tab order |
| Loading | Label replaced by 16 px spinner (or spinner + "Saving…"); **width locked** to avoid layout jump | `aria-busy="true"`; ignore extra clicks; restore focus after |
| Success (optional) | Brief check icon 1–1.5 s, then back to default | Announce via live region if not otherwise visible |
| Danger variant | `danger` fill only in confirm dialogs; otherwise outline or text button in danger colour | Never the default focus in a destructive dialog |

**Variants and hierarchy:** filled (1 per view) > tonal/subtle (`primary-subtle` bg, `primary` text) > outline (1 px `border-strong`) > text/ghost. Icon buttons: 32×32 desktop, 44/48 touch, icon 16–20 px, tooltip with name + shortcut.

## Text input

| State | Visual change | Behaviour |
|---|---|---|
| Default (empty) | 1 px `border-strong` (≥ 3:1), placeholder in `text-muted`, label **above** the field (not placeholder-only) | Label linked (`<label for>` / `AutomationProperties.LabeledBy`) |
| Hover | Border darkens one step, or bg +4 % | — |
| Focus | Border → `primary`, 2 px (Fluent: bottom border 2 px accent); caret visible | Do not move layout; keep 1 px → 2 px change inside the same box (use `box-shadow` or outline) |
| Filled | Text in `text`; clear (×) button appears in search fields | — |
| Read-only | No border or dashed border, normal text contrast, selectable | Focusable, announced as read-only |
| Disabled | 38 % opacity or muted bg | Not focusable |
| Error | Border + helper text in `danger`; **icon + message**, not colour alone; message says how to fix ("Use 8+ characters") | `aria-invalid="true"`, `aria-describedby` to message. Validate on blur or submit, not on every keystroke |
| Warning | Amber helper text + icon | Non-blocking |
| Success | Optional green check after async validation (username free) | — |
| Loading (async validate) | Small spinner inside trailing edge | — |
| Character count | "42/80" in `text-muted`, turns `danger` over the limit | Announce at thresholds only |

Password fields: show/hide toggle (eye icon, `aria-pressed`), allow paste, allow password managers (`autocomplete="current-password"` / `new-password`) — WCAG 3.3.8. See [[Accessibility and UX of Security Apps]]. Whole-form layout, validation timing and error wording: [[Forms and Validation UX]].

## Toggle switch, checkbox, radio

| State | Toggle switch | Checkbox | Radio |
|---|---|---|---|
| Off / unchecked | Track `border-strong` outline, thumb `text-muted` | 1 px box ≥ 3:1 | 1 px ring ≥ 3:1 |
| On / checked | Track `primary` fill, thumb `on-primary`, thumb slides 150–200 ms | `primary` fill + check glyph | Filled inner dot |
| Indeterminate | — | Dash glyph | — |
| Hover | Thumb grows ~1–2 px (Windows) or state layer | Box bg +8 % | Same |
| Pressed | Thumb stretches wider (Windows/iOS) | Darker | Darker |
| Focus | Ring around whole control | Ring | Ring |
| Disabled | 38 % | 38 % | 38 % |
| Applies | **Immediately** (no Save button needed) | On submit or immediately | On submit or immediately |

Rules: a toggle means "on now"; use a checkbox when the change waits for a Save button. Labels say what's on ("Start with Windows"), not a question. Touch target covers label + control (≥ 44/48).

## List item / table row

| State | Visual change |
|---|---|
| Default | Height 32 (dense) / 40 (default) / 48–56 (touch), 12–16 px horizontal padding |
| Hover | bg `surface-2` / +4–8 % |
| Pressed | +10 % |
| Selected | Accent bar 3 px on the leading edge (Windows NavigationView style) **or** `primary-subtle` bg + `primary` text; plus `aria-selected` |
| Focus | Ring inset 2 px (so it isn't clipped by scroll containers) |
| Multi-select | Checkbox appears on hover/selection mode |
| Disabled | Muted text, no hover |
| Dragging | Elevation +2, 2–3° tilt optional, placeholder gap where it will drop |
| Drop target | 2 px `primary` line or dashed outline |
| Swipe (touch) | Reveals actions at 25–40 % width; full swipe commits destructive action only with undo |

## Card (clickable)

- Default: `surface`, 1 px `border` (dark) or `shadow-1` (light), radius 8–16 px.
- Hover: elevation +1 (shadow-2) or border → `border-strong`; optional `translateY(-1px)`. Don't scale big cards (blurry text).
- Pressed: elevation back to 1, darker overlay.
- Focus: ring on the whole card. The whole card is one link; inner buttons need their own targets with `stopPropagation`.
- Selected (pickers): 2 px `primary` border + check badge top-right (not colour alone).
- Loading: skeleton blocks matching final layout (same heights), shimmer 1.2–1.5 s linear loop, disabled under reduced motion.

## Tabs, segmented control, navigation item

| State | Visual |
|---|---|
| Unselected | `text-muted` label, outlined icon |
| Hover | `text` label, +4 % bg |
| Selected | `text` or `primary` label, **filled** icon, 2–3 px indicator (bottom for top tabs, leading pill for nav rail / Windows NavigationView) that slides 200–250 ms |
| Focus | Ring; arrow keys move between tabs (roving tabindex), Tab key leaves the tab list |
| Disabled | Muted; Apple advises not to disable tab-bar items — show an empty state instead |
| Badge | Dot 6–8 px or count pill (max "99+"), only for things needing action |

## Slider

- Track 4 px (M3 Expressive uses thicker tracks, unverified exact), thumb 16–20 px desktop / 24–28 touch with a 44/48 hit area.
- Hover: thumb grows 2–4 px. Pressed/drag: value tooltip above thumb, thumb grows. Focus: ring on thumb; arrow keys ±1 step, PageUp/PageDown ±10 %, Home/End to limits.
- Disabled: 38 %. Show numeric value next to the slider for settings that matter (volume %, brightness) and allow typing an exact number.
- For a volume, brightness or image-filter slider, apply **live while dragging** (throttle to 30–60 updates/s) and commit on release.

## Dropdown / select / combo box

- Closed states = input states above, with a chevron.
- Open: menu at elevation 3, 4–8 px from the field, max height ~6–8 items then scroll, selected item checked, keyboard type-ahead, Esc closes and returns focus.
- Empty search results: "No matches for 'xyz'" with a clear action.

## Data states (screens and panels)

| State | What to show |
|---|---|
| Loading (< 1 s) | Nothing or subtle spinner after 300 ms |
| Loading (1–10 s) | Skeleton of the final layout, or spinner + label ("Scanning games…") |
| Loading (> 10 s) | Determinate progress with %/count, time estimate, **Cancel** |
| Empty (first run) | Illustration/icon 48–96 px, one sentence why it's empty, **one** primary action ("Add your first game") |
| Empty (filtered) | "No results" + clear filters button |
| Error (recoverable) | What happened, why if known, **Retry** button, keep user's input |
| Error (fatal) | Plain message, error code in small text, copy-details / report button |
| Offline | Banner at top or bottom, cached data marked stale, queued actions shown |
| Partial | Show what loaded; mark missing pieces inline |
| Success | Toast 4–6 s (or inline check); never only a colour change |
| No permission | Explain and link to the setting (e.g. "Run as admin needed for…") |

Art sizes, illustration style and copy for these states: [[Illustration and Empty-State Art Direction]].

## Game button / controller-focused element

| State | Visual (TV/console/Roblox) |
|---|---|
| Default | Chunky shape, ≥ 26 px text at 1080p console, outline or drop shadow for text over scenes |
| Focused (selected by D-pad) | Scale 1.05–1.10, bright border 3–4 px or glow, background brightens; optional idle pulse 1–1.5 s; move sound tick |
| Pressed | Scale 0.92–0.95 for ~80 ms then spring back, confirm sound, haptic tick |
| Disabled / locked | Desaturated, lock icon + reason ("Level 10"), still focusable so the reason can be read |
| New | "NEW" badge or dot that clears on focus/view |
| Affordable / not affordable (shop) | Price in normal vs `danger`-tinted text **plus** an icon; button still focusable, shows "Need 120 more" |
| Claimed / owned | Check mark + "Owned", muted |

Focus must never be lost: when a focused item disappears (sold, claimed), move focus to the next item, not to nothing. Remember focus per tab. See [[Game Input and Readability]] and [[Game Menus Inventory Shop and Onboarding]].

## Code

Not run — check before use.
```css
/* Button with every state, using tokens from the starter kit */
.btn {
  --_bg: var(--color-primary);
  --_fg: var(--color-on-primary);
  display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2);
  min-height: 36px; padding: 0 var(--space-4);
  border: 0; border-radius: var(--radius-md);
  background: var(--_bg); color: var(--_fg);
  font: 600 0.875rem/1.25rem var(--font-sans);
  transition: background-color var(--dur-fast) linear, transform var(--dur-fast) var(--ease-standard);
}
@media (pointer: coarse) { .btn { min-height: 44px; } }
.btn:hover        { --_bg: var(--color-primary-hover); }
.btn:active       { transform: scale(0.97); }
.btn:focus-visible{ outline: 2px solid var(--color-focus); outline-offset: 2px; }
.btn[aria-disabled="true"], .btn:disabled {
  opacity: 0.4; cursor: not-allowed; transform: none;
}
.btn[aria-disabled="true"]:hover { --_bg: var(--color-primary); }
.btn[aria-busy="true"] { pointer-events: none; }
.btn[aria-busy="true"] > .label { visibility: hidden; }          /* keeps width */
.btn[aria-busy="true"]::after {
  content: ""; position: absolute; width: 16px; height: 16px;
  border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
.btn { position: relative; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .btn { transition: none; } .btn:active { transform: none; }
  .btn[aria-busy="true"]::after { animation-duration: 1.5s; }
}

/* Input error state */
.field input { border: 1px solid var(--color-border-strong); border-radius: var(--radius-sm); }
.field input:focus-visible { outline: 2px solid var(--color-primary); outline-offset: -1px; }
.field input[aria-invalid="true"] { border-color: var(--color-danger); }
.field .error { color: var(--color-danger); display: flex; gap: var(--space-1); font-size: 0.875rem; }
```

Not run — check before use.
```xml
<!-- WPF: a button template with hover / pressed / focus / disabled via triggers (uses DynamicResource tokens) -->
<Style x:Key="PrimaryButton" TargetType="Button">
  <Setter Property="Foreground" Value="{DynamicResource OnPrimaryBrush}"/>
  <Setter Property="Background" Value="{DynamicResource PrimaryBrush}"/>
  <Setter Property="MinHeight" Value="32"/>
  <Setter Property="Padding" Value="16,0"/>
  <Setter Property="FocusVisualStyle" Value="{x:Null}"/>
  <Setter Property="Template">
    <Setter.Value>
      <ControlTemplate TargetType="Button">
        <Grid>
          <Border x:Name="Focus" CornerRadius="6" Margin="-3" BorderThickness="2"
                  BorderBrush="{DynamicResource FocusBrush}" Visibility="Collapsed"/>
          <Border x:Name="Bg" CornerRadius="{DynamicResource ControlRadius}" Background="{TemplateBinding Background}">
            <ContentPresenter Margin="{TemplateBinding Padding}" HorizontalAlignment="Center" VerticalAlignment="Center"/>
          </Border>
        </Grid>
        <ControlTemplate.Triggers>
          <Trigger Property="IsMouseOver" Value="True">
            <Setter TargetName="Bg" Property="Background" Value="{DynamicResource PrimaryHoverBrush}"/>
          </Trigger>
          <Trigger Property="IsPressed" Value="True">
            <Setter TargetName="Bg" Property="Opacity" Value="0.85"/>
          </Trigger>
          <Trigger Property="IsKeyboardFocused" Value="True">
            <Setter TargetName="Focus" Property="Visibility" Value="Visible"/>
          </Trigger>
          <Trigger Property="IsEnabled" Value="False">
            <Setter Property="Opacity" Value="0.4"/>
          </Trigger>
        </ControlTemplate.Triggers>
      </ControlTemplate>
    </Setter.Value>
  </Setter>
</Style>
```
`IsKeyboardFocused` also lights up on mouse click in some cases; for strict keyboard-only rings, keep `FocusVisualStyle` and restyle it instead. In WinUI 3 use `VisualStateManager` groups (`CommonStates`: Normal, PointerOver, Pressed, Disabled) and the built-in focus visuals (`UseSystemFocusVisuals="True"`).

Not run — check before use.
```lua
-- Roblox: controller-friendly focus + press feedback for an ImageButton
local TweenService = game:GetService("TweenService")
local function bindButtonStates(button: GuiButton, scaleObj: UIScale, stroke: UIStroke)
	local fast = TweenInfo.new(0.1, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
	local function to(scale: number, thickness: number)
		TweenService:Create(scaleObj, fast, { Scale = scale }):Play()
		TweenService:Create(stroke, fast, { Thickness = thickness }):Play()
	end
	button.SelectionGained:Connect(function() to(1.08, 4) end) -- gamepad focus
	button.SelectionLost:Connect(function() to(1.0, 0) end)
	button.MouseEnter:Connect(function() to(1.04, 2) end)
	button.MouseLeave:Connect(function() to(1.0, 0) end)
	button.MouseButton1Down:Connect(function() to(0.94, 2) end)
	button.MouseButton1Up:Connect(function() to(1.04, 2) end)
end
```

## State combinations and priority

Real controls are often in two states at once. When two states want to change the same property, the higher row wins.

| Priority | State | Owns |
|---|---|---|
| 1 | Disabled | Everything — no hover, no pressed; focus allowed only with `aria-disabled` |
| 2 | Loading / busy | Label slot and pointer events |
| 3 | Error | Border colour and helper text (focus ring still drawn **outside** the error border) |
| 4 | Pressed | Fill |
| 5 | Selected | Fill or indicator, text weight |
| 6 | Focus-visible | Ring only — never changes fill, so it combines with everything below it |
| 7 | Hover | Fill (lowest priority — touch devices never see it) |

Examples: selected + hover = selected fill with +4 % overlay; error + focus = danger border + focus ring 2 px outside it; disabled + selected = selected indicator at 38 % (users still need to see which option is chosen).

## Worked example

**Notes app sign-in: password field + Sign in button, then the notes list row — every state with exact values (WinUI 3 dark, kit tokens).**

Field (360 × 40 px, radius 4, padding 12 px, 14 px text):

| State | Border | Fill | Helper / extra | Timing |
|---|---|---|---|---|
| Default | 1 px `#767A82` (border-strong, 4.5:1 on `#0A0D13`) | `#0F1217` | Label "Password" 14 px above, placeholder `#9498A0` | — |
| Hover | 1 px `#9498A0` | `#15181E` | — | 83 ms fade |
| Focus | bottom 2 px `#99B5FE`, other sides 1 px | `#0F1217` | caret `#FAFAFB` | instant |
| Filled, hidden | as focus/default | — | eye button 32 × 32 at trailing edge, `aria-pressed="false"` | — |
| Caps Lock on | unchanged | — | Hint row: 16 px icon + "Caps Lock is on" `#EEA74B` | appears instantly, `LiveSetting="Polite"` |
| Error (wrong password) | 1 px `#FF958E` + 2 px focus ring outside when focused | `#0F1217` | "That password doesn't match this account." `#FF958E` 12 px + 16 px error icon; field keeps text selected so the user can retype | shake 320 ms, 3 cycles, ±5 px; no shake under reduced motion |
| Locked out (5 failures) | 1 px `#60636A` | `#0F1217` at 38 % | "Too many attempts. Try again in 0:30" with live countdown; Windows Hello still offered | — |
| Disabled (during sign-in) | — | 38 % | — | — |

Sign in button (360 × 40, radius 4, 14 px Semibold):

| State | Fill | Text | Notes |
|---|---|---|---|
| Default | `#99B5FE` | `#0A0D13` (9.6:1) | Is the default button: Enter in the field triggers it |
| Hover | `#C2D3FF` | `#0A0D13` | 83 ms |
| Pressed | `#6C91FE` (indigo 500) | `#0A0D13` | no scale (Fluent) |
| Focus | 2 px `#FAFAFB` outer + 1 px `#0A0D13` inner | — | Fluent double ring |
| Disabled (field empty) | `#99B5FE` at 38 % | — | `aria-disabled`, tooltip "Enter your password" |
| Loading (server check ~0.5–1 s) | `#99B5FE` | 16 px ring spinner + "Signing in…", width locked at 360 | spinner after 300 ms; field disabled; `aria-busy="true"` |
| Success | — | — | No check animation: go straight to the notes list in 200 ms fade (sign-in is a means, not a peak) |

Notes list row (56 px): default / hover `#15181E` / pressed `#1C1F25` / selected `#13225C` + 3 × 16 px pill `#99B5FE` / focus 2 px inset ring / multi-select checkbox appears on Ctrl+click / drag disabled (list order is sorted). Row actions (pin, copy link, open in new window) appear on hover **and** on focus, and are in the context menu (Shift+F10) for keyboard users. After deleting the selected note, focus moves to the next row (or previous if it was last) and a toast "Deleted 'Groceries' · Undo" stays 6 s.

Not run — check before use.
```xml
<!-- WinUI 3: error + caps-lock helpers under the field, announced to Narrator -->
<StackPanel Spacing="4" Width="360">
  <PasswordBox x:Name="PasswordInput" Header="Password" PasswordRevealMode="Peek"
               KeyDown="PasswordInput_KeyDown" PasswordChanged="PasswordInput_PasswordChanged"/>
  <StackPanel x:Name="CapsHint" Orientation="Horizontal" Spacing="6" Visibility="Collapsed"
              AutomationProperties.LiveSetting="Polite">
    <FontIcon Glyph="&#xE7BA;" FontSize="16" Foreground="#EEA74B"/>
    <TextBlock Text="Caps Lock is on" FontSize="12" Foreground="#EEA74B"/>
  </StackPanel>
  <StackPanel x:Name="ErrorRow" Orientation="Horizontal" Spacing="6" Visibility="Collapsed"
              AutomationProperties.LiveSetting="Assertive">
    <FontIcon Glyph="&#xEA39;" FontSize="16" Foreground="#FF958E"/>
    <TextBlock x:Name="ErrorText" FontSize="12" Foreground="#FF958E" TextWrapping="Wrap"/>
  </StackPanel>
  <Button x:Name="SignIn" Content="Sign in" Width="360" MinHeight="40"
          Style="{StaticResource AccentButtonStyle}" Click="SignIn_Click"/>
</StackPanel>
```
(Glyph code points are Segoe Fluent Icons Warning and ErrorBadge as remembered — **unverified**; check in the WinUI Gallery icon page.)

## What great looks like (state completeness acceptance)

- [ ] **Kitchen sink shows the full grid:** each component × {default, hover, pressed, focus-visible, selected, disabled, loading, error} × {light, dark, high contrast}.
- [ ] **No layout shift between states** (border width changes use `box-shadow`/outline or a reserved border; loading locks width).
- [ ] **Every state differs by more than colour** where it carries meaning (selected = indicator/weight/check; error = icon + text; disabled = reason).
- [ ] **Timings within the table:** hover ≤ 100 ms, pressed instant, release 100–150 ms, spinner after 300–500 ms.
- [ ] **Touch, keyboard and controller each reach every state** that matters (no hover-only actions).
- [ ] **Accessible state is exposed** (`aria-pressed`, `aria-selected`, `aria-expanded`, `aria-invalid`, `aria-busy`, `aria-disabled`; UIA patterns; SwiftUI traits; Compose semantics).
- [ ] **Sleek check:** state changes are subtle on desktop (4–8 % overlays, no scale on Fluent buttons) and bold on controller/TV (scale + border) — per [[What Makes a UI Feel Sleek - Patterns and Recipes]].

## More components (the ones AI drafts usually forget)

| Component | States and rules |
|---|---|
| **Tooltip** | Appears after 300–700 ms hover or immediately on keyboard focus; hides on Esc, blur, pointer leave (with ~100 ms grace so users can move into it); never holds essential info or interactive content; max ~60 characters |
| **Menu item** | Default, hover/focus (same visual — keyboard and mouse share the highlight), pressed, checked (check icon), disabled (muted + no highlight), submenu (chevron, opens on → or hover after ~200 ms), destructive (danger text) |
| **Chip / tag (filter)** | Unselected outline; selected tonal fill + check icon; hover overlay; focus ring; removable chips have a 24 px+ × button with its own name ("Remove 'Design'") |
| **Badge / count** | Hidden at 0; "99+" cap; announced as part of the parent's name ("Inbox, 3 unread") |
| **Toast** | Enter 200 ms, stay 4–6 s (longer if it has an action), pause on hover/focus, dismiss button, `role="status"` (or `alert` for errors), max 3 stacked |
| **Progress** | Indeterminate under ~2 s or unknown; determinate with % or "12 of 40" otherwise; paused/error states with colour + icon + text |
| **Skeleton** | Same size as content, low contrast (`#F4F4F5` light / `#1F1F1F`→`#262626` dark), pulse 1.2–1.5 s, static under reduced motion, `aria-hidden` + a single `role="status"` "Loading…" |
| **Avatar** | Image, fallback initials on a deterministic colour, broken-image fallback, presence dot with text alternative |
| **Link** | Underlined in body text (or 3:1 vs surrounding text + non-colour cue on hover/focus), visited optional, external icon when leaving the app |
| **Accordion / expander** | Collapsed/expanded with chevron rotation 150–200 ms, `aria-expanded`, whole header clickable |
| **Drag handle** | Grab cursor on hover, lifted state (elevation + scale 1.02), keyboard alternative (Space to pick up, arrows to move, Space to drop) |

## React + Tailwind v4 button with every state (no extra libraries)

Not run — check before use.
```tsx
import { forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";
const base =
  "relative inline-flex items-center justify-center gap-2 rounded-md font-medium select-none whitespace-nowrap " +
  "transition-[background-color,border-color,color,transform] duration-100 ease-out " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring " +
  "active:scale-[.98] aria-disabled:opacity-40 aria-disabled:pointer-events-none aria-busy:pointer-events-none " +
  "motion-reduce:transition-none motion-reduce:active:scale-100";
const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  secondary: "border border-border-strong bg-surface text-fg hover:bg-surface-2",
  ghost: "text-fg hover:bg-surface-2",
  danger: "bg-danger text-on-danger hover:brightness-95",
};
const sizes: Record<Size, string> = { sm: "h-7 px-2.5 text-xs", md: "h-9 px-3.5 text-sm", lg: "h-11 px-5 text-base" };

export const Button = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant; size?: Size; loading?: boolean; disabledReason?: string;
}>(function Button({ variant = "primary", size = "md", loading, disabledReason, className = "", children, onClick, ...rest }, ref) {
  const disabled = Boolean(disabledReason);
  return (
    <button ref={ref} type="button" {...rest}
      aria-disabled={disabled || undefined} aria-busy={loading || undefined}
      title={disabledReason} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      onClick={e => { if (disabled || loading) { e.preventDefault(); return; } onClick?.(e); }}>
      <span className={loading ? "invisible" : ""}>{children}</span>
      {loading && <span aria-hidden className="absolute size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}
    </button>
  );
});
```
`disabledReason` keeps the button focusable (so the reason can be read) — also show the reason in visible helper text, since `title` tooltips are not reliable on touch. Delay showing `loading` by 300 ms with a helper (see [[Laws of UX]] spinner timing hook).

## SwiftUI and Compose: reading the press/focus state

SwiftUI. Not run — check before use.
```swift
struct TileButtonStyle: ButtonStyle {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.isFocused) private var isFocused          // tvOS / keyboard focus
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .padding(16)
            .frame(minWidth: 44, minHeight: 44)
            .background(.background.secondary, in: .rect(cornerRadius: 12))
            .overlay(RoundedRectangle(cornerRadius: 12)
                .strokeBorder(isFocused ? Color.accentColor : .clear, lineWidth: 2))
            .opacity(isEnabled ? 1 : 0.4)
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.easeOut(duration: 0.12), value: configuration.isPressed)
    }
}
```

Compose. Not run — check before use.
```kotlin
@Composable
fun StateTile(selected: Boolean, enabled: Boolean, onClick: () -> Unit, content: @Composable () -> Unit) {
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val scale by animateFloatAsState(if (pressed) 0.97f else 1f, tween(100), label = "press")
    Surface(
        onClick = onClick, enabled = enabled, interactionSource = interaction,
        shape = RoundedCornerShape(12.dp),
        color = if (selected) MaterialTheme.colorScheme.secondaryContainer else MaterialTheme.colorScheme.surface,
        border = BorderStroke(if (focused) 2.dp else 1.dp,
            if (focused) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant),
        modifier = Modifier.graphicsLayer { scaleX = scale; scaleY = scale }
            .semantics { this.selected = selected }.heightIn(min = 48.dp),
    ) { Box(Modifier.padding(16.dp)) { content() } }
}
```

## Godot 4: one StyleBox per state

Not run — check before use.
```gdscript
# Apply to a Button (or put the same entries in a Theme resource for all buttons)
func style_button(b: Button, accent: Color) -> void:
	var normal := StyleBoxFlat.new()
	normal.bg_color = Color("#15181E"); normal.set_corner_radius_all(8)
	normal.set_border_width_all(1); normal.border_color = Color("#23272C")
	normal.content_margin_left = 16; normal.content_margin_right = 16
	var hover := normal.duplicate(); hover.bg_color = Color("#1C1F25")
	var pressed := normal.duplicate(); pressed.bg_color = Color("#23272C")
	var focus := StyleBoxFlat.new(); focus.draw_center = false
	focus.set_border_width_all(3); focus.border_color = accent; focus.set_corner_radius_all(10)
	focus.expand_margin_left = 3; focus.expand_margin_right = 3; focus.expand_margin_top = 3; focus.expand_margin_bottom = 3
	var disabled := normal.duplicate(); disabled.bg_color = Color("#15181E", 0.4)
	for pair in [ ["normal", normal], ["hover", hover], ["pressed", pressed], ["focus", focus], ["disabled", disabled] ]:
		b.add_theme_stylebox_override(pair[0], pair[1])
	b.add_theme_color_override("font_disabled_color", Color("#60636A"))
```
Godot draws the `focus` StyleBox on top of the current state, so it combines with hover/pressed like the priority table above.

## Second worked example: Discord message components with every state

Discord draws the buttons; your bot controls labels, styles, `disabled` and what happens after a click.

| Moment | Component state | Rule |
|---|---|---|
| Giveaway posted | "Enter (124)" Primary button, "Details" Secondary | Count in the label, updated by editing the message (rate-limit edits, e.g. ≤ 1 per 5 s) |
| User clicks Enter | Ephemeral reply "You're in. Good luck!" within 3 s; button label count updates later | Optimistic: confirm the click immediately, batch the count edit |
| Clicks again | Ephemeral "You're already entered. Leave giveaway?" with a Danger "Leave" button | Idempotent, explains state |
| Bot is slow (DB) | `deferUpdate`/defer reply within 3 s, then follow-up | Never let "This interaction failed" appear |
| Giveaway ended | Edit message: buttons `disabled: true`, label "Ended", winner mention in text | Disabled + reason in content |
| Error | Ephemeral "Couldn't enter: the giveaway requires the @Members role" | What happened + how to fix |
| Link button | "View rules" Link style | Link buttons don't send interactions |

Styles map: Primary (main action), Secondary (neutral), Success (confirm positive), Danger (destructive), Link (external), plus Premium/SKU buttons for purchases where supported (**check** current docs). See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] and examples in [[Discord Bot Dashboard and Website UI References]].

## Common AI mistakes with component states

| AI tends to… | Fix |
|---|---|
| Write only default + `hover:` classes | Add `focus-visible:`, `active:`, `aria-disabled:`, `aria-busy:` and data states |
| Use `disabled` without a reason | `aria-disabled` + visible reason |
| Swap border 1 px → 2 px on focus (layout jump) | Outline or `box-shadow` ring |
| Put hover effects on touch-only apps | State for pressed + focus; hover is a bonus |
| Animate `all` properties for 300 ms | Animate specific properties ≤ 100–150 ms |
| Make selected = a different background only | Add indicator/check/weight |
| Use one spinner for the whole page on button submit | Button-level busy state, keep the page usable |
| Remove focus after deleting an item | Move focus to the next/previous item |
| Copy Material ripples into WinUI/iOS | Platform-appropriate pressed states |

## Pitfalls

| Mistake | Fix |
|---|---|
| `outline: none` with no replacement | Use `:focus-visible` styling; never remove focus entirely |
| Focus ring same colour as the button fill | Offset the ring 2 px so it sits on the page background |
| Disabled buttons with no reason | Helper text or tooltip: "Connect a microphone to enable" |
| Spinner shrinks the button | Lock width, hide label with `visibility: hidden` |
| Spinner flashes for 50 ms responses | Delay spinner 300–500 ms |
| Error shown only as a red border | Add icon + message text |
| Hover-only actions (row actions appear on hover) | Also show on focus and in a context/overflow menu for touch and controller |
| Selected state = colour only | Add indicator bar, check or weight change |
| Controller focus too subtle | Scale + border + brightness; test at 3 m |
| Focus lost after deleting an item | Move focus to next/previous item |

## Checklist
- [ ] Each interactive component has default, hover, pressed, focus-visible, disabled and (where relevant) selected, loading and error states.
- [ ] Each screen has loading, empty, error and offline states designed.
- [ ] Focus ring ≥ 2 px and ≥ 3:1 on every background it can appear on.
- [ ] Disabled controls explain why.
- [ ] Loading never changes layout size.
- [ ] Controller focus visible from couch distance, focus never lost.
- [ ] ARIA / automation properties set: `aria-pressed`, `aria-selected`, `aria-invalid`, `aria-busy`, `aria-disabled` (or UIA equivalents).

## FAQ

**Should disabled buttons use `disabled` or `aria-disabled`?**
`aria-disabled="true"` when you need the control focusable so a tooltip can say why; real `disabled` when the reason is shown elsewhere. In WPF/WinUI, `IsEnabled="False"` removes focus, so put the reason in helper text.

**Why delay the spinner by 300 ms?**
Most responses finish quickly; a spinner that flashes for 80 ms reads as a glitch. Lock the button width at once, show the spinner only if still waiting after 300–500 ms.

**Does hover matter for touch and controller?**
No — they never see it, which is why nothing important may depend on hover. Controller users get the focus state instead, and it must be much bigger (scale 1.05–1.10 plus border).

**What colour should the focus ring be?**
A colour with ≥ 3:1 against both the control and the background it sits on. On the galaxy-neon theme cyan `#03EDF7` works on every surface step; on light themes use the primary 700 step.

**How do I handle error and focus at the same time?**
Keep the danger border and draw the focus ring 2 px outside it. Never replace the error colour with the focus colour, or the error vanishes as soon as the user tabs back in.

**Should I animate state changes?**
Colour changes in ≤ 100 ms, pressed instantly, release 100–150 ms. Anything longer feels laggy. See [[Motion and Micro-interactions]].

**Where do I find keyboard behaviour per component?**
[[UI Component Behaviour Specs - Inputs and Selection]] (buttons, fields, sliders, comboboxes) and [[UI Component Behaviour Specs - Navigation, Overlays and Data]] (tabs, menus, lists, grids).

**What is the minimum state set I must give an AI?**
Default, hover, pressed, focus-visible, disabled (with reason), loading (width locked), error (icon + text) and the empty/error data states. Paste the matching table from this note into the prompt.
**Should cards in a grid have shadows on hover?**
In sleek web apps, prefer border → `border-strong` plus a tiny background change; reserve shadows for floating layers. Lift (`translateY(-1px)` + soft shadow) suits marketing pages and pickers, not dense apps.

**How do I show "pressed" on a toggle button vs a normal button?**
A toggle button keeps a persistent "on" state (`aria-pressed="true"`, filled/tonal background, filled icon); a normal button only shows pressed while held.

**Do Discord buttons have hover/focus states I can style?**
No. Discord styles them; your job is the right style (Primary/Secondary/Success/Danger/Link), clear labels, disabling when done and fast responses.

## Unverified / changes fast
- Segoe Fluent Icons code points in the worked example are from memory — **unverified**.
- Material 3 state-layer opacities (8/10/10/16 %) and disabled 38 % / 12 % are from memory of M3 docs.
- M3 Expressive slider track thickness and shape-morphing pressed states vary by component version.
- Windows brush names per state are from WinUI theme resources; check your Windows App SDK version.
- Discord Premium/SKU button style and Components V2 details change; check the Discord developer docs.
- SwiftUI `\.isFocused` environment availability per platform (best on tvOS/macOS with keyboard focus).

## Real-world references
- [[UI Component Behaviour Specs - Inputs and Selection]] — keyboard maps, roles and WPF/WinUI/shadcn equivalents per input.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — states for tabs, menus, toasts, data grids and empty states.
- [[Screen Blueprints - Common App and Web Screens]] — sign-in, licence activation and Roblox shop with their required states.
- [[Reference Repos - Windows Desktop Apps]] — WPF UI control templates show full Fluent state sets.
- WinUI Gallery (every control's states live) — https://github.com/microsoft/WinUI-Gallery
- WAI-ARIA Authoring Practices patterns — https://www.w3.org/WAI/ARIA/apg/patterns/
- Material 3 states — https://m3.material.io/foundations/interaction/states/overview
- shadcn/ui components (focus-visible and disabled conventions on the web) — https://ui.shadcn.com/
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — micro-interaction table (hover %, press scale, switch timing) these states follow.
- [[Sleek SaaS and Web App UI References]] — buttons, inputs, tables and empty states in shipped SaaS.
- [[Sleek Desktop App UI References]] — Fluent state visuals in WinUI Gallery and Files.
- [[Sleek Game and Roblox UI References]] — controller focus states in polished game menus.
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] — states for Discord components.

## Sources
- W3C – Understanding SC 2.4.13 Focus Appearance (2 CSS px perimeter, 3:1 change; AAA; checked 2026-11): https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html
- W3C – Understanding SC 1.4.11 Non-text Contrast: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- W3C – Understanding SC 2.4.11 Focus Not Obscured (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
- WAI-ARIA Authoring Practices (button, tabs, slider, listbox patterns): https://www.w3.org/WAI/ARIA/apg/patterns/
- Microsoft Learn – Motion in Windows (83 ms fades, 167 ms exits; checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/motion
- Microsoft Learn – XAML theme resources (per-state fill brushes): https://learn.microsoft.com/en-us/windows/apps/develop/platform/xaml/xaml-theme-resources
- Material Design 3 – States: https://m3.material.io/foundations/interaction/states/overview
- Apple HIG – Tab bars (don't disable tab items): https://developer.apple.com/design/human-interface-guidelines/tab-bars
- NN/g – Response time limits (0.1 s / 1 s / 10 s): https://www.nngroup.com/articles/response-times-3-important-limits/
- Android Developers – Interactions (InteractionSource) in Compose: https://developer.android.com/develop/ui/compose/touch-input/user-interactions/handling-interactions
- Apple Developer – ButtonStyle: https://developer.apple.com/documentation/swiftui/buttonstyle
- Godot – StyleBoxFlat: https://docs.godotengine.org/en/stable/classes/class_styleboxflat.html
- Discord Developer Docs – Message components (button styles): https://discord.com/developers/docs/components/reference

## Related
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] — the colours these states use
- [[Motion and Micro-interactions]] — curves and durations
- [[Accessibility Checklist]] · [[UI Review Checklist]]
- [[Game Input and Readability]] · [[Game Menus Inventory Shop and Onboarding]]
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] — empty/loading states in context
- [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Sleek SaaS and Web App UI References]]
- [[Notifications, Toasts and Alerts - Designing a Feedback System]] — which feedback surface to use for each state
- [[Loading, Progress and Perceived Performance]] · [[Data Tables and Data Grid Design]] — loading states and table/grid states in depth
