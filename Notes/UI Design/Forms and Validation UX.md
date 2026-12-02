---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [ui, forms, validation, accessibility, ux-writing]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "Design rules for forms that people finish: layout and spacing numbers, labels and hints, when to validate (submit, blur, live), how to write error messages, password and OTP fields, multi-step flows, autocomplete/inputmode attributes, keyboard behaviour and every field state, with HTML/CSS, Tailwind, WPF and Luau code."
use-when: ["building a sign-up, login, settings, checkout or contact form", "deciding when to show validation errors", "writing error and helper text", "adding a password, licence-key or one-time-code field", "building validation UI in WPF or WinUI", "splitting a long form into steps"]
stack: [html, css, tailwind, react, wpf, winui, xaml, csharp, luau, roblox]
level: intermediate
---

# Forms and Validation UX

Forms are where users give up: licence activation, account sign-up, settings, a Roblox code box. This note is the **design** side — layout, timing, wording and states. The web implementation with React Hook Form and Zod is in [[Forms and Validation with React Hook Form and Zod]]; per-state visuals for inputs are in [[Component State Matrix]].

> [!summary] TL;DR
> - **One column, labels above fields, 16–24 px between fields**, field width matches the expected answer. Mark the rare field: "(optional)" if most are required.
> - **Validate on submit always; on blur once a field has been touched; live only to clear an error or show progress** (password rules, character counts). Never error while someone is still typing their first attempt.
> - **Error message = what's wrong + how to fix it**, using the field's label words: "Enter an email address in the format name@example.com". No "invalid", no "please", no blame. Keep the user's input.
> - **On submit with errors:** show an error summary at the top, move focus to it, link each item to its field; mark fields with `aria-invalid` and `aria-describedby`.
> - **Use the right `autocomplete`, `type` and `inputmode`** so password managers and phone keyboards work. Allow paste everywhere, including passwords and codes.
> - **Submit button:** stays enabled, shows a spinner and label ("Activating…") while busy, blocks double-submits, and never moves.

## Use this note when
- You are designing or reviewing any form, from a 1-field licence key box to a multi-step sign-up.
- You need wording for errors, hints and buttons.
- Read instead: [[Forms and Validation with React Hook Form and Zod]] (schema code, server validation, spam); [[Accessibility and UX of Security Apps]] (unlock screens, encryption passphrases); [[Web Accessibility WCAG 2.2 AA]] (full criteria).

## 1. Layout

| Thing | Spec |
|---|---|
| Columns | **One** for input forms. Two only for short related pairs (first/last name, city/postcode) on wide screens |
| Max form width | 480–640 px (about 60–75 characters) on web; settings pages can be wider with label-left rows |
| Label position | Above the field (fastest to scan, survives translation). Label-left only for settings rows on desktop ([[App Layout Patterns - Dashboards, Settings and Tray Popups]]) |
| Label → field gap | 4–8 px |
| Field → hint text | 4 px; hint 12–14 px in `text-muted` |
| Between fields | 16–24 px; between groups 32–40 px with a group heading |
| Field height | 32 px dense desktop, 36–40 px default desktop/web, 44–48 px touch |
| Field font | 14 px Windows, 16 px web — **at least 16 px on mobile web** or iOS Safari zooms in on focus |
| Field width | Fit the answer: postcode ~10 ch, phone ~16 ch, card expiry ~6 ch, email/name full width. Use `ch` units on web |
| Buttons | Primary action at the **end** of the form, left-aligned with the fields on web (in reading direction); dialogs follow the platform (Windows: primary on the left of the button row, then Cancel) |
| Grouping | `<fieldset>` + `<legend>` for radio groups, addresses, date parts |

**Order:** easy questions first, sensitive ones (payment, phone) later, and only ask what you need. Every extra field costs completions.

**Required vs optional:** if most fields are required, mark only the optional ones "(optional)". If most are optional, mark required ones "(required)" in words. A lone red asterisk needs a legend and is easy to miss.

## 2. Labels, hints and placeholders

- **Label:** short noun phrase in sentence case: "Email address", "Licence key". Not a question unless the form is conversational.
- **Hint:** below the label, above the field, for format or reason: "We'll send the receipt here", "25 characters, letters and numbers". Link it with `aria-describedby`.
- **Placeholder:** never the only label (it disappears on input and often fails contrast). Use it at most for an example ("e.g. ABCD-1234-…") in `text-muted` `#60636A` / `#B4B7BE` (≥ 4.5:1 on the kit surfaces).
- **Floating labels** (Material style): acceptable if the label stays visible after input and the field still has a hint area; otherwise use static labels.
- **Units and prefixes:** put them outside the text as an adornment (`$`, `€`, `ms`, `%`), not inside the typed value.

## 3. When to validate

| Timing | Use for | Don't |
|---|---|---|
| **On submit** | Always, for every rule (and again on the server) | Rely on client validation alone |
| **On blur** (after the field was touched) | Format checks: email, postcode, licence key pattern | Fire on blur when the user just tabbed through an empty field for the first time |
| **Live (on input)** | Clearing an error as soon as it's fixed ("reward early"); password rule checklist; character counters; username availability (debounced 300–500 ms) | Show a new error while the user is mid-word ("punish late") |
| **Async on blur** | "Is this licence key valid?", "Is this username free?" | Block typing; always show a spinner then a result |
| **Never** | Disable the submit button until valid (users can't find out what's wrong); clear fields after an error | — |

