---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, security, accessibility]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "Accessible, low-friction UX for security-app screens such as an encrypted journal's unlock, an authenticator's code list, a file encryptor's dangerous actions and a password generator or health dashboard (copy/reveal feedback, auto-lock warnings, onboarding) mapped to WCAG 2.2 (3.3.8 Accessible Authentication, 2.2.1 Timing Adjustable) and NIST SP 800-63B-4, with WPF automation tips, copy text and a Windows test plan."
use-when: ["designing the unlock screen or password setup of any security app", "making auto-lock and clipboard timers accessible", "designing a password generator or health dashboard UI", "writing error and warning messages for a security app", "testing a WPF/WinUI security app with Narrator and NVDA"]
stack: [wpf, winui, windows, wcag]
level: intermediate
---

# Accessibility and UX of Security Apps

Security features nobody can use don't protect anybody. This note covers accessible, low-friction design for the screens that matter most in security apps: the unlock screen of an encrypted notes or journal app, the code list of a 2FA authenticator, the confirm-and-delete flows of a file encryptor or shredder, and the generator and health dashboard of a password manager, plus auto-lock timers and copy feedback that all of them share. WCAG references are included so you can test against something concrete.

> [!summary] TL;DR
> - **Paste on, show-password toggle, Windows Hello** on the unlock screen: WCAG 2.2 SC 3.3.8 (AA) and NIST SP 800-63B-4 (paste SHOULD be allowed, password managers SHALL be allowed, show-password SHOULD be offered) agree.
> - Auto-lock and clipboard timers must be **adjustable over ≥ 10× the default or turnable off**, or **warn ≥ 20 s ahead with a one-step "stay unlocked"** (WCAG 2.2.1). OS events (Win+L, sleep) can still lock immediately.
> - Never colour alone: strength = bar + words + bits; health rows = icon + text + count.
> - Announce state changes politely ("Password copied, clears in 20 seconds"), never the secret itself; offer "spell it out" on demand.
> - Friction only on dangerous actions (plaintext export, delete vault, disabling lock), with named buttons and re-authentication.

## Use this note when

- You're designing or reviewing any screen of a security app.
- You need concrete WCAG criteria and messages to test against.

Read instead:
- Authenticator code-list logic: [[TOTP Authenticator Build Guide]].
- Password-manager product patterns and feature logic: [[Password Manager Teardowns]], [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]].
- General accessibility: [[Accessibility Checklist]], [[Accessibility Testing for Windows Apps]].
- Clipboard timer behaviour: [[Secure Clipboard and Auto-Clear]].

## 1. Principles

| Principle | What it means here | Source idea |
|---|---|---|
| Don't make people remember or transcribe | Allow paste and password managers in every field, offer show-password, support Windows Hello | WCAG 2.2 SC 3.3.8 Accessible Authentication (Minimum), Level AA |
| Time limits are adjustable | Auto-lock and clipboard timers configurable over a wide range, with warnings | WCAG SC 2.2.1 Timing Adjustable, Level A, which explicitly covers security timeouts |
| Errors explain how to fix | "Password must be at least 12 characters" not "Invalid" | General usability; NIST 800-63B-4 also says to tell users *why* a password was rejected |
| Never colour alone | Strength meter has text + bar; health issues have icons + labels | WCAG 1.4.1 Use of Color (general knowledge) |
| Safe defaults, power options | Strong defaults, advanced settings tucked away, not removed | |
| Honest friction | Add friction only to dangerous actions (export, delete vault, disable lock) | |

### What WCAG 3.3.8 means for your app
- Your **unlock password field must allow paste** (whether the app is a journal, an authenticator or a file encryptor) and must work with password managers, on-screen keyboards and dictation.
- Requiring a cognitive test is allowed only with an exception, for example a mechanism that helps (paste, a password manager) or an alternative method (Windows Hello). So: **keep paste on**, add **show password**, and offer Hello quick unlock.
- A show-password toggle isn't strictly required by 3.3.8, but the W3C guidance recommends it.

