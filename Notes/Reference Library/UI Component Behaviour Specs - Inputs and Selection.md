---
created: 2026-11-28
updated: 2026-11-30
verified: 2026-11-28
tags: [ui, components, accessibility, keyboard, aria, forms, reference-library]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Exact behaviour specs for 15 input and selection components (button, switch, checkbox, radio, text and search field, combobox, listbox, select, slider, spin button, date picker, colour picker, hotkey recorder, file picker, tag input): anatomy, states, keyboard maps, WAI-ARIA APG roles, focus, pointer, validation, WPF/WinUI/UIA and shadcn/Radix/Base UI equivalents, Roblox notes and common bugs."
use-when: ["building any form control from scratch or wrapping a library one", "an AI-generated input is missing keyboard support, labels or error states", "choosing between switch, checkbox, select, combobox or listbox", "mapping a web component to its WPF or WinUI control (or back)", "reviewing a control for screen reader and UI Automation support"]
stack: [html, aria, react, shadcn, radix, base-ui, tailwind, wpf, winui, xaml, uia, luau, roblox]
level: intermediate
---

# UI Component Behaviour Specs — Inputs and Selection

> [!summary] TL;DR
> - Use the native control first (`<button>`, `<input type="checkbox">`, `<select>`, WPF/WinUI built-ins). They already have the right keyboard map and accessibility tree. Only build custom when the native one cannot do the job, and then copy the WAI-ARIA APG keyboard map below exactly.
> - Composite widgets (radio group, listbox, toolbar, grid inside a picker) are **one Tab stop**. Arrow keys move inside them. Everything else is one Tab stop per control.
> - Every control needs a **visible label** that is also its accessible name, a visible `:focus-visible` ring (vault token `#99B5FE` on dark `#0A0D13`, 2px, 2px offset), and a hit area of at least 24×24 CSS px (WCAG 2.5.8). Aim for 40–48px on touch.
> - Errors: show the message next to the field and in a summary at the top on submit, keep what the user typed, link the message with `aria-describedby`, set `aria-invalid="true"`. Word it like GOV.UK: "Enter your email address", never "Invalid input".
> - Switch = takes effect now. Checkbox = applies when the form is saved. Radio = pick one of 2–7 visible options. Select = pick one of many, no typing. Combobox = type to filter or enter free text. Listbox = always-visible list.
> - Anything that needs dragging (slider, colour area, reorder) must also work with a single click/tap and with the keyboard (WCAG 2.5.7).

## Use this note when
- You are about to build or generate a form control and want it right first time.
- A control "works with the mouse" but not with Tab, arrows, Narrator/NVDA, a controller or touch.
- You need the WPF, WinUI, shadcn, Radix, Base UI or Roblox name for a control.

Read instead:
- Visual states and timings (hover colours, pressed scale, durations): [[Component State Matrix]].
- Form layout, when to validate, error copy in depth: [[Forms and Validation UX]] and [[Forms and Validation with React Hook Form and Zod]].
- Menus, tabs, dialogs, toasts, grids, drag and drop: [[UI Component Behaviour Specs - Navigation, Overlays and Data]].
- Whole screens built from these parts: [[Screen Blueprints - Common App and Web Screens]].

## How an AI should use this note

- **Open it before building or reviewing any input control** (button, switch, checkbox, radio, text field, combobox, listbox, select, slider, spin button, date picker, colour picker, hotkey recorder, file picker, tag input) in WPF, WinUI, the web or Roblox.
- **Read "Shared rules for every input" first,** then the component's section. Each section is a spec: anatomy, states, keyboard table, rules, ARIA, focus, platform notes, common bugs.
- **Turn the spec into acceptance criteria.** Every row in the keyboard table and every listed state becomes a checkbox in the task brief; "Common bugs" become test cases.
- **Use the "Windows", "Web" and "Roblox" paragraphs for platform equivalents** rather than inventing them, and the Equivalents cheat table to map web roles to WPF/WinUI controls.
- **Verify ARIA and platform APIs against the source** (APG, Microsoft Learn) linked in Sources when a detail matters; WCAG 2.2 AA is the target.
- **Cite like this:** "Hotkey recorder spec, UI Component Behaviour Specs - Inputs, section 13".