Pattern summary: **reward early, punish late.** Errors appear at blur or submit; they disappear while typing as soon as the value becomes valid.

**After a failed submit:** show the error summary, keep all values (valid and invalid), move focus to the summary, and keep validating live on the fields that had errors so they clear as soon as fixed.

## 4. Writing error messages

Based on GOV.UK Design System guidance (checked 2026-11), which is the best tested public set:

- Say **what went wrong and how to fix it**, in plain words, using the **label's words** so it's clear which field it means.
- **Missing value → instruction:** "Enter your email address", "Select a game", "Choose a refresh rate".
- **Wrong value → description or instruction:** "Licence key must be 25 characters", "Enter a date after 1 January 2026".
- Same text in the inline message and in the error summary.
- Avoid: "invalid", "error occurred", "field is required", "please", "sorry", "oops", "you forgot", "illegal", "forbidden", jokes.
- Don't repeat the hint as the error; add the missing detail.
- Errors are for **fixable input**. Eligibility, permissions or server outages get their own message or page ("Activation servers are busy. Your key is fine — try again in a minute.").

| Situation | Bad | Good |
|---|---|---|
| Empty | "This field is required" | "Enter your licence key" |
| Format | "Invalid email" | "Enter an email address in the format name@example.com" |
| Too short | "Password too weak" | "Password must be at least 12 characters" |
| Too long | "Max length exceeded" | "Display name must be 32 characters or fewer" |
| Range | "Out of range" | "Enter a volume level from 0 to 100" |
| Date | "Bad date" | "Date of birth must be in the past" |
| Already used | "Conflict" | "That username is taken. Try another, or sign in" |
| Server-side | "Error 500" | "We couldn't activate the key right now. Nothing was charged. Try again" + Retry |
| Roblox code box | "Wrong!" | "That code has expired" / "Codes are 6–12 letters" |

**Visual:** message in `danger` (`#BB011D` light, `#FF958E` dark) with a warning icon, placed **between the label/hint and the field** (GOV.UK) or directly below the field (Fluent/Material). Pick one and use it everywhere. Field border turns `danger` too. Never colour alone: icon + text.

## 5. Password, key and code fields

| Rule | Detail |
|---|---|
| Show/hide toggle | Eye button inside the field's trailing edge, `aria-pressed`, label "Show password" |
| Paste | Always allowed (WCAG 3.3.8 Accessible Authentication; NIST SP 800-63B) |
| Length | Minimum 15 when the password is the only factor, 8 when it is one factor of MFA (NIST SP 800-63B-4, final 2025-07-31; check SHALL/SHOULD wording); 12–15+ for a passphrase that encrypts data; allow at least 64 characters; no composition rules forced |
| Rules | Show before typing as a checklist that ticks live |
| Strength meter | Use an estimator (zxcvbn-style), label in words ("Strong") as well as colour |
| Confirm field | Skip it when there's a show/hide toggle; keep it for an unrecoverable secret (e.g. a file-encryption passphrase) |
| Autocomplete | `current-password` on login, `new-password` on sign-up/change (lets managers generate one) |
| Caps Lock | Warn inline when Caps Lock is on (desktop) |
| Licence key | One field, auto-format dashes as the user types or pastes, accept lower case, trim spaces, `autocomplete="off"`, `spellcheck="false"` |
| One-time code | **One** input with `autocomplete="one-time-code"`, `inputmode="numeric"`, `maxlength="6"`; if you must show 6 boxes, keep one real input underneath so paste and SMS autofill work |
| Usernames | `autocomplete="username"`, `autocapitalize="none"`, `spellcheck="false"` |

## 6. Multi-step forms

- Split when there are **more than ~6–8 fields in clearly different groups** (account → profile → payment), or when later questions depend on earlier answers.
- Show progress as "Step 2 of 4" + a stepper with step names. 3–5 steps; more feels endless.
- **Back never loses data.** Save progress locally (or server-side) after each step; restore after refresh/crash.
- Validate each step on "Continue"; don't let the user reach the end to find step 1 errors.
- End with a **review step** ("Check your answers") with "Change" links back to each step.
- One primary button per step ("Continue", final "Create account"); secondary "Back" as a text button.
- For desktop app first-run, prefer 2–3 short screens with a "Skip" ([[First-Time User Experience]], [[Onboarding Patterns That Work]]).

## 7. Autofill and keyboard attributes (web)