### What WCAG 2.2.1 means for auto-lock
Security timeouts are time limits under this criterion; whether a given lock could instead claim the "essential" exception is debatable, so the safe course is to meet one of the options below. To comply:
- Let the user **turn off or adjust** idle lock over a wide range (WCAG's "adjust" option is at least 10× the default; e.g. default 15 min → allow up to 150 min or "never" with a warning).
- Or **warn before locking** and give at least 20 s to extend with a simple action, such as a toast "Locking in 30 s - Stay unlocked".
- Locking on Windows session lock / sleep is an OS event, not a content timeout. Keep it on by default.
- Clipboard auto-clear: offer 10 s-5 min and "never" (with a warning). KeePassXC defaults to 10 s per its config source. That's short for people using switch access or screen readers, so show the countdown and let it be extended.

## 2. Unlock screen

```
┌──────────────────────────────────────┐
│  🔒  Example Journal                  │
│  File: C:\Users\…\OneDrive\diary.pmv │  ← shows WHICH file (phishing/wrong-file guard)
│                                      │
│  Password                            │  ← visible label, not placeholder-only
│  [••••••••••••••••••••]  [👁 Show]   │  ← paste allowed, show toggle, Caps Lock warning
│  ⚠ Caps Lock is on                   │
│                                      │
│  [ Unlock ]   [ Use Windows Hello ]  │  ← Enter submits; Hello is a real button
│  Forgot password? → Use recovery key │
└──────────────────────────────────────┘
```

Checklist:
- [ ] Label element tied to the field (`AutomationProperties.LabeledBy` in WPF, `AutomationProperties.Name` at minimum).
- [ ] Focus starts in the password field; `Enter` unlocks; `Esc` doesn't clear the field.
- [ ] Caps Lock warning announced to screen readers (live region / `AutomationProperties.LiveSetting="Polite"` in WPF on .NET 4.7.1+ / .NET Core 3+; verify for your UI framework).
- [ ] Progress spinner during the KDF with text "Unlocking…" (Argon2id takes ~0.5-1 s), so people don't press Enter again.
- [ ] Wrong password: message near the field, focus stays in the field, text selected for retyping. Growing delay shown as text ("Try again in 4 s").
- [ ] Never hide *why* unlock is slow or failing behind a generic error once the vault is known to be damaged (see the walkthrough's error rules).

## 3. Generator UI (passwords, passphrases, recovery codes)

Password managers need this screen most, but the same rules apply to a file encryptor's "generate passphrase" button or an app's recovery-code screen.

```
┌ Generate ───────────────────────────────────────────┐
│  (•) Random   ( ) Passphrase   ( ) PIN              │
│                                                     │
│  k7#Rm2v!Qx9@LpT4wZs&                 [⟳] [Copy]    │ ← monospace, large, selectable
│  Very strong · 131 bits · ~20 characters            │ ← text + bar, not colour only
│  ███████████████████████████████░░                  │
│                                                     │
│  Length  [——————●———] 20   [ 20 ]                    │ ← slider AND numeric input
│  [x] A-Z  [x] a-z  [x] 0-9  [x] !@#$                │
│  [x] Avoid look-alikes (l 1 I O 0)                  │
│  Site rules: [ Max length 16, no symbols ▾ ]        │ ← presets for awkward sites
│                                                     │
│  [ Use this password ]                              │
└─────────────────────────────────────────────────────┘
```

UX details that matter:
- **Monospace font with distinguishable glyphs**, optionally colour-coded digits and symbols (plus underline/weight so it's not colour-only). Character spacing helps people who must type it on a TV or console.
- **Passphrase mode** (Diceware/EFF list) for things people must type: Wi-Fi, an encryption passphrase, an app's unlock password. Default passphrase settings: 5-6 words, separator `-`, capitalised words.
- **Slider + number box**: sliders are hard for keyboard and motor-impaired users; the number box gives precise control. Both must be keyboard operable (arrow keys change length by 1, PageUp/Down by 5).
- **Regenerate** must not move focus. Announce "New password generated, very strong" politely, not the password itself (screen readers would read it aloud in an open office). Offer a separate "Read password character by character" button that spells it out ("k, seven, hash, capital R…").
- **Site rules presets** (max length, allowed symbols) so users don't give up and choose `Password1!`.
- **History**: last 20 generated values in the encrypted vault (people lose the password between "generate" and "save"). Bitwarden and others keep a generator history (general knowledge).

Entropy display (C#):

Not run — check before use.
```csharp
static double EntropyBits(int length, int alphabetSize) => length * Math.Log2(alphabetSize);
static double PassphraseBits(int words, int listSize = 7776) => words * Math.Log2(listSize); // EFF long list
static string Label(double bits) => bits switch
{
    < 50  => "Weak",
    < 70  => "Fair",
    < 100 => "Strong",
    _     => "Very strong"
};   // thresholds are a product choice, not a standard - state them in your docs
```

## 4. Password health dashboard (password managers)

Lay it out as a to-do list, not a scare screen.

```
┌ Password health ─────────────────────────────────────────┐
│  Score 72 / 100   ▲ +6 this week                          │
│                                                           │
│  ❗ 3 exposed in breaches        [Review]                 │ ← most urgent first
│  ⚠ 11 reused (4 groups)         [Review]                 │
│  ⚠ 7 weak                       [Review]                 │
│  ℹ 5 sites offer 2FA you don't use  [Review]             │
│  ℹ 2 HTTP-only addresses        [Review]                 │
│  ✓ No expired cards                                       │
│                                                           │
│  Breach check: ON (k-anonymity, last run 2 h ago) [Info]  │ ← explain the network call
└───────────────────────────────────────────────────────────┘
```

Design rules:
- **Group by action**, sorted by severity; each row has a count, an icon *and* text.
- Item view: "Change password" opens the site's change-password page if known (the well-known URL `/.well-known/change-password` is a W3C convention; general knowledge, verify browser support), then **generate + save** in one flow, then mark resolved.
- **"Ignore for this item"** with a reason (e.g. "Shared Wi-Fi, can't change"). Otherwise the score never reaches 100 and users stop looking.
- Celebrate progress (score trend), but avoid gamification that pushes risky bulk changes.
- Run checks **locally**. Breach check is opt-in, with plain-language info on what leaves the device (the first 5 hex characters of a SHA-1 hash).
- Reuse detection without keeping plaintext sets around: compute `HMAC-SHA256(sessionKey, password)` per item in memory during the scan, group equal tags, then wipe.

Not run — check before use.
```csharp
// Reuse groups - in-memory only, session key discarded afterwards
static Dictionary<string, List<string>> ReuseGroups(IEnumerable<(string id, byte[] pwUtf8)> items)
{
    var sessionKey = RandomNumberGenerator.GetBytes(32);
    var groups = new Dictionary<string, List<string>>();
    foreach (var (id, pw) in items)
    {
        var tag = Convert.ToHexString(HMACSHA256.HashData(sessionKey, pw));
        (groups.TryGetValue(tag, out var l) ? l : groups[tag] = new()).Add(id);
    }
    CryptographicOperations.ZeroMemory(sessionKey);
    return groups.Where(g => g.Value.Count > 1).ToDictionary(g => g.Key, g => g.Value);
}
```

## 5. Copy, reveal and timers feedback

| Action | Feedback | Accessibility note |
|---|---|---|
| Copy password | Toast "Password copied - clears in 20 s" with countdown + "Clear now" | Toast must be announced; don't steal focus |
| Reveal password | Eye toggle with state ("Hide password" / "Show password") | Toggle button with pressed state exposed to UIA |
| TOTP code | Code + ring + "12 s left" text | Don't announce every second; announce on focus |
| Auto-lock warning | Toast 30 s before: "Locking soon - Stay unlocked" | Meets the WCAG 2.2.1 "extend" option |
| Clipboard cleared | Subtle status-bar text | Optional sound off by default |

## 6. Dangerous actions

- **Export plaintext**: three-step dialog (what it is → where to save → re-enter the password), and a red, named button "Export unencrypted file" (not "OK").
- **Delete vault / items / notes**: items go to an encrypted trash for 30 days. The vault itself needs typing its name. A shredder or "delete original after encrypting" option in a file encryptor gets the same named button and a list of what will be removed.
- **Disable auto-lock / clipboard clear**: allowed (accessibility!), with a one-line consequence explanation.
- Confirmation dialogs: the destructive button is never the default; `Esc` cancels.

## 7. Onboarding

1. Create or import: an authenticator offers QR / otpauth / migration import; a password manager offers browser or other-manager import first if one is detected; a notes app offers a plain folder import.
2. Choose the unlock password, with guidance: "Use 4-6 random words. Length beats symbols." NIST SP 800-63B-4 sets a 15-character minimum for single-factor passwords and forbids composition rules, so don't demand "1 symbol, 1 digit".
3. Save the Emergency Kit (print/PDF) and confirm it by typing back 4 groups of the recovery key.
4. Optional: Windows Hello quick unlock, browser extension, sync folder.
5. Run the first health scan.

## 8. Message catalogue (copy you can reuse)

| Situation | Message | Why this wording |
|---|---|---|
| Wrong password | "That password didn't unlock this vault. Check Caps Lock and keyboard layout." | Actionable; no blame; hints at the common cause |
| Growing delay | "Too many tries. You can try again in 8 seconds." | Shows the wait as text, not only a disabled button |
| Weak new unlock password | "This password is on a list of commonly used passwords. Try 4-6 random words instead." | NIST: tell users why it was rejected |
| Too short | "Use at least 15 characters. A few random words is easiest." | Matches NIST single-factor minimum |
| Copy | "Password copied. It clears from the clipboard in 20 seconds." | States the safety behaviour |
| Clipboard cleared | "Clipboard cleared." | Short; status bar, polite |
| Lock warning | "Locking in 30 seconds. Stay unlocked?" + button | WCAG 2.2.1 extend option |
| Damaged vault | "This vault file is damaged or was changed. Your backups are safe; restore one?" | Only after a slot opened (walkthrough rules) |
| Plaintext export | "This file will NOT be encrypted. Anyone who gets it can read every password." | Plain, specific risk |
| Breach found | "This password appears in 1,204 known breaches. Change it on example.com." | Count + next step |
| Breach check off | "Not checked — breach checking is off." | Never imply "safe" |

## 9. WPF / WinUI implementation notes

| Need | WPF | WinUI 3 |
|---|---|---|
| Label a field | `AutomationProperties.LabeledBy="{Binding ElementName=Lbl}"` | `AutomationProperties.LabeledBy` or `Header` on `PasswordBox` |
| Polite announcement | `AutomationProperties.LiveSetting="Polite"` on a status `TextBlock`, then raise `LiveRegionChanged` via its automation peer | `AutomationProperties.LiveSetting` + peer `RaiseAutomationEvent(LiveRegionChanged)` |
| Reveal toggle | `ToggleButton` with `AutomationProperties.Name` that changes ("Show password"/"Hide password") | `PasswordBox.PasswordRevealMode` (`Peek`/`Visible`/`Hidden`) |
| Countdown ring | Decorative: `AutomationProperties.AccessibilityView="Raw"` (**unverified** property name in WPF) + a text "12 s left" | Same idea |
| Reduced motion | `SystemParameters.ClientAreaAnimation` | `UISettings.AnimationsEnabled` |
| High contrast | `SystemParameters.HighContrast` + system brushes | Theme resources `HighContrast` dictionary |

Exact property names marked unverified should be checked against the docs for your framework version.

## 10. Testing accessibility on Windows

- **Narrator** (`Win+Ctrl+Enter`) and **NVDA**: walk unlock → generate → save → copy → lock with eyes closed.
- **Accessibility Insights for Windows** (Microsoft tool; general knowledge) for UIA tree and contrast checks.
- Keyboard only: every action reachable, visible focus ring, logical tab order, no keyboard traps in custom controls.
- High contrast themes (`Alt+Left Shift+Print Screen`) and 200% text scaling.
- Reduced motion: honour the Windows animation setting for countdown rings and toasts.
- Contrast: text ≥ 4.5:1, large text and UI components ≥ 3:1 (WCAG 2.x thresholds; general knowledge).

## Quick reference: criteria used in this note

| Criterion | Level | What it requires here |
|---|---|---|
| WCAG 2.2 SC 3.3.8 Accessible Authentication (Minimum) | AA | No cognitive test unless an alternative or assistance exists (paste, password managers, Hello) |
| WCAG 2.2 SC 3.3.9 Accessible Authentication (Enhanced) | AAA | Stricter version (no object/content recognition exceptions) |
| WCAG SC 2.2.1 Timing Adjustable | A | Turn off, adjust ≥ 10×, or warn + ≥ 20 s to extend |
| WCAG SC 1.4.1 Use of Color | A | Never colour alone |
| WCAG SC 1.4.3 / 1.4.11 Contrast | AA | 4.5:1 text, 3:1 large text and UI components |
| WCAG SC 4.1.3 Status Messages | AA | Copy/clear/lock notices announced without focus change |
| NIST SP 800-63B-4 §3.1.1.2 | — | Allow password managers (SHALL), paste (SHOULD), show password (SHOULD), explain rejections (SHALL offer guidance) |

## Worked example

The rules above apply beyond desktop vaults. Here they are applied to **a web sign-in page for any service** (password, then a TOTP code or passkey), which is where most people meet authentication, followed by the desktop **lock-warning toast** from section 5.

**Step 1 - markup that password managers, screen readers and dictation all understand.**

Not run — check before use.
```html
<form method="post" action="/signin" novalidate>
  <h1>Sign in</h1>
  <div id="form-error" role="alert" aria-live="assertive"></div>

  <label for="email">Email</label>
  <input id="email" name="email" type="email" autocomplete="username webauthn" required
         aria-describedby="form-error">

  <label for="password">Password</label>
  <div class="pw-row">
    <input id="password" name="password" type="password" autocomplete="current-password" required
           aria-describedby="caps form-error">
    <button type="button" id="toggle" aria-pressed="false" aria-controls="password">Show password</button>
  </div>
  <p id="caps" hidden>Caps Lock is on.</p>

  <button type="submit">Sign in</button>
  <button type="button" id="passkey">Sign in with a passkey</button>
  <a href="/forgot">Forgot your password?</a>
</form>

<!-- Second step -->
<label for="otp">6-digit code from your authenticator app</label>
<input id="otp" name="otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="8">
```

Points that map to the criteria: visible `<label>`s (not placeholders); **no `onpaste` blocking** and no `autocomplete="off"` (3.3.8 and NIST); `autocomplete="current-password"` / `new-password` / `one-time-code` so managers fill correctly; `webauthn` in the username token lets browsers offer passkeys in autofill (conditional UI); a real passkey button as the "alternative method".

**Step 2 - show-password and Caps Lock with correct state.**

Not run — check before use.
```js
const pw = document.getElementById('password'), t = document.getElementById('toggle');
t.addEventListener('click', () => {
  const show = pw.type === 'password';
  pw.type = show ? 'text' : 'password';
  t.setAttribute('aria-pressed', String(show));
  t.textContent = show ? 'Hide password' : 'Show password';
  pw.focus();                                             // keep the user where they were
});
pw.addEventListener('keyup', e => {
  document.getElementById('caps').hidden = !e.getModifierState('CapsLock');
});
pw.form.addEventListener('submit', () => { pw.type = 'password'; });   // don't let browsers save it as visible text
```

**Step 3 - server messages that are safe and useful (ASP.NET Core).** One generic message for wrong email or password (no account enumeration), the wait time as text when rate-limited, and focus returned to the form.

Not run — check before use.
```csharp
app.MapPost("/signin", async (HttpContext ctx, SignInService svc) =>
{
    var form = await ctx.Request.ReadFormAsync();
    var r = await svc.TryPasswordAsync(form["email"]!, form["password"]!);
    return r switch
    {
        { Ok: true }          => Results.Redirect("/signin/2fa"),
        { RetryAfter: { } w } => Results.Content(Page.SignIn(error: $"Too many attempts. Try again in {Math.Ceiling(w.TotalSeconds)} seconds."), "text/html", statusCode: 429),
        _                     => Results.Content(Page.SignIn(error: "That email and password didn't match. Check Caps Lock and try again."), "text/html", statusCode: 401)
    };
}).RequireRateLimiting("auth-ip");
```

The error goes into `#form-error` (a `role="alert"` region), so screen readers announce it once. Keep the typed email in the field; clear only the password.

**Step 4 - desktop lock warning that meets WCAG 2.2.1.** For a desktop vault or authenticator: 30 seconds before the idle lock, show a non-modal toast with one button; any input or the button resets the timer.

Not run — check before use.
```csharp
// WPF: status TextBlock with AutomationProperties.LiveSetting="Polite" named LockNotice.
void OnIdleTick(TimeSpan idle, TimeSpan lockAfter)
{
    var left = lockAfter - idle;
    if (left <= TimeSpan.FromSeconds(30) && !LockToast.IsVisible)
    {
        LockToast.Visibility = Visibility.Visible;                       // contains [Stay unlocked]
        LockNotice.Text = $"Locking in {Math.Ceiling(left.TotalSeconds)} seconds. Stay unlocked?";
        var peer = UIElementAutomationPeer.FromElement(LockNotice) ?? UIElementAutomationPeer.CreatePeerForElement(LockNotice);
        peer?.RaiseAutomationEvent(AutomationEvents.LiveRegionChanged); // announced once, focus not moved
    }
    if (left <= TimeSpan.Zero) LockNow();
}
void StayUnlocked_Click(object s, RoutedEventArgs e) { _lastActivity = DateTime.UtcNow; LockToast.Visibility = Visibility.Collapsed; }
```

Plus a setting "Lock after: 1 / 5 / 15 / 30 / 60 / 150 minutes / Never (not recommended)" so the "adjust ≥ 10×" option is also met.

**Step 5 - test it like a user.** With NVDA or Narrator: tab through the sign-in page, paste a password from a password manager, toggle show/hide (hear "pressed"/"not pressed"), submit a wrong password (hear the error once), sign in with a passkey. On the desktop app: wait for the lock warning with the screen reader on and extend it without a mouse.

## 11. Mobile: the same rules on iOS and Android

| Need | iOS (SwiftUI / UIKit) | Android (Compose / Views) |
|---|---|---|
| Let password managers fill | `.textContentType(.password)` / `.newPassword` / `.oneTimeCode`; Associated Domains for app-site pairing | `autofillHints` (`AUTOFILL_HINT_PASSWORD`, `"newPassword"`, `"smsOTPCode"`); Compose `semantics { contentType = ContentType.Password }` (newer Compose versions; **unverified** API name) |
| Show password | `SecureField` + toggle to `TextField`, label changes "Show/Hide password" | `PasswordVisualTransformation` toggle; `contentDescription` changes |
| Biometric unlock | LocalAuthentication `LAContext.evaluatePolicy(.deviceOwnerAuthentication, …)` (falls back to device passcode) | `BiometricPrompt` with `BIOMETRIC_STRONG or DEVICE_CREDENTIAL` |
| Block screenshots of secrets | Hide content when `scenePhase` becomes inactive (app switcher snapshot) | `WindowManager.LayoutParams.FLAG_SECURE`; TalkBack still reads the screen, so it does not hurt accessibility |
| Announce copy | `UIAccessibility.post(notification: .announcement, argument: "Code copied")` | `view.announceForAccessibility(...)` is discouraged on newer Android; prefer a live region `semantics { liveRegion = LiveRegionMode.Polite }` |
| Dynamic type / font scale | Support Dynamic Type up to accessibility sizes; codes must not truncate | Use `sp`; test at 200% font scale |

Rule that catches most mobile bugs: **a TOTP code must be read as digits, not as a number**. VoiceOver and TalkBack read `482913` as "four hundred eighty-two thousand…". Give the code an accessibility label with spaces between digits.

## 12. Worked example 2: a mobile authenticator code list (iOS and Android)

Not run — check before use (SwiftUI, iOS 17+).
```swift
struct CodeRow: View {
    let issuer: String, account: String, code: String, secondsLeft: Int
    @State private var copied = false

    var spokenCode: String { code.map(String.init).joined(separator: " ") }   // "4 8 2 9 1 3"

    var body: some View {
        Button {
            UIPasteboard.general.setItems([[UIPasteboard.typeAutomatic: code]],
                                          options: [.localOnly: true,                       // not to Universal Clipboard
                                                    .expirationDate: Date().addingTimeInterval(30)])
            copied = true
            UIAccessibility.post(notification: .announcement, argument: "\(issuer) code copied. Clears in 30 seconds.")
        } label: {
            VStack(alignment: .leading) {
                Text(issuer).font(.headline)
                Text(account).font(.subheadline).foregroundStyle(.secondary)
                Text(code.prefix(3) + " " + code.suffix(3)).font(.system(.title, design: .monospaced))
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(issuer), \(account)")
        .accessibilityValue("Code \(spokenCode). \(secondsLeft) seconds left.")
        .accessibilityHint("Double-tap to copy")
    }
}
```

Not run — check before use (Jetpack Compose).
```kotlin
@Composable
fun CodeRow(issuer: String, account: String, code: String, secondsLeft: Int, onCopy: () -> Unit) {
    val spoken = code.toCharArray().joinToString(" ")
    Row(
        Modifier
            .fillMaxWidth()
            .clickable(onClickLabel = "Copy code") { onCopy() }
            .semantics(mergeDescendants = true) {
                contentDescription = "$issuer, $account. Code $spoken. $secondsLeft seconds left."
            }
            .padding(16.dp)
    ) {
        Column(Modifier.weight(1f)) {
            Text(issuer, style = MaterialTheme.typography.titleMedium)
            Text(account, style = MaterialTheme.typography.bodyMedium)
        }
        Text("${code.take(3)} ${code.drop(3)}", fontFamily = FontFamily.Monospace, fontSize = 28.sp)
    }
}

// onCopy: mark the clip sensitive so Android 13+ hides it from the clipboard preview.
fun copySensitive(context: Context, label: String, code: String) {
    val cm = context.getSystemService(ClipboardManager::class.java)
    val clip = ClipData.newPlainText(label, code).apply {
        description.extras = PersistableBundle().apply { putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true) }
    }
    cm.setPrimaryClip(clip)
}
```

Acceptance for this example: with VoiceOver/TalkBack on, each row is one stop, reads issuer, account, code digit by digit and time left, and one double-tap copies with an announcement. The countdown is not announced every second. At the largest text size the code wraps rather than truncating. See [[Secure Clipboard and Auto-Clear]] for the clipboard side.

## 13. Security warnings people actually read

Research on browser warnings found that people click through warnings they see often; Chrome and Firefox redesigns that cut jargon and made the safe choice the obvious button improved adherence (Akhawe and Felt, USENIX Security 2013; Felt et al., CHI 2015). For any security app:

| Do | Don't |
|---|---|
| Warn rarely, so each warning means something | Show a warning on every launch ("Remember to back up!") |
| Name the specific risk and the specific object ("`tax-2026.pdf.enc` was changed after it was encrypted") | Generic "Security error" |
| Make the safe action the primary button | Make "Continue anyway" the default |
| Put the unsafe override behind a second step, not a hidden menu | Remove the override entirely (users switch to worse tools) |
| Explain what happens next ("The file was not opened. Your other files are fine.") | Leave users guessing whether damage spread |

## 14. Recovery and lockout without excluding people

- Offer **two independent recovery routes** where the design allows (printed recovery key and a second device or trusted contact). One route fails people with memory or vision impairments more often.
- Recovery keys use an alphabet without look-alikes (Crockford Base32 or word lists) and are grouped in 4-5 character blocks; accept input with or without dashes, any case.
- Lockout delays grow but never become permanent for a **local** vault: a permanent lockout on an offline file punishes the owner and does not stop an attacker who copies the file.
- For server accounts (sync, sharing), rate-limit by account and IP, and send the owner a notice; give a recovery path that does not require a phone number only.
- Cognitive accessibility (W3C COGA guidance): plain language, one task per screen, no time pressure during recovery, progress shown ("Step 2 of 3").

## 15. Discord bots and Roblox games: security UX in other surfaces

- **Discord bot**: show anything sensitive (API keys a server admin pastes, audit results, appeal links) in **ephemeral** replies; ask for secrets through a **modal**, never a public message; put destructive moderator actions (mass ban, purge) behind a confirm button that only the invoking user can press and that expires after 60 s. See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].
- **Roblox game**: trade and purchase confirmations show the exact item and price in large text with a 1-2 s button delay to stop accidental taps; use `GuiService` selection support so gamepad and keyboard players can reach every confirm button; never ask players for passwords or off-platform logins (it breaks Roblox rules and trains players to fall for scams). See [[Common Roblox Exploits and How to Stop Them]].

## What great looks like (accessible security UX)

- [ ] Every credential field allows paste and password-manager fill, has a visible label, the right `autocomplete`/content type, and a show toggle with exposed state.
- [ ] Every timer (auto-lock, clipboard clear, sharing-link expiry shown to the user) is adjustable or warns ≥ 20 s ahead with a one-step extend.
- [ ] Screen readers hear state changes once, politely, and never hear a secret unless the user asks.
- [ ] Codes and keys are read digit by digit and displayed in a monospace font with look-alike-free alphabets where you choose the alphabet.
- [ ] Every dangerous action has a named button, a non-destructive default and an explanation of the consequence.
- [ ] Contrast, keyboard-only use, 200% text and high-contrast mode tested on each platform you ship.
- [ ] A screen reader user completed onboarding, unlock, copy, lock and recovery in a test session.

## Common AI mistakes in security UX

| Mistake | Fix |
|---|---|
| Adding `onpaste="return false"` or `autocomplete="off"` to "harden" a form | Remove both; use proper autocomplete tokens |
| Six single-digit inputs for OTP | One input, `inputmode="numeric"`, `autocomplete="one-time-code"` |
| Using `aria-live="assertive"` for every toast | Polite for status; assertive only for errors that block progress |
| Labelling icon buttons with the icon name ("eye") | Name the action and state ("Show password") |
| Composition rules ("1 uppercase, 1 symbol") | Length plus a blocklist check, per NIST SP 800-63B-4 |
| Reading the code as a number on mobile | Digit-by-digit accessibility label |
| Disabling biometrics fallback to device passcode | Allow device credential fallback; some users cannot use biometrics |
| Hiding the auto-lock setting to "keep people safe" | Expose it with a consequence line; WCAG 2.2.1 needs it or a warning |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Blocking paste "for security" | Allow paste; it helps password-manager users and is NIST-recommended |
| Placeholder-only labels | Visible label tied to the field |
| Announcing the generated password | Announce strength only; spell out on demand |
| Countdown announced every second | Announce on focus/demand |
| Auto-lock with no warning and no setting | Warn + adjustable range |
| Clipboard clear too short for switch users, with no setting | 10 s-5 min + "never" (with warning) |
| Destructive default button | Cancel is default; named destructive button |
| Health score that can't reach 100 | "Ignore with reason" |
| `autocomplete="off"` on login fields | Use `username`, `current-password`, `new-password`, `one-time-code` |
| Different errors for "no such account" and "wrong password" | One message; enumeration helps attackers and confuses users |
| Show-password toggle without `aria-pressed` or a changing name | Expose state so screen readers say whether it is shown |
| Splitting a 6-digit code into six separate inputs | One input with `inputmode="numeric"`; split boxes break paste and autofill |

## FAQ

**Isn't allowing paste in password fields less secure?**
No. Blocking paste pushes people to shorter passwords they can type and breaks password managers. WCAG 2.2 SC 3.3.8 and NIST SP 800-63B-4 both favour allowing it.

**Do I have to let users turn auto-lock off?**
To meet WCAG 2.2.1 you need one of: turn off, adjust over at least 10× the default, or warn and allow extension. A warning toast with "Stay unlocked" plus a wide range of settings covers it while keeping a secure default.

**Should screen readers read the generated password?**
Not automatically. Announce strength and offer a "spell it out" button the user triggers.

**How do I show password strength accessibly?**
Bar plus a word ("Strong") plus bits, never colour alone, and a reason when a password is rejected.

**Is a CAPTCHA on sign-in an accessibility problem?**
Often yes: it's a cognitive test under 3.3.8 unless there's an alternative. Prefer rate limiting and passkeys; see [[API Security Hardening Checklist]].

**What about one-time codes on web forms?**
One field with `autocomplete="one-time-code"` and `inputmode="numeric"`, long enough for 8-digit codes, with paste allowed.

**Which tools should I test with on Windows?**
Narrator, NVDA, Accessibility Insights for Windows, keyboard only, high contrast and 200% text scaling ([[Accessibility Testing for Windows Apps]]).

**Does Windows Hello count as an accessible alternative?**
Yes, as an alternative to typing the password, but keep the password path fully accessible too: some users can't use biometrics.

**How should a mobile authenticator read codes aloud?**
Digit by digit with spaces in the accessibility label, plus issuer, account and seconds left, as one focus stop (worked example 2).

**Does `FLAG_SECURE` break TalkBack?**
No. It blocks screenshots, screen recording and non-secure displays; accessibility services still read the content.

**Should security warnings be scary?**
No. Specific, rare and with a clear safe default. Frequent scary warnings train people to click through.

## Unverified / changes fast

- Compose `ContentType` semantics API name and version; Android guidance on `announceForAccessibility` deprecation.
- `ClipDescription.EXTRA_IS_SENSITIVE` (Android 13+) behaviour on all OEM keyboards.
- The `webauthn` autocomplete token for conditional passkey UI and its browser support; check current browser docs.
- WPF `AccessibilityView` property name and LiveSetting support by .NET version.
- `/.well-known/change-password` browser support.
- Whether a security auto-lock qualifies for WCAG 2.2.1's essential exception (interpretation).

## Feature ideas to reuse

- An "Explain this" link on every security setting, in plain words: what it protects, what it costs.
- The spell-out-password button: handy for any app showing generated codes or keys.
- Lock warning toast with "Stay unlocked": reusable session-timeout component.
- A health dashboard as a to-do list, with ignore reasons, for privacy-cleaner and network-monitor apps ([[Other Security and Privacy App Ideas]]).

## Real-world references

- [[Standards, RFCs and Specs Every App Developer Meets]] - WCAG 2.2 row (3.3.8 Accessible Authentication, 2.5.8 Target Size), WebAuthn Level 3 and NIST SP 800-63-4.
- [[Password Manager Teardowns]] - Bitwarden's 2024 extension redesign feedback (contrast, buried primary action) and 1Password's onboarding.
- [[Reference Repos - Security and Password Apps]] - KeePassXC defaults (`Config.cpp`) for timers, and its user guide for accessibility options.
- [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] - passkey sign-in flows on the web.
- W3C, Understanding SC 3.3.8 - https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html
- HTML `autocomplete` attribute (MDN) - https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/autocomplete (from general knowledge, not re-fetched)
- passkeys.dev - https://passkeys.dev/

## Sources

Checked 2026-11 unless noted.
- https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html
- https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html
- https://pages.nist.gov/800-63-4/sp800-63b/authenticators/ — paste, password managers, show password, guidance on rejection (re-read 2026-11-27)
- https://pages.nist.gov/800-63-4/sp800-63b.html
- https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/core/Config.cpp
- https://support.1password.com/watchtower/
- https://haveibeenpwned.com/API/v3
- https://www.usenix.org/conference/usenixsecurity13/technical-sessions/presentation/akhawe — browser warning click-through study (2013; from general knowledge)
- https://developer.android.com/privacy-and-security/risks/secure-clipboard-handling — sensitive clip flag (not re-fetched)
- https://www.w3.org/TR/coga-usable/ — Making Content Usable for People with Cognitive and Learning Disabilities

## Related

- [[Sleek Mobile App UI References]] — mobile visual patterns for the authenticator example
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] — ephemeral replies and modals for sensitive bot input

- [[Accessibility Checklist]] — general checklist
- [[Accessibility Testing for Windows Apps]] — tools and methods
- [[Password Manager Teardowns]] — UI patterns from competitors
- [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] — the features behind these screens
- [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] — lock and clipboard code
- [[Secure Clipboard and Auto-Clear]] — clipboard timer UX
- [[UI Review Checklist]] — visual review
- [[Security Apps MOC]]