## Contents
- [[#Shared rules for every input]]
- [[#1. Button and toggle button]]
- [[#2. Switch]]
- [[#3. Checkbox and tri-state checkbox]]
- [[#4. Radio group]]
- [[#5. Text field and search field]]
- [[#6. Combobox and autocomplete]]
- [[#7. Listbox]]
- [[#8. Select]]
- [[#9. Slider and range slider]]
- [[#10. Spin button (number field)]]
- [[#11. Date picker]]
- [[#12. Colour picker]]
- [[#13. Hotkey / shortcut recorder]]
- [[#14. File picker and drop zone]]
- [[#15. Tag input (chips)]]
- [[#Decision guide]]
- [[#Pitfalls]]

---

## Shared rules for every input

These apply to all 15 components. Each section below only lists what is different.

### Labels and names
- Visible label above or left of the control. Placeholder text is **not** a label: it disappears when typing and usually fails contrast.
- Web: `<label for>` or wrap the input. If there is no visible text, `aria-labelledby` pointing to visible text, then `aria-label` as a last resort. All APG patterns say the same order.
- WPF: `AutomationProperties.Name` or `AutomationProperties.LabeledBy="{Binding ElementName=Label1}"`; a `Label` with `Target` gives an access key (`_Name`).
- WinUI: use the control's `Header` property where it exists (TextBox, ComboBox, ToggleSwitch, Slider, NumberBox, DatePicker). It sets the UIA name for you. Otherwise `AutomationProperties.Name`.
- Hint text sits between label and control and is linked with `aria-describedby` (web) or `AutomationProperties.HelpText` (XAML).

### Focus
- Show focus with `:focus-visible`, not `:focus`, so mouse clicks don't draw rings. Never `outline: none` without a replacement.
- Ring: 2px solid `#99B5FE` with 2px offset on dark surfaces `#0A0D13`/`#0F1217`; `#3654CF` on light. It must reach 3:1 against both the control and the background (WCAG 1.4.11, 2.4.13 is AAA).
- WinUI draws a two-tone system focus visual by default (`UseSystemFocusVisuals="True"`). Keep it. WPF uses `FocusVisualStyle`; the default dotted rectangle is weak, replace it with a proper border style keyed on `IsKeyboardFocused`.
- Focus order follows reading order. Don't use positive `tabindex`.

### Disabled vs read-only vs unavailable
| State | Focusable | In submit data | Announced | Use for |
|---|---|---|---|---|
| `disabled` (HTML attribute) | no | no | often skipped | an option that truly can't apply now |
| `aria-disabled="true"` | yes | yes (you must block) | "dimmed/unavailable" | keep discoverable, e.g. a Pay button with a reason shown |
| `readonly` | yes | yes | "read only" | values the user can copy but not change |

Prefer explaining *why* something is unavailable over silently disabling it. GOV.UK advises against disabled buttons on forms; let the user submit and show the errors.

### Target size and pointer
- WCAG 2.5.8 (AA): targets at least 24×24 CSS px, or spaced so a 24px circle around each doesn't overlap another.
- Comfortable sizes: Apple HIG 44×44 pt, Material 48×48 dp, Fluent controls are 32px tall (standard) with 40px+ for touch.
- Make the label clickable for checkboxes, radios and switches (native `<label>` does this).
- Use pointer events (`pointerdown`/`pointerup`) not separate mouse and touch handlers. Cancel an action if the pointer is released outside the target (WCAG 2.5.2 Pointer Cancellation): activate on up, not down.

### Validation and errors (all text-entry controls)
Based on the GOV.UK Design System error message and error summary components:
1. Validate on submit (and optionally on blur for format errors after the user has left the field). Don't shout while someone is still typing.
2. Show a red message under the label/hint, above the input, plus a red border on the input. Message starts with visually hidden "Error:" for screen readers.
3. On submit with errors, show an **error summary** at the top of the form: heading "There is a problem", one link per error that moves focus to the field, same wording as the inline message. Move focus to the summary. Prefix the page `<title>` with "Error: ".
4. Never clear what the user typed, passing or failing.
5. Wording: missing → an instruction ("Enter your email address"); wrong format → say what's needed ("Email address must include an @"); too long → the limit ("Name must be 35 characters or less"). Avoid "invalid", "valid", "please", "sorry", "oops", "forbidden", "illegal", and generic "This field is required".
6. Web wiring: `aria-invalid="true"` on the input, `aria-describedby="hint-id error-id"`.
7. WPF: `INotifyDataErrorInfo` on the view model; default template draws a red adorner, replace with an inline `TextBlock` bound to `(Validation.Errors)[0].ErrorContent`. Set `AutomationProperties.HelpText` or `ItemStatus` to the message so Narrator reads it.
8. WinUI: no built-in validation UI in WinUI 3 (it was removed before 1.0). Show a `TextBlock` under the control and set `AutomationProperties.FullDescription`/`HelpText`; use an `InfoBar` for form-level errors.

### Equivalents cheat table
| Component | WPF | WinUI 3 | UIA pattern(s) | shadcn | Radix | Base UI |
|---|---|---|---|---|---|---|
| Button | `Button`, `RepeatButton` | `Button`, `DropDownButton`, `SplitButton`, `RepeatButton`, `HyperlinkButton` | Invoke | Button, Button Group | (use `<button>`) | Button |
| Toggle button | `ToggleButton` | `ToggleButton`, `ToggleSplitButton` | Toggle | Toggle, Toggle Group | Toggle, Toggle Group | Toggle, Toggle Group |
| Switch | none (style a `ToggleButton`) | `ToggleSwitch` | Toggle | Switch | Switch | Switch |
| Checkbox | `CheckBox` | `CheckBox` | Toggle | Checkbox | Checkbox | Checkbox, Checkbox Group |
| Radio | `RadioButton` | `RadioButtons`, `RadioButton` | SelectionItem / Selection | Radio Group | Radio Group | Radio Group |
| Text field | `TextBox`, `PasswordBox` | `TextBox`, `PasswordBox`, `RichEditBox` | Value, Text | Input, Input Group, Textarea, Field | Label, Password Toggle Field (preview), One-Time Password Field (preview) | Input, Field, Fieldset, Form, OTP Field |
| Search | `TextBox` | `AutoSuggestBox` | Value | Input Group / Command | — | Autocomplete |
| Combobox | `ComboBox IsEditable="True"` | `ComboBox IsEditable`, `AutoSuggestBox` | ExpandCollapse, Value, Selection | Combobox | — (none) | Combobox, Autocomplete |
| Listbox | `ListBox` | `ListView`, `ItemsView` | Selection, SelectionItem, Scroll | (Command, or custom) | — | — |
| Select | `ComboBox` | `ComboBox` | ExpandCollapse, Selection | Select, Native Select | Select | Select |
| Slider | `Slider` | `Slider` | RangeValue | Slider | Slider | Slider |
| Spin button | none built in | `NumberBox` | RangeValue, Value | (Input) | — | Number Field |
| Date picker | `DatePicker`, `Calendar` | `CalendarDatePicker`, `DatePicker`, `CalendarView` | Value, Grid, Table | Calendar, Date Picker | — | — |
| Colour picker | none | `ColorPicker` | RangeValue (per slider) | — | — | — |
| File picker | `Microsoft.Win32.OpenFileDialog`, `OpenFolderDialog` (.NET 8+) | `FileOpenPicker` | n/a (system dialog) | (Input type file) | — | — |

shadcn/ui now lets each component page switch the primitive library between **Base UI**, **React Aria** and **Radix** (docs URLs `/docs/components/base/…`, `/aria/…`, `/radix/…`, checked 2026-11-28). Base UI is the default shown. Pick one primitive family per project; don't mix.

---

## 1. Button and toggle button

**Purpose.** Run an action now (button), or turn a mode on/off where the control itself shows the state (toggle button, e.g. Bold, Mute, "Pin window").

**Anatomy.** Container → optional leading icon → label → optional trailing icon / chevron (menu button) / spinner slot. Toggle button adds a pressed visual (filled or tinted).

**Variants.** Primary (one per view), secondary, subtle/ghost, destructive, icon-only, split button (main action + chevron menu), menu button (opens a menu), repeat button (fires while held, e.g. +/-).

**States.** Default, hover, pressed, focus-visible, disabled, loading (spinner, label kept or replaced by "Saving…", width locked), toggled on/off (toggle), expanded (menu button). Full visuals: [[Component State Matrix]].

**Keyboard (APG Button).**
| Key | Button | Toggle button | Menu button |
|---|---|---|---|
| Enter | activate | toggle | open menu, focus first item |
| Space | activate (on key up for native buttons) | toggle | open menu, focus first item |
| Down Arrow | — | — | (optional) open, focus first item |
| Up Arrow | — | — | (optional) open, focus last item |
| Escape | — | — | close menu, focus back to button |

**ARIA.**
- `role="button"` only if you cannot use `<button>`; then add `tabindex="0"` and handle both Enter and Space yourself.
- Toggle: `aria-pressed="true|false"`. The label must **not** change with the state ("Mute" stays "Mute"). If the label changes ("Play" → "Pause"), don't use `aria-pressed`.
- Menu button: `aria-haspopup="menu"` (or `true`), `aria-expanded`, `aria-controls` to the menu.
- Icon-only: `aria-label="Delete file"`, and a tooltip with the same text.
- Loading: keep the button focusable; set `aria-disabled="true"` and announce the result via a live region, not by changing the label alone.

**Focus.** After the action, focus stays on the button unless the action removes it (then move focus to a logical neighbour) or opens a dialog (focus goes into the dialog and returns to the button on close).

**Touch/pointer.** Activate on pointer up inside the target. Pressed visual on pointer down. No hover-only affordances on touch. Repeat button: start repeating after ~400ms hold, then every ~50–100ms.

**Validation.** Never disable the submit button to stop invalid forms; let it submit and show errors. Prevent double submit by setting a pending state and ignoring further clicks until the request settles.

**Windows.**
- WPF `Button` (Click, Command, `IsDefault` = Enter in the window, `IsCancel` = Escape closes dialog). `ToggleButton.IsChecked` (`bool?`). UIA: Invoke pattern; ToggleButton → Toggle pattern.
- WinUI `Button`, `AccentButtonStyle` for primary, `DropDownButton`, `SplitButton`, `ToggleSplitButton`, `RepeatButton` (`Delay`, `Interval`). Keyboard accelerators via `KeyboardAccelerators` with tooltip auto-hint.
- Narrator reads `AutomationProperties.Name`; for icon-only buttons with `SymbolIcon`/`FontIcon` content you must set it.

**Web.** shadcn `Button` (variants `default`, `secondary`, `outline`, `ghost`, `destructive`, `link`; `asChild` for links styled as buttons), `Toggle`, `Toggle Group` (single or multiple), `Button Group`. Radix `Toggle`, `Toggle Group` (roving focus). Base UI `Button` (supports `focusableWhenDisabled`), `Toggle`, `Toggle Group`.

**Roblox.** `TextButton`/`ImageButton`. Listen to `Activated` (fires for mouse, touch and gamepad A); `MouseButton1Click` misses gamepad. Set `Selectable = true` for gamepad navigation and give a custom `SelectionImageObject` so the selection ring matches your style. Turn off `AutoButtonColor` if you animate states yourself. Minimum touch size about 44px on phone after `UIScale`.

**Common bugs.**
- `<div onClick>` buttons: not focusable, Space/Enter dead. Use `<button type="button">`.
- Missing `type="button"` inside a form: every button submits the form.
- Link vs button confusion: navigates → `<a href>`; does something → `<button>`.
- Spinner replaces the label and the button shrinks, shifting layout. Lock the width.
- Toggle with changing label *and* `aria-pressed` → screen reader says "Pause, pressed" while playing.

---

## 2. Switch

**Purpose.** Turn a setting on or off **with immediate effect**, like a light switch. Microsoft's toggle-switch guidance and Apple HIG both reserve switches for instant changes; if the change only applies after "Save", use a checkbox.

**Anatomy.** Label (left, or above) → optional description → track → thumb → optional on/off text (WinUI `OnContent`/`OffContent`, default "On"/"Off").

**States.** Off, on, focus-visible, hover, pressed (thumb stretches slightly), disabled off, disabled on, busy (setting is applying; show a small spinner next to it, revert with an error if it fails).

**Keyboard (APG Switch).**
| Key | Action |
|---|---|
| Space | toggle |
| Enter | (optional) toggle |
| Tab | next control |

**ARIA.** `role="switch"` + `aria-checked="true|false"`, or `<input type="checkbox" role="switch">` (uses `checked`). APG: the label must not change when the state changes ("Wi-Fi", not "Wi-Fi on"/"Wi-Fi off").

**Focus.** Focus stays on the switch after toggling.

**Touch/pointer.** Tap anywhere on the row (label + switch) toggles. Dragging the thumb is optional; tapping must work (WCAG 2.5.7).

**Validation.** Switches rarely error. If applying fails (permissions, network), flip back and say why inline ("Couldn't turn on start with Windows. Check that the app is allowed in Startup apps.").

**Windows.** WinUI `ToggleSwitch` (`IsOn`, `Header`, `Toggled` event; UIA Toggle pattern). WPF has no switch: style a `ToggleButton` or `CheckBox` (WPF UI / lepoco, ModernWpf and the .NET 9 Fluent theme give ready styles; check each project's licence). Make sure your styled control still exposes the Toggle pattern (a styled `ToggleButton` does).

**Web.** shadcn `Switch`, Radix `Switch` (`checked`, `onCheckedChange`, renders a `button role="switch"` plus hidden input inside forms), Base UI `Switch`.

**Roblox.** Build from an `ImageButton` + thumb `Frame` tweened with `TweenService`. Save the setting through a RemoteEvent with server validation; update the UI optimistically and revert on failure.

**Common bugs.**
- Switch used inside a form with a Save button → users think it already saved.
- Label changes to "Enabled"/"Disabled" → double state announcements.
- Colour is the only on/off cue. Add thumb position and optional On/Off text; on dark galaxy themes keep the off-track border at 3:1 (`#5B6170` on `#0F1217` is a safe start; check with a contrast tool).
- Thumb animation runs even with reduced motion on. Honour `prefers-reduced-motion` / `UISettings.AnimationsEnabled`.

---

## 3. Checkbox and tri-state checkbox

**Purpose.** Independent yes/no choices, or picking several items from a list. Tri-state (mixed) is for a parent that summarises child checkboxes ("Select all").

**Anatomy.** Box → check mark / dash (mixed) → label → optional hint. Group: `fieldset` + `legend` ("Which notifications do you want?").

**States.** Unchecked, checked, mixed, focus-visible, hover, disabled (each of the three), error (group-level message above the options).

**Keyboard (APG Checkbox).**
| Key | Action |
|---|---|
| Space | toggle state (Enter does **not** toggle a checkbox) |
| Tab | next checkbox; each checkbox is its own Tab stop |

**Tri-state behaviour.** Parent shows mixed when some children are checked. Activating the parent checks all; again unchecks all. APG notes some implementations remember the previous partial set and restore it on a third activation; if you do this, make it predictable and document it. Base UI's `Checkbox Group` supports a parent checkbox with this behaviour.

**ARIA.** `role="checkbox"` + `aria-checked="true|false|mixed"`; native `<input type="checkbox">` uses `checked` and the JS-only `indeterminate` property. Group: `role="group"` + `aria-labelledby` (or `<fieldset><legend>`).

**Focus.** Stays on the box. In a list with a "Select all" parent, focus order: parent, then children.

**Touch/pointer.** Whole label is the hit area. Rows in lists: tapping the row may open the item while tapping the box selects it — make the box hit area at least 40px.

**Validation.** Errors belong to the group: "Select at least one notification type". GOV.UK error summary links to the first checkbox. A single required consent checkbox: "Select to confirm you agree to the terms".

**Windows.** WPF `CheckBox` with `IsThreeState="True"`; `IsChecked` is `bool?` where `null` = indeterminate. Careful: with `IsThreeState` users can click into the null state; for a "Select all" parent keep `IsThreeState="False"` and set `IsChecked = null` from code. WinUI `CheckBox` same model plus `Indeterminate` event. UIA Toggle pattern: `ToggleState.On/Off/Indeterminate`.

**Web.** shadcn `Checkbox`; Radix `Checkbox` (`checked: boolean | "indeterminate"`); Base UI `Checkbox` (`indeterminate` prop) and `Checkbox Group`.

**Roblox.** `ImageButton` with check image; keep state in a table, not in the image. Gamepad: A toggles.

**Common bugs.**
- Using a checkbox for an instant setting in a settings page with no Save button (use a switch), or a switch inside a Save form (use a checkbox).
- Enter toggles the custom checkbox and also submits the form.
- `indeterminate` set in HTML attribute (doesn't exist) instead of the DOM property.
- Parent state not recalculated when a child changes via code.

---

## 4. Radio group

**Purpose.** Choose exactly one option from 2–7 visible choices. More than about 7, or when space is tight, use a select. If "none" is a valid answer, include it as an explicit option.

**Anatomy.** Group label (`legend`) → hint → options (circle + label + optional description) → optional conditional reveal under the chosen option (GOV.UK pattern).

**States.** Unselected, selected, focus-visible, hover, disabled option, group error.

**Keyboard (APG Radio Group, not in a toolbar).**
| Key | Action |
|---|---|
| Tab / Shift+Tab | enter/leave the group; lands on the checked radio, or the first if none (some browsers land on the last with Shift+Tab when none checked) |
| Down / Right Arrow | move to next radio **and check it**; wraps last → first |
| Up / Left Arrow | move to previous radio and check it; wraps first → last |
| Space | check the focused radio if unchecked |

Inside a toolbar: arrows move focus only; Space (optionally Enter) checks.

**ARIA.** `role="radiogroup"` with a name (`aria-labelledby` to the visible label); each `role="radio"` with `aria-checked`. Native: `<fieldset>` + `<legend>` + `<input type="radio" name="x">` — same `name` is what makes the arrow-key group.

**Focus.** Roving tabindex: checked radio has `tabindex="0"`, others `-1`.

**Touch/pointer.** Full row tap target. Consider cards for big choices (plan pickers); a radio card is still a radio.

**Validation.** "Select if you want updates by email or text message". Never pre-select an option for a question where the user must actively choose (consent, plan with price).

**Windows.** WPF `RadioButton` grouped by shared `GroupName` or same parent panel. WinUI prefers the `RadioButtons` control (plural: `Items`/`ItemsSource`, `SelectedIndex`, `MaxColumns`, `Header`), which gives the single Tab stop and arrow selection. UIA: each option SelectionItem; group Selection.

**Web.** shadcn `Radio Group`, Radix `Radio Group` (roving focus, `loop`), Base UI `Radio Group`. Segmented control = `Toggle Group type="single"` *only* if it acts as a view switch; for form data use a radio group.

**Roblox.** Track selected option in a table; on gamepad use `NextSelectionUp/Down` to keep D-pad order sane.

**Common bugs.**
- WPF radios each take a Tab stop and arrow keys only move focus without checking. Wrap them in a container with `KeyboardNavigation.TabNavigation="Once"` and `KeyboardNavigation.DirectionalNavigation="Cycle"`, and check on focus if you want APG behaviour (**unverified**: test with your WPF version).
- Custom radios built from buttons with `aria-pressed` → read as toggle buttons.
- Tab entering an empty group goes to the last option.

---

## 5. Text field and search field

**Purpose.** Free text (name, email, notes) or a query.

**Anatomy.** Label → hint → error message (when present) → input (optional prefix/suffix: currency, unit, icon, clear button, show-password button) → character count (optional, live).

**States.** Empty, focused, filled, hover, disabled, read-only, error, success (only when it helps, e.g. "Username available"), loading (async check spinner in suffix).

**Keyboard.** Platform text editing (arrows, Home/End, Ctrl+arrows, Shift selection, Ctrl+A/C/V/X/Z). Enter submits a single-line field's form. Search: Enter runs search; Escape clears (native `type="search"` in Chromium) — if you add Escape-to-clear, make sure Escape still closes an enclosing dialog when the field is already empty.

**ARIA.** Native `<input>`/`<textarea>`. `aria-describedby` → hint + error ids. `aria-invalid`. `aria-required` or native `required` (also say "(optional)" in the label of optional fields instead of starring required ones — GOV.UK). Search: wrap in `<search>` element or `role="search"` landmark; label "Search" can be visually hidden if a magnifier and placeholder make it obvious, but keep an accessible name.

**Autocomplete and keyboards.** Use `autocomplete` tokens (`name`, `email`, `username`, `current-password`, `new-password`, `one-time-code`, `postal-code`, `tel`) — WCAG 1.3.5. `inputmode="numeric"` for digit codes; `type="email"`, `type="tel"`, `type="url"` for mobile keyboards. Don't use `type="number"` for codes, card numbers or phone numbers.

**Width.** Size the field to the expected answer (postcode short, address long). GOV.UK uses fixed-width classes for this; it hints what's expected.

**Password fields.** Show/hide button (`aria-pressed` or label change "Show password" ↔ "Hide password", pick one approach), allow paste, no maximum below 64 characters, no composition rules (NIST SP 800-63B). WinUI `PasswordBox.PasswordRevealMode="Peek"` gives the reveal button.

**Character count.** Show "You have 20 characters remaining", update via a polite live region after the user pauses typing (GOV.UK character count does this). Let people type past the limit and show the error, rather than silently truncating.

**Focus.** Don't auto-focus on page load except on single-purpose pages (search page, sign-in). Mobile auto-focus pops the keyboard and hides context.

**Touch/pointer.** 16px+ font on iOS web or Safari zooms the page on focus. Clear button ≥ 24px.

**Validation.** On submit and on blur for format; async checks debounced (300–500ms) and announced. Trim whitespace before validating emails/codes.

**Windows.** WPF `TextBox` (`UpdateSourceTrigger=PropertyChanged` for live validation; default for `Text` is `LostFocus`), `PasswordBox` (Password is not a dependency property — no binding by design; use an attached behaviour or read on submit). WinUI `TextBox` (`Header`, `PlaceholderText`, built-in clear "X" button, `InputScope` for touch keyboard, `IsSpellCheckEnabled`), `PasswordBox`, `RichEditBox`, `AutoSuggestBox` as the search box (`QueryIcon`, `QuerySubmitted`). UIA: Value pattern (and Text pattern for multi-line).

**Web.** shadcn `Input`, `Input Group` (prefix/suffix/buttons), `Textarea`, `Field` (label + description + error wiring), `Label`. Base UI `Field` (`Field.Label`, `Field.Description`, `Field.Error`, built-in validity), `Input`, `Form`. Radix `Label`, plus preview `Password Toggle Field` and `One-Time Password Field`. Pair with React Hook Form + Zod: [[Forms and Validation with React Hook Form and Zod]].

**Roblox.** `TextBox`: set `ClearTextOnFocus = false` (default true wipes what the player typed), read on `FocusLost(enterPressed)`, `PlaceholderText`, `MultiLine`, `TextEditable`. Any player-typed text shown to other players must go through `TextService:FilterStringAsync` on the server. On console, focusing a TextBox opens the on-screen keyboard.

**Common bugs.**
- Placeholder used as the label.
- Error text not linked → screen reader users never hear it.
- WPF validation adorner overlapping other controls or clipped by a `ScrollViewer` (wrap in `AdornerDecorator`).
- Masks that fight the user (cursor jumps, can't paste). Prefer accepting loose input and normalising.
- Search fires a request per keystroke without debounce or cancellation (race: late results overwrite newer).

---

## 6. Combobox and autocomplete

**Purpose.** A text input with a popup of suggestions: pick from a long list by typing (country, game, font), or type a free value with help.

**Anatomy.** Label → input → optional clear button → optional open/chevron button (not a Tab stop) → popup (`listbox`, or `grid`/`tree`/`dialog`) → option rows (icon, text, secondary text, match highlight) → empty state ("No matches for 'xyz'") → loading row → optional "Create 'xyz'" row.

**Autocomplete behaviours (APG).**
| Behaviour | What happens | `aria-autocomplete` |
|---|---|---|
| None | popup list doesn't change as you type | `none` |
| List, manual selection | list filters; typed text stays the value unless user picks | `list` |
| List, automatic selection | list filters, first match highlighted; becomes the value on blur unless changed | `list` |
| List + inline | as automatic, plus the rest of the match appears selected after the cursor | `both` |

Pick **manual selection** for free-text fields (search, tags); **automatic** for "must be one of the list" fields.

**Keyboard (APG Combobox, focus in input).**
| Key | Action |
|---|---|
| Down Arrow | open popup if closed; move into popup (first option, or option after the auto-selected one) |
| Up Arrow | (optional) move to last option |
| Alt+Down | (optional) open popup without moving focus |
| Alt+Up | (optional) return to input and close popup |
| Enter | accept selected option, close, cursor to end |
| Escape | close popup; (optional) if already closed, clear the input |
| Printable chars | type and filter |

**Keyboard (focus in listbox popup — DOM focus stays on input, see ARIA).**
| Key | Action |
|---|---|
| Down / Up Arrow | next / previous option (at ends: back to input or stop) |
| Enter | accept option, close, value into input |
| Escape | close, focus input; (optional) clear |
| Left / Right Arrow | back to input, move caret (editable) |
| Home / End | (optional) first/last option, or back to input caret start/end |
| Printable chars | back to input and type |
| Backspace / Delete | (optional) back to input and delete |

Grid popups add cell arrows, Page Up/Down, Ctrl+Home/End.

**ARIA.**
- Input: `role="combobox"`, `aria-expanded`, `aria-controls` (popup id), `aria-autocomplete`, `aria-activedescendant` (id of the highlighted option while the popup is open).
- Popup: `role="listbox"` (implicit `aria-haspopup="listbox"`); for `grid`/`tree`/`dialog` popups set `aria-haspopup` to that value.
- Options: `role="option"`, `aria-selected="true"` on the highlighted/current one.
- Results count: polite live region "5 results available" after filtering settles.

**Focus.** DOM focus never leaves the input for listbox/grid/tree popups (`aria-activedescendant` moves). For a dialog popup, focus moves into the dialog.

**Touch/pointer.** Tap option selects and closes. On mobile, popup must not be covered by the on-screen keyboard; prefer a full-screen picker sheet on small screens. Scroll inside popup must not close it.

**Validation.** If the value must be from the list, validate on blur/submit: "Select a country from the list". Keep the typed text so they can fix it. Async suggestions: show a loading row after ~300ms, show errors in the popup ("Couldn't load suggestions. Try again").

**Windows.** WPF `ComboBox IsEditable="True"` does prefix text search (`IsTextSearchEnabled`) but no filtering; for filtering build a `TextBox` + `Popup` + `ListBox` or use a library control. WinUI `AutoSuggestBox` (`TextChanged` with `args.Reason == AutoSuggestionBoxTextChangeReason.UserInput`, `SuggestionChosen`, `QuerySubmitted`) for search-style; `ComboBox IsEditable="True"` for pick-or-type. UIA: ExpandCollapse + Value + Selection.

**Web.** shadcn `Combobox` (Base UI version: `Combobox`, `ComboboxInput`, `ComboboxContent`, `ComboboxList`, `ComboboxItem`, `ComboboxEmpty`, groups, `multiple` with chips, `autoHighlight`, `showClear`). Base UI `Combobox` (must pick from list) and `Autocomplete` (free text with suggestions). Radix has **no** combobox; older shadcn recipes use `Popover` + `Command` — fine for "pick one", but it is a button that opens a searchable list, not a true editable combobox.

**Roblox.** Build with `TextBox` + `ScrollingFrame` of `TextButton`s; filter client-side; gamepad: D-pad from TextBox into results with `NextSelectionDown`.

**Common bugs.**
- Moving real DOM focus into options → caret lost, typing breaks.
- Popup open on focus with no typing (annoying for keyboard users tabbing through).
- Highlight on hover changes the value on blur (automatic selection triggered by mouse).
- Stale async results replacing fresh ones; always cancel with `AbortController` or check a request id.
- Escape closes the popup *and* the surrounding dialog in one press. Stop propagation when the popup consumed it.

---

## 7. Listbox

**Purpose.** An always-visible list of choices (single or multi-select): file list in a picker, layers panel, playlist, "available / selected" dual lists.

**Anatomy.** Label → list container (scrolls) → options (optional groups with headings) → optional empty state.

**States.** Option: default, hover, focused (keyboard cursor), selected, focused+selected, disabled. List: empty, loading, error.

**Keyboard (APG Listbox, vertical).**
| Key | Single-select | Multi-select (recommended model) |
|---|---|---|
| Tab into list | focus selected option, or first | focus first selected, or first (no selection change) |
| Down / Up Arrow | move focus (selection may follow focus) | move focus only |
| Home / End | first / last (strongly recommended over 5 options) | same |
| Type-ahead | jump to next option starting with typed chars (recommended over 7 options) | same |
| Space | — | toggle focused option |
| Shift+Down / Up | — | (optional) move and toggle |
| Shift+Space | — | (optional) select range from last selected |
| Ctrl+Shift+Home / End | — | (optional) select to first / last |
| Ctrl+A | — | (optional) select all (again to unselect) |

Alternative multi-select model (Windows Explorer style): plain arrows select only the focused option; Ctrl+arrows move without selecting; Ctrl+Space toggles; Shift+arrows extend. Desktop users expect this one on Windows. Pick one model per app.

**ARIA.** `role="listbox"` (named), `role="option"`, `aria-multiselectable="true"` for multi, `aria-selected` **or** `aria-checked` (not both), `role="group"` with a name for groups, `aria-setsize`/`aria-posinset` when virtualised, `aria-orientation="horizontal"` if horizontal.

**When not to use.** APG: options are read as flat strings, so no headings, links or buttons inside options. If rows contain buttons (delete, play), use a **grid** instead. Avoid options that all start with the same words.

**Focus.** Roving tabindex or `aria-activedescendant` on the container. Keep the focused option scrolled into view (`scrollIntoView({ block: "nearest" })`).

**Touch/pointer.** Click selects (single); Ctrl+click toggles, Shift+click ranges (multi). On touch, show checkboxes for multi-select because there is no Ctrl.

**Validation.** "Select at least one file". Error above the list.

**Windows.** WPF `ListBox` (`SelectionMode="Single|Multiple|Extended"`; Extended = Explorer model). WinUI `ListView` (`SelectionMode="None|Single|Multiple|Extended"`; Multiple shows checkboxes), `ItemsView` (newer, `ItemsRepeater`-based). Both virtualise by default. UIA: Selection + SelectionItem + Scroll.

**Web.** No shadcn/Radix listbox. Options: native `<select multiple size>` (ugly but correct), React Aria `ListBox`, or `Command` used inline. For rich rows, build a grid.

**Roblox.** `ScrollingFrame` + `UIListLayout`, `AutomaticCanvasSize = Enum.AutomaticSize.Y`. Highlight selection with a `UIStroke`.

**Common bugs.** Focus and selection treated as the same thing in multi-select; buttons nested in options; list loses scroll position after re-render; no type-ahead on a 300-item list.

---

## 8. Select

**Purpose.** Pick one value from a closed list without typing (sort order, language, monitor). If the list is long (>15) or users know what they want, a combobox is faster. For 2–5 options consider radios.

**Anatomy.** Label → trigger (shows current value or a neutral prompt like "Choose a monitor") → chevron → popup listbox → options (optional groups, separators, icons, check mark on current).

**States.** Closed, open, focus-visible, hover, disabled, error, placeholder (no value yet), option highlighted/selected/disabled.

**Keyboard (APG select-only combobox pattern).**
| Key | Closed | Open |
|---|---|---|
| Enter / Space | open | select highlighted, close |
| Down Arrow / Alt+Down | open (highlight current) | next option |
| Up Arrow | open | previous option |
| Home / End | open, first / last | first / last |
| Type-ahead | open and jump (or change value directly) | jump to match |
| Escape | — | close without change |
| Tab | next control | select highlighted, close, move on |

**ARIA.** Native `<select>` needs nothing. Custom: trigger `role="combobox"` (APG "select-only combobox"), `aria-expanded`, `aria-controls`, `aria-activedescendant`; popup `role="listbox"`.

**Focus.** Returns to the trigger after closing.

**Touch/pointer.** On phones, the native `<select>` gives the OS picker, which is the best experience. Radix/Base UI selects work on touch but are less familiar. shadcn offers `Native Select` for this reason.

**Validation.** No value chosen → "Select a monitor". Avoid a default value for required questions where a wrong default is harmful.

**Windows.** WPF `ComboBox` (non-editable), WinUI `ComboBox` (`Header`, `PlaceholderText`, `ItemsSource`, `SelectedItem`). Both: Alt+Down / F4 opens, type-ahead works. UIA: ExpandCollapse + Selection.

**Web.** shadcn `Select` and `Native Select`; Radix `Select` (`position="item-aligned"` default puts the current item over the trigger like macOS; `"popper"` drops below); Base UI `Select`.

**Roblox.** Dropdown = `TextButton` + hidden `ScrollingFrame`; set `ZIndex` high and close it on outside click via `UserInputService.InputBegan`. Gamepad: B closes.

**Common bugs.** Popup clipped by `overflow: hidden` parents (portal it); the WPF `ComboBox` popup on the wrong monitor in multi-DPI setups; onChange firing while arrowing through a closed native select (Windows Chromium changes value on arrow keys — don't trigger heavy work on every change).

---

## 9. Slider and range slider

**Purpose.** Choose a value from a continuous or stepped range where the exact number matters less than the feel (volume, brightness, zoom). Pair with a number field when exact values matter.

**Anatomy.** Label → value readout (and/or editable number field) → track → filled range → thumb(s) → optional ticks/labels at min/max → optional tooltip on drag.

**States.** Default, hover (thumb grows), focus-visible on the thumb, dragging, disabled, read-only, error (rare).

**Keyboard (APG Slider).**
| Key | Action |
|---|---|
| Right / Up Arrow | +1 step |
| Left / Down Arrow | -1 step |
| Page Up / Page Down | (optional) larger step (e.g. 10%) |
| Home / End | minimum / maximum |

Multi-thumb: each thumb is its own Tab stop; tab order stays fixed even if thumbs cross visually.

**ARIA.** Thumb `role="slider"`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax`, `aria-valuetext` when the number isn't friendly ("50%", "Monday", "-3 dB"), `aria-orientation="vertical"` if vertical, label via `aria-labelledby`. Range slider: update each thumb's dependent min/max as the other moves (lower thumb's max follows upper thumb's value, and vice versa).

**Focus.** On the thumb, never the track.

**Touch/pointer.** Tap anywhere on the track moves the thumb there (this is the WCAG 2.5.7 single-pointer alternative to dragging). Thumb hit area ≥ 24px even if drawn smaller. Use pointer capture (`setPointerCapture`) so drags continue outside the track. Vertical page scroll on touch should not be hijacked by a horizontal slider: set `touch-action: pan-y` on horizontal sliders.

**Validation.** Clamp to range; snap to step. If live-applying a heavy effect (display settings), throttle updates (e.g. every 50ms) and apply final value on release.

**Windows.** WPF `Slider` (`Minimum`, `Maximum`, `SmallChange` = arrow step, `LargeChange` = Page step, `TickFrequency`, `IsSnapToTickEnabled`, `IsMoveToPointEnabled` — **default false**, set true so clicking the track jumps there). WinUI `Slider` (`StepFrequency`, `SnapsTo`, `Header`, `ThumbToolTipValueConverter`). Range: neither has one built in; Windows Community Toolkit has `RangeSelector` for WinUI. UIA: RangeValue pattern (`SmallChange`/`LargeChange` exposed).

**Web.** shadcn `Slider`, Radix `Slider` (`value` is an array, so `[20, 80]` gives a range slider; `minStepsBetweenThumbs`; `onValueCommit` for release), Base UI `Slider`. Native `<input type="range">` is fine for single thumbs.

**Roblox.** No slider instance. Use a `Frame` track + `ImageButton` thumb; drag with `UIDragDetector` or `UserInputService.InputChanged`; map `(mouseX - track.AbsolutePosition.X) / track.AbsoluteSize.X`. Gamepad: when selected, D-pad left/right changes the step (bind with `ContextActionService` while selected).

**Common bugs.** Value readout not updated for screen readers (missing `aria-valuetext`); WPF slider firing `ValueChanged` hundreds of times during drag with expensive handlers; thumb jumps on first click because offset from thumb centre isn't kept; range thumbs can be dragged past each other and break the min/max wiring.

---

## 10. Spin button (number field)

**Purpose.** Enter an exact number in a known range (FPS cap, hotkey delay, quantity), with step buttons.

**Anatomy.** Label → decrement button → text input → increment button → unit suffix ("ms", "%") → hint with range ("Between 30 and 360").

**States.** Default, focused, hover on steppers, at min (decrement disabled-looking but keep focusable logic simple), at max, error (out of range or not a number), disabled.

**Keyboard (APG Spinbutton).**
| Key | Action |
|---|---|
| Up Arrow | increase one step |
| Down Arrow | decrease one step |
| Page Up / Page Down | (optional) larger step |
| Home / End | set to min / max (if defined) |
| Typing | edit text directly; focus stays in the field |

**ARIA.** `role="spinbutton"` on the input, `aria-valuenow`, `aria-valuemin`, `aria-valuemax`, `aria-valuetext` (e.g. "120 frames per second"), `aria-invalid="true"` when out of range. The +/- buttons are `tabindex="-1"` (keyboard uses arrows) with labels "Increase", "Decrease".

**Focus.** Stays in the input when clicking steppers (prevent focus moving to the button, or move it back).

**Touch/pointer.** Stepper buttons ≥ 40px on touch; press-and-hold repeats. Mobile keyboard via `inputmode="decimal"` or `"numeric"`.

**Validation.** Allow typing freely, validate on blur/submit: "FPS cap must be between 30 and 360". Accept locale decimal separators (UK and US `.`, many EU locales `,`). Don't clamp silently while typing — "3" on the way to "30" would become the min.

**Windows.** WinUI `NumberBox` (`Minimum`, `Maximum`, `SmallChange`, `LargeChange`, `SpinButtonPlacementMode="Inline|Compact|Hidden"`, `ValidationMode="InvalidInputOverwritten"`, `AcceptsExpression` lets users type `100*2`, `NumberFormatter` for decimals). WPF has no number box; use WPF UI's `NumberBox` or a `TextBox` + two `RepeatButton`s. (The Extended WPF Toolkit `IntegerUpDown` exists, but check its current licence before shipping a paid app — **unverified**.) UIA: RangeValue.

**Web.** Base UI `Number Field` (proper spinbutton, scrub area, locale formatting). shadcn: no dedicated component; use Base UI or `Input`. Native `<input type="number">` problems: mouse wheel changes the value while scrolling the page, accepts `e`, `+`, `-`, empty string when invalid, inconsistent screen reader output — fine for internal tools, not for polished UI.

**Roblox.** `TextBox` + two buttons; validate with `tonumber()`, clamp server-side.

**Common bugs.** Type=number used for things that aren't quantities (phone, card, OTP); float rounding showing `0.30000000000000004` (round to step precision); clamping on every keystroke.

---

## 11. Date picker

**Purpose.** Pick a date (or range). Choose the pattern by the kind of date:
| Date kind | Best control |
|---|---|
| Memorable (date of birth, passport issue) | three text fields Day / Month / Year (GOV.UK date input) — no calendar |
| Near future/past (booking, report range) | text field + calendar button popup (APG date picker dialog) |
| Approximate ("last 7 days") | select / segmented presets + custom range |
| Time | separate time field; WinUI `TimePicker` |

**Anatomy.** Label → hint ("For example, 27 3 2007" or "dd/mm/yyyy") → text input → "Choose date" button (calendar icon, named) → dialog: month/year heading (live), previous/next month and year buttons, grid of days (week header with full day names via `abbr`), today marker, selected marker, disabled dates, OK/Cancel (optional).

**States.** Empty, typed, valid, invalid, open, day: default/hover/focused/selected/today/disabled/out-of-month/in-range (range picker).

**Keyboard (APG Date Picker Dialog example).**
| Where | Key | Action |
|---|---|---|
| Choose date button | Enter / Space | open dialog; focus selected date, or today |
| Dialog | Escape | close, focus back to button |
| Dialog | Tab / Shift+Tab | move through prev/next buttons, grid, OK/Cancel; wraps |
| Grid | Right / Left Arrow | next / previous day |
| Grid | Down / Up Arrow | same day next / previous week |
| Grid | Home / End | first / last day of the week |
| Grid | Page Up / Page Down | previous / next month (same day number, or last day if missing) |
| Grid | Shift+Page Up / Shift+Page Down | same month previous / next year |
| Grid | Enter / Space | select date, close, update input and button name |

**ARIA.** Dialog `role="dialog"` + `aria-modal="true"` + `aria-label` ("Choose date"); grid `role="grid"` (a `<table>`) with `aria-labelledby` to the month heading; roving `tabindex` on day cells; `aria-selected="true"` on the selected day; `aria-live="polite"` on the month/year heading. Button name updates to include the chosen date ("Change date, 28 November 2026").

**Focus.** Into the grid on open; back to the button on close.

**Touch/pointer.** Day cells ≥ 40px on touch; native `<input type="date">` on mobile web is acceptable and gives the OS wheel/calendar.

**Validation.** Parse what people type: "28/11/2026", "28 11 2026", "28 Nov 2026". Follow the user's locale order: day/month/year in the UK and most of Europe, month/day/year in the US, year-month-day in ISO and East Asian locales — never guess. Messages (GOV.UK style): "Date of birth must include a month", "Date of birth must be in the past", "Date must be a real date".

**Windows.** WPF `DatePicker` (`SelectedDateFormat`, `DisplayDateStart/End`, `BlackoutDates`) + `Calendar`. WinUI `CalendarDatePicker` (best general picker), `DatePicker` (spinner columns — good for known dates like birthdays), `CalendarView` (inline, multi-select). Culture follows `CultureInfo.CurrentCulture` / app language.

**Web.** shadcn `Calendar` (built on React DayPicker) and `Date Picker` (Popover + Calendar recipe, with range mode). No Radix/Base UI calendar.

**Roblox.** Rarely needed; for events use server time (`os.time()` / `DateTime.now()` on the server), never the client clock.

**Common bugs.** Storing local midnight as UTC and showing the previous day for users east of UTC (UK in BST, most of Europe, Asia); week start hard-coded to Sunday (UK and most of Europe start on Monday, the US on Sunday — take it from the locale); popup with no keyboard support; disabled dates not explained ("Fully booked"); `new Date("2026-11-28")` parsed as UTC but `new Date(2026, 10, 28)` local — month is 0-based. See [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]].

---

## 12. Colour picker

**Purpose.** Choose a colour: theme accent, RGB lighting, overlay tint.

**Anatomy.** Swatch preview (current vs new) → 2D saturation/value area with a draggable handle → hue slider → optional alpha slider → text inputs (hex, and/or R G B / H S L) → preset swatches (theme palette, recent colours) → optional eyedropper button.

**States.** Default, dragging, focused handle, invalid hex, disabled, preset selected.

**Keyboard.** No APG pattern for the whole widget. Build it from APG parts:
| Part | Pattern | Keys |
|---|---|---|
| 2D area | two-axis slider (`role="slider"` with `aria-valuetext` "Saturation 80%, brightness 60%"), or split into two sliders | Left/Right = saturation, Up/Down = brightness, Shift+arrows = bigger steps |
| Hue / alpha | slider | arrows, Page Up/Down, Home/End |
| Hex field | text field | type; validate on blur/Enter |
| Swatches | radio group | arrows move and select |

**ARIA.** Name every slider ("Hue", "Opacity"); `aria-valuetext` in human terms ("Hue 210 degrees, blue"). Announce the chosen colour by name if you have a naming helper, plus hex.

**Focus.** Handle in the 2D area is focusable; on open, focus the hex field or the area.

**Touch/pointer.** Tap anywhere in the area or hue bar jumps there (WCAG 2.5.7 lists colour wheels: allow tapping and numeric inputs). Prevent page scroll while dragging inside the area (`touch-action: none` on the area only).

**Validation.** Accept `#RGB`, `#RRGGBB`, `#RRGGBBAA`, with or without `#`, any case. Show contrast warning when the chosen accent fails 3:1 / 4.5:1 against the theme background (`#0A0D13`).

**Windows.** WinUI `ColorPicker` (`Color`, `IsAlphaEnabled`, `ColorSpectrumShape="Box|Ring"`, `IsHexInputVisible`, `IsMoreButtonVisible`). WPF: none built in; use a library or build one. UIA: each part exposes RangeValue.

**Web.** Native `<input type="color">` (OS dialog, no alpha). Custom: `react-colorful` (tiny, accessible sliders). `EyeDropper` API is Chromium-only — feature-detect `"EyeDropper" in window`. No shadcn/Radix/Base UI colour picker.

**Roblox.** Build with `Color3.fromHSV(h, s, v)`; area is an `ImageLabel` with a white→hue gradient (`UIGradient`) and a black overlay gradient. Save as hex string with `Color3:ToHex()`.

**Common bugs.** Converting between HSV and RGB on every render and drifting the hue when saturation hits 0 (keep HSV as the source of truth while editing); hex input applying on every keystroke and jumping the handle; no keyboard support for the 2D area.

---

## 13. Hotkey / shortcut recorder

**Purpose.** Let a user set a global or in-app keyboard shortcut (toggle overlay, push-to-talk). Full build blueprint: [[Reusable Feature Blueprints]] section 9; registration code: [[Tray Startup Single Instance and Hotkeys]].

**Anatomy.** Label ("Toggle overlay") → recorder field showing keycaps (`Ctrl` `Shift` `F9`) → "Record"/"Change" button or click-to-record field → clear button → reset to default link → conflict/error message.

**States.** Idle (shows current shortcut or "Not set"), recording ("Press a shortcut… Esc to cancel"), captured-pending (shows keys while modifiers held), saved, conflict ("Ctrl+Shift+F9 is already used by another app"), invalid ("Add Ctrl, Alt, Shift or Win to the key"), disabled.

**Keyboard.**
| Key (while recording) | Action |
|---|---|
| Modifier(s) + key | capture and save (finish on key down of the non-modifier) |
| Escape | cancel recording, keep old value (so Escape alone can't be recorded; allow it only with a modifier if you must) |
| Backspace / Delete | clear the shortcut (set to "Not set") |
| Tab | leave recording mode unchanged (don't trap Tab) |
| Enter / Space (idle) | start recording |

**Rules.**
- Require at least one modifier plus a non-modifier key for global hotkeys; allow F13–F24 and media keys alone.
- Display order: Ctrl, Alt, Shift, Win, then key (Windows convention). Use key names users see on keycaps ("PgUp", "Num 5").
- Reserved/avoid: F12 is reserved for the debugger by `RegisterHotKey`; Win+L, Ctrl+Alt+Del can't be taken; avoid Win+letter combos Windows uses; avoid Alt+F4, Ctrl+C/V/X/Z.
- Detect conflicts: `RegisterHotKey` fails with `ERROR_HOTKEY_ALREADY_REGISTERED` (1409) — show the conflict message and keep recording open. Use `MOD_NOREPEAT`.
- Record by **virtual key + scan code** so other keyboard layouts (AZERTY, QWERTZ, non-Latin) still work; show the label from the current layout.

**ARIA.** No APG pattern. Use a `<button>` that toggles recording (`aria-pressed` while recording, or label change "Record shortcut" → "Recording…") with `aria-describedby` pointing to instructions. Announce the captured value via a polite live region ("Shortcut set to Control Shift F9"). Screen readers intercept many keys in browse mode; in a native app Narrator passes most through to a focused control.

**Focus.** Stays on the recorder; after capture, keep focus there so the user hears the result.

**Touch/pointer.** Not applicable for capture; provide a dropdown of common presets for users without a keyboard handy.

**Windows.** No built-in WPF/WinUI control. WPF: `TextBox` with `PreviewKeyDown`, read `e.Key == Key.System ? e.SystemKey : e.Key` (Alt combos arrive as `Key.System`), `Keyboard.Modifiers`. WinUI: handle `PreviewKeyDown` on a custom control, `InputKeyboardSource.GetKeyStateForCurrentThread(VirtualKey.Control)`. Expose UIA name and value (Value pattern with the text "Ctrl+Shift+F9").

**Web.** In-app only (browsers can't set global hotkeys). Listen to `keydown`, use `event.code` for position, `event.key` for display; `preventDefault()` while recording. Some combos (Ctrl+W, Ctrl+T, Ctrl+N) can't be captured in browsers.

**Roblox.** Keybinds via `ContextActionService:BindAction` with `Enum.KeyCode`; let players rebind for keyboard and gamepad separately; save to DataStore as KeyCode names.

**Common bugs.** Recording fires the app's existing shortcut; Alt combos missed in WPF (`Key.System`); AltGr reported as Ctrl+Alt on European layouts; recorder traps focus so Tab can't leave; saved hotkey not re-registered after sleep/resume or Explorer restart.

---

## 14. File picker and drop zone

**Purpose.** Choose files/folders from disk, or drop them on the app.

**Anatomy.** Label → hint (types, max size: "PNG or JPG, up to 10 MB") → "Choose file" button → drop zone (optional, larger area: "or drop file here") → selected file list (name, size, progress, remove button) → error per file.

**States.** Empty, drag-over (zone highlight), uploading (progress per file), uploaded, error (per file: too big, wrong type, virus scan failed, network), disabled.

**Keyboard.** Button: Enter/Space opens the system dialog. Drop zone is **not** a keyboard target by itself — the button is the keyboard and single-pointer path (WCAG 2.5.7). File list: each "Remove" button is a Tab stop, named "Remove photo.png".

**ARIA.** Native `<input type="file">` (visually styled via a `<label>` or button that calls `input.click()`); `accept` for types (a hint, not security); `multiple`. Upload progress: `role="progressbar"` per file or a polite live region "photo.png uploaded". Errors linked to the input.

**Focus.** After the dialog closes, focus returns to the button. After removing a file, focus moves to the next file's remove button or back to the button.

**Touch/pointer.** On mobile web, the file input offers camera/photos; `capture` attribute forces camera. Drag-over styles must not flicker when dragging over child elements (count `dragenter`/`dragleave` or use `pointer-events: none` on children during drag).

**Validation.** Check type and size client-side for speed, **always** re-check server-side (content sniffing, not file extension). GOV.UK-style messages: "The selected file must be a PNG or JPG", "The selected file must be smaller than 10 MB", "The selected file is empty". Keep other files when one fails.

**Windows.** WPF `Microsoft.Win32.OpenFileDialog` (`Filter = "Images|*.png;*.jpg"`, `Multiselect`), `OpenFolderDialog` (.NET 8+), `SaveFileDialog`. Drop: `AllowDrop="True"`, handle `DragOver` (set `e.Effects`) and `Drop` (`DataFormats.FileDrop`). WinUI `FileOpenPicker`/`FolderPicker` from `Windows.Storage.Pickers` need `InitializeWithWindow.Initialize(picker, hwnd)` in desktop apps and fail when the app runs elevated (admin); Windows App SDK 1.8 added `Microsoft.Windows.Storage.Pickers` that take a `WindowId` (**unverified**: check current docs before relying on it). Drop: `AllowDrop`, `DragOver` (`AcceptedOperation`), `Drop` (`e.DataView.GetStorageItemsAsync()`).

**Web.** No shadcn/Radix/Base UI file component; use native input + `react-dropzone` or a hand-rolled zone. For big files: chunked/resumable upload (tus, S3 multipart) with per-file progress.

**Roblox.** Players can't pick local files. Use asset IDs or in-game creation tools.

**Common bugs.** Drop zone only (no button) → keyboard and some touch users stuck; `accept` trusted as security; huge file read into memory to preview; drag-over highlight stuck on after dropping outside; WPF drop not firing because `Background` is null (set `Transparent` so hit-testing works).

---

## 15. Tag input (chips)

**Purpose.** Enter several short values in one field: tags, email recipients, game filters.

**Anatomy.** Label → container (looks like one input) → chips (text + remove "x" button) → text input at the end → suggestion popup (combobox) → hint ("Press Enter or comma to add") → counter if limited.

**States.** Empty, typing, suggestion open, chip focused, chip invalid (red outline, e.g. bad email), max reached, disabled.

**Keyboard.** No APG pattern; this map combines the combobox pattern with common practice (Gmail, GitHub labels):
| Key | Where | Action |
|---|---|---|
| Enter / comma / Tab (if text present) | input | commit text as a chip (Tab: commit then move on, only if you document it) |
| Backspace | empty input | focus (or select) last chip; second Backspace removes it |
| Left Arrow | caret at start | move focus to last chip |
| Left / Right Arrow | chip | move between chips; Right from last chip returns to input |
| Delete / Backspace | chip | remove chip, focus next chip or input |
| Down Arrow / Enter | input with popup | as combobox |
| Escape | popup open | close popup |
| Paste | input | split on commas/newlines/semicolons into chips |

**ARIA.** Input is a `combobox` when suggestions exist. Chips in a `role="list"` (or `listbox` if selectable) labelled "Selected tags", each with a real `<button aria-label="Remove tag racing">`. Live region: "racing added", "racing removed", "Maximum of 10 tags".

**Focus.** Never lose focus on removal; move to neighbour chip or the input.

**Touch/pointer.** Remove buttons ≥ 24px hit area even if the "x" is drawn at 12px. Tap the container to focus the input.

**Validation.** Per-chip validation on commit (invalid chip stays, marked, with message "jo@ is not a full email address"). Deduplicate case-insensitively. Limit length and count.

**Windows.** WinUI: no built-in; Windows Community Toolkit `TokenizingTextBox` (**unverified** for the current toolkit version). WPF: custom `ItemsControl` of chips + `TextBox` in a `WrapPanel`.

**Web.** shadcn `Combobox` with `multiple` (`ComboboxChips`, `ComboboxChip`, `ComboboxChipsInput`), Base UI `Combobox multiple`. Radix: none.

**Roblox.** Filter chips for inventories: `UIGridLayout`/`UIListLayout` with `FillDirection = Horizontal` and wrapping (`UIListLayout.Wraps = true`).

**Common bugs.** Backspace in empty input instantly deletes a chip with no warning; chips announced as plain text without a way to remove; paste of "a, b, c" creating one chip "a, b, c"; duplicate chips.

---

## Decision guide

| If you need… | Use | Not |
|---|---|---|
| An instant on/off setting | Switch | Checkbox, toggle button |
| On/off saved with a form | Checkbox | Switch |
| One of 2–7 options, all visible | Radio group | Select |
| One of 8+ options, no typing | Select | Radios |
| One of many, user knows the name | Combobox (list, automatic selection) | Select with 200 items |
| Free text with suggestions | Combobox (manual selection) / AutoSuggestBox | Select |
| Many of a list, always visible | Listbox (multi) or checkbox list | Multi-select dropdown |
| Several free values | Tag input | Comma-separated text field |
| Exact number in a range | Spin button / NumberBox | `type="number"` for codes |
| Rough value, feel matters | Slider (+ number field for exact) | Spin button |
| Date of birth | Three fields D/M/Y | Calendar popup |
| A booking date | Text + calendar dialog | Three fields |
| A mode that shows state on the button | Toggle button (`aria-pressed`) | Switch in a toolbar |

## Worked example

**Task:** spec the "Start or stop focus session" hotkey recorder for a focus-timer tray app's WPF settings page from section 13, as acceptance criteria for an AI coding agent.

**Anatomy:** label "Start or stop focus session" → recorder field showing keycaps → Change button → Clear (×) → "Reset to default (Ctrl+Alt+F)" link → message line for conflicts and errors.

**Acceptance criteria:**
1. Idle shows the current shortcut or "Not set". Enter or Space on the field starts recording; the field shows "Press a shortcut… Esc to cancel".
2. While recording: modifier + key saves on key-down of the non-modifier key. Escape cancels and keeps the old value. Backspace or Delete sets "Not set". Tab leaves recording without changing anything (no focus trap).
3. A global hotkey needs at least one of Ctrl, Alt, Shift or Win plus a non-modifier key; F13–F24 and media keys are allowed alone. Otherwise show "Add Ctrl, Alt, Shift or Win to the key".
4. F12, Win+L and Ctrl+Alt+Del cannot be chosen; Alt+F4 and Ctrl+C/V/X/Z are blocked with a message.
5. On save, call `RegisterHotKey` with `MOD_NOREPEAT`. If it fails with error 1409 (`ERROR_HOTKEY_ALREADY_REGISTERED`), show "Ctrl+Shift+F9 is already used by another app" and stay in recording mode.
6. Store virtual key **and** scan code; display labels from the current keyboard layout, in the order Ctrl, Alt, Shift, Win, key.
7. WPF capture reads `e.Key == Key.System ? e.SystemKey : e.Key` so Alt combinations are not missed. The app's existing hotkey is unregistered while recording, so pressing it does not start or stop a session mid-recording.
8. Accessibility: the control exposes a UIA name ("Start or stop focus session shortcut") and value ("Ctrl+Shift+F9"); after capture, focus stays on the field and the new value is announced.
9. After sleep/resume or an Explorer restart, the hotkey is registered again (test case from "Common bugs").

**Hand-off:** registration code from [[Tray Startup Single Instance and Hotkeys]]; the full feature blueprint in [[Reusable Feature Blueprints]] section 9; check against [[Accessibility for Desktop Apps]].

## Pitfalls
- **Building custom when native works.** A styled `<select>` or WPF `ComboBox` beats a hand-rolled dropdown that misses type-ahead and UIA. Fix: style native first; go custom only with the APG keyboard table in hand.
- **Every option is a Tab stop.** Radio groups, toolbars, listboxes and grids should be one Tab stop with arrows inside. Fix: roving `tabindex` (`0` on the active item, `-1` on others).
- **Placeholder as label, colour as the only error cue.** Fix: visible label, red text message with "Error:" prefix, border + icon.
- **Disabled submit buttons.** Users can't find out what's wrong. Fix: allow submit, show summary + inline errors.
- **Drag-only controls.** Fix: track click for sliders, buttons for reordering, tap for colour areas (WCAG 2.5.7).
- **Mixing primitive libraries.** Radix Select inside a Base UI Dialog can fight over focus and portals. Fix: one primitive family per project.
- **XAML controls without names.** Icon buttons and custom controls read as "button" in Narrator. Fix: `AutomationProperties.Name` everywhere; test with Accessibility Insights ([[Accessibility Testing for Windows Apps]]).
- **Roblox UI that only handles mouse.** Fix: `Activated` instead of `MouseButton1Click`, `Selectable` + `SelectionImageObject`, and adapt layouts on `UserInputService.PreferredInput` (Touch, KeyboardAndMouse, Gamepad).

## Checklist
- [ ] Visible label = accessible name; hint and error linked with `aria-describedby` / `HelpText`.
- [ ] Keyboard map matches the table for this component; tested with keyboard only.
- [ ] Focus ring visible at 3:1 on both themes.
- [ ] Targets ≥ 24×24 px (≥ 40px touch).
- [ ] Error messages GOV.UK-style; input kept; summary on submit.
- [ ] Works with Narrator/NVDA (desktop) or NVDA + VoiceOver (web).
- [ ] Reduced motion honoured.
- [ ] Roblox: works with touch, mouse and gamepad.

## FAQ

**Switch or checkbox?**
A switch for a setting that takes effect immediately (turn dark mode on). A checkbox for a choice that is applied later with a Save or Submit button, or for selecting items in a list.

**Disabled or read-only?**
Read-only when the value matters and should stay focusable and copyable; disabled when the control does not apply right now. If disabled, say why nearby. See "Disabled vs read-only vs unavailable".

**Select or combobox?**
A select (dropdown) for a short fixed list; a combobox when users type to filter or enter their own value.

**Is there a built-in hotkey recorder control in WPF or WinUI?**
No. Section 13 gives the behaviour to build on a `TextBox` or custom control, including the `Key.System` trap for Alt combinations.

**How big should touch and click targets be?**
WCAG 2.5.8 (AA) sets at least 24×24 CSS px, or enough spacing. Comfortable sizes are larger: Apple 44 pt, Material 48 dp, Fluent 32 px standard and 40 px+ for touch.

**When should validation errors appear?**
On submit, and optionally on blur for format errors after the user has left the field, never while they are still typing. Show the message under the label, keep what they typed, and add an error summary at the top of the form (GOV.UK pattern in the shared rules).

**How do I make a colour picker accessible?**
Pair the 2D area and sliders with text inputs (hex such as `#3B5866`, or RGB/HSL). Make the 2D area a two-axis slider with a spoken value ("Saturation 80%, brightness 60%"), or split it into two sliders. Section 12 has the keyboard table.

**How do Roblox inputs map to these specs?**
Each section's "Roblox" paragraph covers it, for example `ContextActionService` for rebindable keys and separate keyboard and gamepad bindings.

## Unverified / changes fast
- shadcn/ui primitive switching (Base UI / React Aria / Radix) and the component list (including new ones such as Field, Input Group, Native Select, Empty, Spinner, Kbd) were read from ui.shadcn.com on 2026-11-28; this changes often.
- Base UI version 1.9.0 and its component list (Autocomplete, Combobox, Number Field, OTP Field, Drawer, Toast…) read 2026-11-28.
- Radix preview components (Password Toggle Field, One-Time Password Field, Form) — from memory of the Radix docs nav; **unverified** that they're still preview.
- WPF radio-group keyboard fix, Extended WPF Toolkit licence, Windows Community Toolkit `TokenizingTextBox` and `RangeSelector` availability for current versions, and Windows App SDK 1.8 `Microsoft.Windows.Storage.Pickers` — **unverified**.
- Roblox `UIDragDetector` and `UIListLayout.Wraps` behaviour — check the Creator Docs for current details.

## Sources
- WAI-ARIA APG patterns index — https://www.w3.org/WAI/ARIA/apg/patterns/ (29 patterns; checked 2026-11).
- APG Button — https://www.w3.org/WAI/ARIA/apg/patterns/button/ (toggle `aria-pressed`, label must not change).
- APG Switch — https://www.w3.org/WAI/ARIA/apg/patterns/switch/ (Space, optional Enter; label stability). Checked 2026-11.
- APG Checkbox — https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/ (Space only; mixed state; parent behaviour). Checked 2026-11.
- APG Radio Group — https://www.w3.org/WAI/ARIA/apg/patterns/radio/ (arrows check and wrap; toolbar variant). Checked 2026-11.
- APG Combobox — https://www.w3.org/WAI/ARIA/apg/patterns/combobox/ (full keyboard map, four autocomplete behaviours, `aria-activedescendant`). Checked 2026-11.
- APG Listbox — https://www.w3.org/WAI/ARIA/apg/patterns/listbox/ (two multi-select models, type-ahead thresholds, when not to use). Checked 2026-11.
- APG Slider — https://www.w3.org/WAI/ARIA/apg/patterns/slider/ and Multi-Thumb — https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/ (keys, fixed tab order, dependent min/max). Checked 2026-11.
- APG Spinbutton — https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/ (keys, `aria-invalid` out of range). Checked 2026-11.
- APG Date Picker Dialog example — https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/ (grid keys incl. Shift+Page Up/Down, roles). Checked 2026-11.
- WCAG 2.2 Understanding 2.5.7 Dragging Movements — https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html (slider, colour wheel, sortable examples). Checked 2026-11.
- GOV.UK Design System Error message — https://design-system.service.gov.uk/components/error-message/ and Error summary — https://design-system.service.gov.uk/components/error-summary/ (placement, "Error:" prefix, wording, focus, title prefix). Checked 2026-11.
- Microsoft Learn, Windows controls and patterns — https://learn.microsoft.com/en-us/windows/apps/design/controls/ (WinUI control list incl. NumberBox, ToggleSwitch, AutoSuggestBox, CalendarDatePicker, ColorPicker, experimental TableView). Checked 2026-11.
- shadcn/ui components — https://ui.shadcn.com/docs/components and Combobox (Base UI) — https://ui.shadcn.com/docs/components/base/combobox. Checked 2026-11.
- Base UI — https://base-ui.com/react/overview/quick-start (component list, v1.9.0). Checked 2026-11.
- Roblox `UserInputService.PreferredInput` — https://create.roblox.com/docs/input and DevForum release post https://devforum.roblox.com/t/full-release-introducing-preferredinput-and-improved-touch-capabilities/3750890. Checked 2026-11.
- Roblox `GuiService` reference — https://create.roblox.com/docs/reference/engine/classes/GuiService (`SelectedObject`, `GuiNavigationEnabled`, `Select()`, deprecated selection-group methods). Checked 2026-11.

## Related
- [[Component State Matrix]] — visual states and timings for these controls
- [[Forms and Validation UX]] — form layout and error flow
- [[Forms and Validation with React Hook Form and Zod]]
- [[Accessibility Checklist]] and [[Web Accessibility WCAG 2.2 AA]]
- [[Accessibility for Desktop Apps]] — UIA, Narrator, high contrast
- [[Cookbook - WPF and WinUI UI Recipes]] and [[Cookbook - React and Frontend Recipes]] — code
- [[Reusable Feature Blueprints]] — hotkey picker, settings search
- [[UI Development]] — Roblox UI engineering
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]]
- [[Screen Blueprints - Common App and Web Screens]]