| Field | `type` | `autocomplete` | `inputmode` / other |
|---|---|---|---|
| Full name | text | `name` | `autocapitalize="words"` |
| First / last name | text | `given-name` / `family-name` | — |
| Email | email | `email` | `spellcheck="false"` |
| Phone | tel | `tel` | — |
| Username | text | `username` | `autocapitalize="none"` |
| Current password | password | `current-password` | — |
| New password | password | `new-password` | `minlength` |
| One-time code | text | `one-time-code` | `inputmode="numeric"` |
| Street address | text / textarea | `street-address` or `address-line1`, `address-line2` | — |
| Town / postcode / country | text / select | `address-level2` / `postal-code` / `country-name` | — |
| Card number, name, expiry, CVC | text | `cc-number`, `cc-name`, `cc-exp`, `cc-csc` | `inputmode="numeric"` (normally inside the payment provider's hosted field) |
| Date of birth | date or 3 fields | `bday` (or `bday-day`, `bday-month`, `bday-year`) | — |
| Amount | text | `off` or `transaction-amount` | `inputmode="decimal"` |
| Search | search | `off` | `enterkeyhint="search"` |
| URL | url | `url` | — |

Use `enterkeyhint="next"` on intermediate fields and `"done"`/`"go"` on the last on mobile. Don't use `type="number"` for codes, card numbers or postcodes (it adds spinners, drops leading zeros and scroll-wheel changes values); use `inputmode="numeric"` with a `pattern`.

## 8. Keyboard behaviour

- Tab order follows visual order; no `tabindex` above 0.
- **Enter submits** a single-form page (web: a real `<form>` with a `type="submit"` button; WPF: `IsDefault="True"` on the primary button, `IsCancel="True"` on Cancel so Esc closes the dialog).
- Don't auto-advance focus between fields (except a 6-box OTP), it breaks corrections.
- Access keys on desktop: `_Save` in WPF content gives Alt+S.
- After submit with errors, focus moves to the error summary (web) or the first invalid field (desktop dialogs).
- Radio groups: arrow keys move within the group, Tab leaves it.

## 9. States for the whole form

| State | Show |
|---|---|
| Pristine | No errors, hints visible, primary button enabled |
| Editing | Live helpers only (counters, rule checklist) |
| Field error | Red border + icon + message; `aria-invalid="true"` |
| Submitting | Button spinner + verb-ing label ("Saving…"), inputs read-only (not disabled, so values are still readable), block double submit; show progress after 300 ms only |
| Server error | Banner above the form with what happened and Retry; keep all input |
| Success | Inline confirmation or next screen; toast only for background saves; move focus to the confirmation heading |
| Partial save (settings) | "Saved" tick next to the changed row for 2–3 s; toggles apply immediately (see [[Component State Matrix]]) |
| Unsaved changes | Prompt on close ("Discard changes?" with "Keep editing" as the safe default) |

## 10. Code

### HTML + CSS (works without JS; JS adds the summary)

Not run — check before use.
```html
<form id="activate" novalidate>
  <div class="error-summary" id="error-summary" tabindex="-1" role="alert" hidden>
    <h2>There is a problem</h2>
    <ul id="error-list"></ul>
  </div>

  <div class="field">
    <label for="email">Email address</label>
    <p class="hint" id="email-hint">We'll send your licence receipt here.</p>
    <p class="error" id="email-error" hidden></p>
    <input id="email" name="email" type="email" autocomplete="email" spellcheck="false"
           required aria-describedby="email-hint email-error">
  </div>

  <div class="field">
    <label for="key">Licence key</label>
    <p class="hint" id="key-hint">25 letters and numbers, dashes optional.</p>
    <p class="error" id="key-error" hidden></p>
    <input id="key" name="key" autocomplete="off" spellcheck="false" autocapitalize="characters"
           style="inline-size:32ch" required pattern="[A-Za-z0-9-]{25,29}" aria-describedby="key-hint key-error">
  </div>

  <button type="submit" class="btn-primary">Activate</button>
</form>

<style>
  .field { display:grid; gap:4px; margin-block-end:20px; max-inline-size:40rem; }
  .field label { font-weight:600; }
  .hint { font-size:14px; color:var(--color-text-muted); margin:0; }
  .error { font-size:14px; font-weight:600; color:var(--color-danger); margin:0; }
  .error::before { content:"⚠ "; }
  .field input { block-size:40px; padding-inline:12px; font-size:16px; border-radius:var(--radius-sm);
                 border:1px solid var(--color-border-strong); background:var(--color-surface); color:var(--color-text); }
  .field input:focus-visible { outline:2px solid var(--color-focus); outline-offset:1px; }
  .field input[aria-invalid="true"] { border:2px solid var(--color-danger); }
  /* :user-invalid only matches after the user interacted, so empty untouched fields stay calm */
  .field input:user-invalid:not([aria-invalid]) { border-color:var(--color-danger); }
  .error-summary { border:2px solid var(--color-danger); padding:16px; border-radius:var(--radius-md); margin-block-end:24px; }
  .error-summary a { color:var(--color-danger); font-weight:600; }
</style>

<script>
  const form = document.getElementById('activate');
  const messages = {
    email: { valueMissing: 'Enter your email address', typeMismatch: 'Enter an email address in the format name@example.com' },
    key:   { valueMissing: 'Enter your licence key', patternMismatch: 'Licence key must be 25 letters and numbers' },
  };
  function check(input) {
    const err = document.getElementById(`${input.id}-error`);
    const v = input.validity, m = messages[input.id];
    const text = v.valid ? '' : (v.valueMissing ? m.valueMissing : (m.typeMismatch && v.typeMismatch) ? m.typeMismatch : m.patternMismatch);
    err.hidden = !text; err.textContent = text;
    text ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
    return text;
  }
  form.querySelectorAll('input').forEach(i => {
    i.addEventListener('blur', () => { if (i.value) check(i); });              // punish late
    i.addEventListener('input', () => { if (i.hasAttribute('aria-invalid')) check(i); }); // reward early
  });
  form.addEventListener('submit', e => {
    const errors = [...form.querySelectorAll('input')].map(i => [i, check(i)]).filter(([, t]) => t);
    const summary = document.getElementById('error-summary'), list = document.getElementById('error-list');
    if (!errors.length) return;                       // let it submit (server validates again)
    e.preventDefault();
    list.innerHTML = errors.map(([i, t]) => `<li><a href="#${i.id}">${t}</a></li>`).join('');
    summary.hidden = false; summary.focus();
  });
</script>
```

### Tailwind v4 field (kit tokens)

Not run — check before use.
```html
<div class="grid max-w-xl gap-1">
  <label for="name" class="font-semibold text-fg">Display name</label>
  <p id="name-hint" class="text-sm text-muted">Shown on leaderboards. 3–32 characters.</p>
  <input id="name" aria-describedby="name-hint name-error" aria-invalid="true"
    class="h-10 rounded-sm border border-border-strong bg-surface px-3 text-base text-fg
           focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring
           aria-invalid:border-2 aria-invalid:border-danger">
  <p id="name-error" class="flex items-center gap-1 text-sm font-semibold text-danger">
    <svg class="size-4" aria-hidden="true"><use href="/icons.svg#warning-16-filled"/></svg>
    Display name must be 32 characters or fewer
  </p>
</div>
```

### WPF: INotifyDataErrorInfo with CommunityToolkit.Mvvm

Not run — check before use.
```csharp
// ActivateViewModel.cs — NuGet: CommunityToolkit.Mvvm 8.x
using System.ComponentModel.DataAnnotations;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

public partial class ActivateViewModel : ObservableValidator
{
    [ObservableProperty]
    [NotifyDataErrorInfo]
    [Required(ErrorMessage = "Enter your email address")]
    [EmailAddress(ErrorMessage = "Enter an email address in the format name@example.com")]
    private string _email = "";

    [ObservableProperty]
    [NotifyDataErrorInfo]
    [Required(ErrorMessage = "Enter your licence key")]
    [RegularExpression(@"^[A-Za-z0-9-]{25,29}$", ErrorMessage = "Licence key must be 25 letters and numbers")]
    private string _licenceKey = "";

    [ObservableProperty] private bool _isBusy;
    [ObservableProperty] private string? _serverError;

    [RelayCommand(AllowConcurrentExecutions = false)]
    private async Task ActivateAsync()
    {
        ValidateAllProperties();
        if (HasErrors) return;                    // view moves focus to the first invalid field
        IsBusy = true; ServerError = null;
        try { await Task.Delay(500); /* call licence API */ }
        catch { ServerError = "We couldn't activate the key right now. Nothing was charged. Try again."; }
        finally { IsBusy = false; }
    }
}
```

Not run — check before use.
```xml
<!-- Error template: red border + message under the field (uses kit brushes) -->
<ControlTemplate x:Key="FieldErrorTemplate">
  <StackPanel>
    <Border BorderBrush="{DynamicResource DangerBrush}" BorderThickness="2" CornerRadius="4">
      <AdornedElementPlaceholder x:Name="Adorned"/>
    </Border>
    <TextBlock Margin="0,4,0,0" FontSize="12" FontWeight="SemiBold"
               Foreground="{DynamicResource DangerBrush}"
               Text="{Binding [0].ErrorContent}"/>
  </StackPanel>
</ControlTemplate>

<StackPanel Margin="24" MaxWidth="480">
  <TextBlock Text="Licence key" FontWeight="SemiBold"/>
  <TextBlock Text="25 letters and numbers, dashes optional." Foreground="{DynamicResource TextMutedBrush}" Margin="0,4,0,4"/>
  <TextBox x:Name="KeyBox" Height="36" Margin="0,0,0,28"
           AutomationProperties.Name="Licence key"
           AutomationProperties.HelpText="25 letters and numbers, dashes optional."
           Validation.ErrorTemplate="{StaticResource FieldErrorTemplate}"
           Text="{Binding LicenceKey, UpdateSourceTrigger=LostFocus, ValidatesOnNotifyDataErrors=True}"/>
  <Button Content="{Binding IsBusy, Converter={StaticResource BusyLabel}, ConverterParameter=Activate|Activating…}"
          Command="{Binding ActivateCommand}" IsDefault="True" HorizontalAlignment="Left" MinWidth="120"/>
</StackPanel>
```
- `UpdateSourceTrigger=LostFocus` gives "validate on blur"; switch to `PropertyChanged` after the first error if you want live clearing (or call `ValidateProperty` from a `TextChanged` handler only while `HasErrors`).
- Leave 20–28 px bottom margin under a field so the adorner message doesn't overlap the next control (adorners don't take layout space).
- `BusyLabel` is your own converter; screen readers need `AutomationProperties.LiveSetting="Assertive"` on the server error `TextBlock` to announce it.

**WinUI 3:** there's no built-in input validation visual in WinUI 3 (it was previewed for WinUI 3 and then not shipped; **unverified** for Windows App SDK 2.x). Put a `TextBlock` with the error below each `TextBox`, bind its `Visibility` to the error, set the field's `BorderBrush` to `SystemFillColorCriticalBrush`, and use an `InfoBar` (`Severity="Error"`) above the form as the summary.

### Roblox: a code-redeem box

Not run — check before use.
```lua
--!strict
-- StarterPlayerScripts/CodeBox.client.lua — client-side format check only; the server validates the code
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Theme = require(ReplicatedStorage.Shared.Theme)
local Redeem = ReplicatedStorage.Remotes.RedeemCode :: RemoteFunction

local gui = script.Parent :: ScreenGui
local box = gui.Frame.CodeBox :: TextBox
local message = gui.Frame.Message :: TextLabel
local button = gui.Frame.RedeemButton :: TextButton

local busy = false

local function show(text: string, isError: boolean)
	message.Text = text
	message.TextColor3 = if isError then Theme.Color.Danger else Theme.Color.Success
	message.Visible = text ~= ""
end

local function formatError(code: string): string?
	if code == "" then return "Enter a code" end
	if not code:match("^[%w]+$") then return "Codes use letters and numbers only" end
	if #code < 4 or #code > 20 then return "Codes are 4–20 characters" end
	return nil
end

local function submit()
	if busy then return end
	local code = box.Text:gsub("%s", ""):upper()
	local err = formatError(code)
	if err then show(err, true) return end
	busy = true
	button.Text = "Checking…"
	local ok, result = pcall(Redeem.InvokeServer, Redeem, code)
	busy = false
	button.Text = "Redeem"
	if not ok then show("Couldn't reach the server. Try again", true) return end
	show(result.message, not result.success) -- server sends e.g. "That code has expired"
	if result.success then box.Text = "" end
end

box.FocusLost:Connect(function(enterPressed) if enterPressed then submit() end end)
box:GetPropertyChangedSignal("Text"):Connect(function() if message.Visible then show("", false) end end)
button.Activated:Connect(submit)
```
Server side: rate-limit redemption per player and validate everything (see [[Client-Server Architecture and Remote Security]]).

## Worked example

**A. Screenshot tool — licence activation dialog (WPF, dark kit tokens).** One field, one primary action, honest errors.

| Part | Spec |
|---|---|
| Dialog | 480 px wide, padding 24, `#1C1F25` surface, radius 8, title "Activate Pro" 20/28 Semibold |
| Intro | "Enter the licence key from your purchase email." 14 px `#B4B7BE`, max 2 lines |
| Field | Label "Licence key" above; `TextBox` 432 × 40, monospace (Cascadia Mono 15 px), letter-spacing via font; placeholder `XXXXX-XXXXX-XXXXX-XXXXX` in `#9498A0` |
| Formatting | Upper-case, strip spaces, insert dashes every 5 characters as the user types **or pastes**; caret stays at the logical position |
| Hint | "Found in the email from orders@… (check spam)" 12 px, linked with `AutomationProperties.HelpText` |
| Validation timing | Format check on blur and on Activate; server check only on Activate |
| Errors (exact copy) | Wrong length: "Enter all 20 characters of your licence key." · Not found: "We couldn't find that licence key. Check it matches your purchase email." · Activation limit: "This key is already active on 3 PCs. Deactivate one in your account, then try again." + link · Offline: banner "Can't reach the licence server. Check your connection and try again." + Retry |
| Primary | "Activate" `IsDefault="True"`, 120 × 36, busy state "Activating…" with 16 px spinner after 300 ms, width locked |
| Secondary | "Cancel" `IsCancel="True"`; "Buy a licence" text link bottom-left |
| Success | Dialog content swaps to a check icon (48 px lime `#8CF834`) + "Pro is active on this PC" + "Done" (focused) |

Not run — check before use.
```csharp
// Licence key auto-format for a WPF TextBox: XXXXX-XXXXX-XXXXX-XXXXX, keeps the caret sensible
using System.Linq;
using System.Text;
using System.Windows.Controls;

public static class LicenceKeyFormatter
{
    private const int GroupSize = 5, Groups = 4;

    public static void Attach(TextBox box)
    {
        bool busy = false;
        box.CharacterCasing = CharacterCasing.Upper;
        box.TextChanged += (_, _) =>
        {
            if (busy) return;
            busy = true;
            int rawBeforeCaret = box.Text[..box.CaretIndex].Count(char.IsLetterOrDigit);
            string raw = new string(box.Text.Where(char.IsLetterOrDigit).Take(GroupSize * Groups).ToArray());
            var sb = new StringBuilder();
            for (int i = 0; i < raw.Length; i++)
            {
                if (i > 0 && i % GroupSize == 0) sb.Append('-');
                sb.Append(raw[i]);
            }
            box.Text = sb.ToString();
            // place caret after the same number of real characters
            int caret = rawBeforeCaret + (rawBeforeCaret > 0 ? (rawBeforeCaret - 1) / GroupSize : 0);
            box.CaretIndex = System.Math.Min(caret, box.Text.Length);
            busy = false;
        };
    }
}
```

**B. File encryptor — create encryption passphrase (first run).**

| Element | Spec |
|---|---|
| Fields | "Passphrase" (`new-password` semantics), show/hide toggle; "Confirm passphrase" kept (unrecoverable secret) |
| Rules | Checklist shown before typing, ticks live: "At least 12 characters" · "Not a common password" · "Not your email". Words + tick icon, not colour alone |
| Strength | zxcvbn-style meter, 4 segments 80 × 6 px each, labels Weak / Fair / Good / Strong; colour `#FF958E` / `#EEA74B` / `#99B5FE` / `#66D282` + the word |
| Confirm error | Only on blur or submit: "The passphrases don't match. Type the same passphrase in both boxes." |
| Warning copy | Above the button, `#EEA74B` icon: "We can't recover this passphrase. If you forget it, your encrypted files can't be opened." + checkbox "I understand" (required) |
| Primary | "Save passphrase" disabled only by the required checkbox — with helper text saying so |
| Optional | "Hint (optional)" field with "Don't put your passphrase in the hint" helper |

## What great looks like (form acceptance)

- [ ] **Completes with a password manager and autofill** on desktop Chrome/Edge/Safari and iOS/Android (correct `autocomplete`, `textContentType`, `autofillHints`).
- [ ] **Keyboard-only run:** Tab order = visual order, Enter submits, errors focus the summary/first invalid field, Esc cancels dialogs.
- [ ] **Screen-reader run:** each field announces label, hint, required state and error; summary links move focus.
- [ ] **No error appears before blur/submit on the first attempt;** errors clear live once fixed.
- [ ] **Every error string** follows "what + how to fix" and uses the label's words; same text inline and in the summary.
- [ ] **Busy and failure paths tested:** slow network (3 s), server 500, offline; input kept every time.
- [ ] **Sleek layout:** form column 400–520 px (sign-in/activation) or 480–640 px (longer forms), 16–24 px between fields, one primary button — per [[What Makes a UI Feel Sleek - Patterns and Recipes]].
- [ ] **Mobile:** 16 px input text, right keyboard per field, primary button visible with the keyboard open.

## Choosing the input control

| Data | Use | Not |
|---|---|---|
| 2–5 mutually exclusive options | Radio group or segmented control (all options visible) | Dropdown (hides options) |
| 6–15 options | Select / combobox | Radio wall |
| 15+ options or searchable (country, timezone, game) | Combobox with type-ahead | Plain select with 200 items |
| On/off that applies immediately | Switch | Checkbox + Save |
| On/off submitted with the form, or consent | Checkbox | Switch |
| Number in a range with a feel for scale (volume) | Slider + numeric field | Slider alone |
| Exact number (quantity) | Text field `inputmode="numeric"` (+ stepper on desktop) | `type="number"` for codes/IDs |
| Date in the near future/past | Date picker with typed input allowed | Three dropdowns |
| Date of birth / known date | Three text fields (day, month, year) or typed field | Calendar scrolling back decades |
| Hotkey | Hotkey recorder field ("Press keys…") | Free text |
| Colour | Swatches + hex field | Hex only |
| Long text | Textarea with visible character count when limited | Single-line field |

## Native forms: SwiftUI and Compose

SwiftUI sign-in with autofill and inline error. Not run — check before use.
```swift
struct SignInForm: View {
    @State private var email = ""; @State private var password = ""
    @State private var emailError: String?
    @FocusState private var focus: Field?
    enum Field { case email, password }

    var body: some View {
        Form {
            Section {
                TextField("Email address", text: $email)
                    .textContentType(.username).keyboardType(.emailAddress)
                    .textInputAutocapitalization(.never).autocorrectionDisabled()
                    .focused($focus, equals: .email).submitLabel(.next)
                    .onSubmit { focus = .password }
                if let emailError {
                    Label(emailError, systemImage: "exclamationmark.circle")
                        .font(.footnote).foregroundStyle(.red)
                        .accessibilityLabel("Error: \(emailError)")
                }
                SecureField("Password", text: $password)
                    .textContentType(.password).focused($focus, equals: .password)
                    .submitLabel(.go).onSubmit(submit)
            }
            Button("Sign in", action: submit).frame(maxWidth: .infinity)
        }
    }
    func submit() {
        emailError = email.contains("@") ? nil : "Enter an email address in the format name@example.com"
        if emailError != nil { focus = .email }
    }
}
```

Compose with autofill semantics and supporting text. Not run — check before use (autofill APIs changed in recent Compose versions; check `ContentType` availability).
```kotlin
@Composable
fun EmailField(value: String, onChange: (String) -> Unit, error: String?) {
    OutlinedTextField(
        value = value, onValueChange = onChange,
        label = { Text("Email address") },
        isError = error != null,
        supportingText = { if (error != null) Text(error) else Text("We'll send the receipt here") },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next, autoCorrectEnabled = false),
        singleLine = true,
        modifier = Modifier.fillMaxWidth().semantics { contentType = ContentType.EmailAddress },
    )
}
```

## Godot: validating a LineEdit (game account/name entry)

Not run — check before use.
```gdscript
@onready var name_edit: LineEdit = %NameEdit
@onready var error_label: Label = %NameError
var touched := false

func _ready() -> void:
	name_edit.max_length = 16
	name_edit.text_changed.connect(func(_t): if touched: _validate(false))   # live only to clear
	name_edit.focus_exited.connect(func(): touched = true; _validate(true))
	name_edit.text_submitted.connect(func(_t): touched = true; if _validate(true): _save())

func _validate(show_errors: bool) -> bool:
	var t := name_edit.text.strip_edges()
	var msg := ""
	if t.length() < 3: msg = "Name must be 3 to 16 characters"
	elif not RegEx.create_from_string("^[A-Za-z0-9_ ]+$").search(t): msg = "Use letters, numbers, spaces or _ only"
	error_label.text = msg if (show_errors or msg == "") else error_label.text
	error_label.visible = error_label.text != ""
	return msg == ""
```
Show the on-screen keyboard on Steam Deck/console for text entry (see [[Game Input and Readability]]).

## Second worked example: a Discord bot application form (modal)

**Flow:** `/apply` → modal "Staff application" → ephemeral confirmation → staff review channel gets an embed with Accept/Reject buttons.

| Part | Spec / limit | Rule |
|---|---|---|
| Modal title | "Staff application" (≤ 45 characters) | Say what it is |
| Fields | Up to 5 text inputs (Components V2 also allows selects in modals — **check**) | Ask only what the reviewers use |
| Field 1 | Short: "Your timezone", placeholder "e.g. UTC+1", required, max 32 | Placeholder is an example, label is the question |
| Field 2 | Paragraph: "Why do you want to help moderate?", min 50, max 1000 | `min_length` stops one-word answers without a scolding message |
| Field 3 | Short: "Hours per week you can help", max 3 | Validate number on submit |
| Validation | Discord enforces required/min/max; your bot validates the rest on submit | On failure: ephemeral "Hours must be a number from 1 to 168." + **button "Fix my answers"** that reopens the modal pre-filled (store the draft by user ID for 10 minutes) |
| Confirmation | Ephemeral: "Application sent. You'll get a DM when staff review it (usually within 3 days)." | Sets expectation; no public post |
| Review embed | Fields in the same order as the form; Accept (Success) / Reject (Danger → opens a reason modal) | Danger action asks for a reason |
| Timing | Respond to the modal submit within 3 s (defer if writing to a database) | Never "This interaction failed" |

See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]], [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] and dashboard form patterns in [[Discord Bot Dashboard and Website UI References]].

## Sleek form styling (web, Tailwind v4)

Not run — check before use.
```html
<form class="mx-auto w-full max-w-[440px] space-y-5" novalidate>
  <div class="space-y-1.5">
    <label for="email" class="block text-sm font-medium text-fg">Email address</label>
    <input id="email" name="email" type="email" autocomplete="email" spellcheck="false" aria-describedby="email-hint email-err"
      class="block h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-[16px] sm:text-sm text-fg
             placeholder:text-muted focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15
             aria-invalid:border-danger aria-invalid:ring-danger/15" />
    <p id="email-hint" class="text-xs text-muted">We'll send the receipt here.</p>
    <p id="email-err" class="hidden items-center gap-1 text-xs text-danger" role="alert"></p>
  </div>
  <button class="h-10 w-full rounded-md bg-primary text-sm font-medium text-on-primary hover:bg-primary-hover
                 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Continue</button>
</form>
```
16 px input text on phones (`text-[16px] sm:text-sm`) avoids iOS zoom while keeping 14 px on desktop; the 4 px translucent focus ring is the sleek pattern from the Patterns note.

## Common AI mistakes with forms

| AI tends to… | Fix |
|---|---|
| Use placeholders as labels | Visible labels |
| Validate with `onChange` from the first keystroke | Blur/submit to show, live to clear |
| Disable submit until valid | Keep enabled, show errors |
| Write "Invalid input" / "This field is required" | GOV.UK-style specific messages |
| Forget `autocomplete` | Table in section 7 |
| `type="number"` for OTP / card / postcode | `inputmode="numeric"` + `pattern` |
| Six OTP `<input>` boxes with no real single input | One input with `one-time-code` |
| Clear the form after a server error | Keep values |
| Mix two error placements on one page | Pick one placement product-wide |
| Put the form in a 100 % width container on desktop | Cap width (400–640 px) |

## Pitfalls

| Mistake | Fix |
|---|---|
| Placeholder used as the label | Visible label above; placeholder only for examples |
| Errors on every keystroke from the first character | Blur/submit to show, live only to clear |
| Submit disabled until the form is valid | Keep it enabled; show the errors on click |
| "Invalid input" | What's wrong + how to fix, in the label's words |
| Clearing the form after a server error | Keep every value |
| Blocking paste in passwords or codes | Allow paste; set the right `autocomplete` |
| `type="number"` for codes and cards | `inputmode="numeric"` + `pattern` |
| Six separate OTP inputs without a real single input | One input with `one-time-code` |
| Mobile inputs at 14 px | 16 px or iOS zooms the page |
| WPF adorner error overlaps the next field | Reserve bottom margin or put the message in layout |
| Red colour as the only error signal | Icon + text + `aria-invalid` |
| Client-only validation | Validate again on the server / Roblox server script |

## Checklist
- [ ] One column, visible labels, hints linked with `aria-describedby`.
- [ ] Optional/required marked in words.
- [ ] Validation timing: submit + blur-after-touch, live clearing.
- [ ] Every rule has a specific message; same text inline and in the summary.
- [ ] Error summary gets focus and links to fields (web); first invalid field focused (desktop).
- [ ] `autocomplete`, `type`, `inputmode`, `enterkeyhint` set; paste allowed.
- [ ] Submit shows busy state, blocks double submits, keeps layout.
- [ ] Enter submits, Esc cancels dialogs, tab order matches visual order.
- [ ] Tested with a password manager, a screen reader, 200 % zoom and a long translated string.
- [ ] Server validates everything again.

## FAQ

**Should I validate while the user types?**
Not on the first attempt. Validate on blur after a field has been touched and always on submit; live updates only to clear an error or tick rules.

**Should the submit button be disabled until the form is valid?**
Usually no — keep it enabled and show errors on click, so users learn what's missing. Exception: a single required consent checkbox, with helper text saying why the button is disabled.

**How do I word an error message?**
What's wrong + how to fix it, in the field's own words: "Enter all 20 characters of your licence key." See the GOV.UK error message guidance in Sources.

**One OTP input or six boxes?**
One input with `autocomplete="one-time-code"`. If the design insists on six boxes, keep one real input underneath so paste and SMS autofill still work.

**Should I block paste in password or licence fields?**
Never. It breaks password managers and fails WCAG 3.3.8, with no security gain.

**Does WPF have built-in validation UI?**
Yes, through `INotifyDataErrorInfo` and `Validation.ErrorTemplate`; CommunityToolkit.Mvvm's `ObservableValidator` makes it simpler (code in section 10). Style the template to match the kit's error state.

**How do I handle server errors without losing input?**
Show a banner above the form with what happened and Retry, keep every value, and never clear the password field unless the password itself was wrong.

**Where's the full input behaviour spec?**
[[UI Component Behaviour Specs - Inputs and Selection]] (text field, combobox, spin button, date picker) and the sign-in and licence-activation blueprints in [[Screen Blueprints - Common App and Web Screens]].
**How should a Discord bot collect structured input?**
Slash command options for 1–3 simple values (with choices and autocomplete), a modal for free text or more fields, and a web dashboard for long configuration. Re-open modals pre-filled when validation fails.

**What is the current NIST password length guidance?**
SP 800-63B-4 (final 2025-07-31): at least 15 characters when the password is the only factor and at least 8 when it is part of multi-factor authentication; allow at least 64 characters, allow paste and managers, no forced composition rules or periodic changes. Check the exact SHALL/SHOULD wording in the official text.

## Unverified / changes fast
- The licence-key formatter's caret arithmetic is untested — **check before use** with paste in the middle of a key.
- WinUI 3 input validation status in Windows App SDK 2.x.
- `:user-invalid` is supported in current Chrome, Edge, Firefox and Safari (Baseline since 2023, **unverified** exact versions); keep the JS `aria-invalid` path as the main signal.
- iOS Safari's 16 px zoom threshold has been stable for years but is undocumented behaviour.
- Dialog button order on Windows 11 (primary first) follows the WinUI `ContentDialog` default; check your control library.
- **Updated 2026-12-01:** NIST SP 800-63B-4 was published as final on 2025-07-31; secondary sources report a 15-character minimum for single-factor passwords and 8 within MFA. Whether 15 is "SHALL" or "SHOULD" in the final text was not confirmed directly.
- Compose autofill `ContentType` semantics API and Discord modal component support (selects in modals) are recent — check current versions.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — sign-in, sign-up, forgot password, passkeys and licence activation blueprints.
- [[UI Component Behaviour Specs - Inputs and Selection]] — keyboard maps and states for every input.
- [[Reference Repos - Security and Password Apps]] — Bitwarden and KeePassXC unlock/create-vault forms.
- [[Reference Repos - Websites and Web Apps]] — shadcn/ui form components; Cal.diy and Documenso sign-up flows.
- GOV.UK Design System, Error message — https://design-system.service.gov.uk/components/error-message/
- WAI-ARIA APG — https://www.w3.org/WAI/ARIA/apg/
- Fluent 2 — https://fluent2.microsoft.design/
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — form widths (400–520 px), input focus ring recipe.
- [[Sleek SaaS and Web App UI References]] — sign-in, onboarding and settings forms from Clerk, Mercury, Resend.
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] — modal limits and patterns.

## Sources
- GOV.UK Design System – Error message (writing rules, placement, example wordings; checked 2026-11): https://design-system.service.gov.uk/components/error-message/
- GOV.UK Design System – Error summary and Validation pattern: https://design-system.service.gov.uk/components/error-summary/ · https://design-system.service.gov.uk/patterns/validation/
- WHATWG HTML – Autofill (`autocomplete` tokens): https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill
- W3C – Understanding SC 3.3.1 Error Identification, 3.3.3 Error Suggestion, 3.3.8 Accessible Authentication: https://www.w3.org/WAI/WCAG22/Understanding/
- NIST SP 800-63B (password length, paste, no composition rules): https://pages.nist.gov/800-63-4/sp800-63b.html
- Microsoft Learn – CommunityToolkit.Mvvm ObservableValidator: https://learn.microsoft.com/en-us/dotnet/communitytoolkit/mvvm/observablevalidator
- MDN – `:user-invalid`, `inputmode`, `enterkeyhint`: https://developer.mozilla.org/en-US/docs/Web/CSS/:user-invalid
- NIST SP 800-63B-4 (final, 2025-07-31) – Passwords: https://pages.nist.gov/800-63-4/sp800-63b/passwords
- Enzoic – NIST SP 800-63B Rev 4 summary (15/8 character minimums; secondary): https://www.enzoic.com/blog/nist-sp-800-63b-rev4/
- Discord Developer Docs – Modals and text inputs: https://discord.com/developers/docs/interactions/receiving-and-responding#interaction-response-object-modal
- Apple Developer – textContentType: https://developer.apple.com/documentation/uikit/uitextinputtraits/textcontenttype

## Related
- [[Forms and Validation with React Hook Form and Zod]] — web implementation
- [[Component State Matrix]] — text input states
- [[Accessibility and UX of Security Apps]] · [[Web Accessibility WCAG 2.2 AA]] · [[Accessibility Checklist]]
- [[MVVM and Dependency Injection]] · [[Testing MVVM View Models]]
- [[Localisation Layout - RTL and Text Expansion]] — labels that grow
- [[Illustration and Empty-State Art Direction]] — error and success screens
- [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]
- [[Search UX - Search Boxes, Results and Filters]] — search fields, autocomplete and filters
