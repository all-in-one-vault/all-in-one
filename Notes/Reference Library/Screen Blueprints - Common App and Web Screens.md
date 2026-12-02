---
created: 2026-11-28
updated: 2026-11-30
verified: 2026-11-28
tags: [ui, screens, layout, wireframes, ux-copy, accessibility, reference-library]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Build-ready blueprints for 18 common screens (settings with search, onboarding, sign-in/sign-up/forgot password/passkeys, licence activation, pricing, checkout success, account and billing, dashboard, list-detail, editor with sidebar, about/updates/changelog, error/offline/maintenance, admin table, tray flyout, and Roblox game main menu, shop, inventory and settings), each with an ASCII wireframe, required components, copy, states, accessibility and links to the vault's references and blueprints."
use-when: ["starting any new screen in a desktop app, website or Roblox game", "asking an AI to build a screen and wanting it to include every state and the right copy", "reviewing a screen for missing empty, error, loading or offline states", "deciding the layout of settings, pricing, auth or a tray flyout"]
stack: [react, shadcn, tailwind, wpf, winui, xaml, luau, roblox]
level: intermediate
---

# Screen Blueprints — Common App and Web Screens

> [!summary] TL;DR
> - Every screen ships with **five states**: loading, empty, populated, error, and offline/no-permission. A blueprint below isn't done until each one is drawn.
> - One primary action per screen. Put it where the eye ends (bottom-right of a dialog/form on Windows and web, bottom of a phone screen, big and central in a game menu).
> - Copy is plain and specific: buttons are verbs ("Activate licence", "Save changes"), errors say how to fix ("Enter the licence key from your receipt email"), empty states say what goes here and how to fill it.
> - Use the component specs for behaviour: [[UI Component Behaviour Specs - Inputs and Selection]] and [[UI Component Behaviour Specs - Navigation, Overlays and Data]]. This note decides **which** components, **where**, and **what they say**.
> - Each screen links to its visual references (UI References section) and its code blueprint (AI Build Kit). Read both before building.
> - Example house style (this vault's): dark galaxy base (`#0A0D13` page, `#0F1217` cards, `#15181E` raised), one neon accent, focus ring `#99B5FE`. Glow is decoration, never the only state cue — see [[Dark Mode, Glass and Neon Styles Done Right]].

## Use this note when
- You (or an AI) are about to build one of the screens in the contents list.
- A screen exists but feels unfinished — usually a missing state or vague copy.

Read instead:
- Pixel-level visual references: [[Dashboard and Settings Screen References]], [[Web and SaaS UI References]], [[Desktop and Tray App UI References]], [[Game Menus Shops and Inventory References]], [[Roblox UI References]].
- Layout systems and grids: [[App Layout Patterns - Dashboards, Settings and Tray Popups]].
- Code for shared features (settings search, licence screen, what's new): [[Reusable Feature Blueprints]].

## How an AI should use this note

- **Open it before designing any whole screen** the list covers (settings, onboarding, sign-in, licence activation, pricing, checkout success, account, dashboard, list-detail, editor, about/updates, error/offline, admin table, tray flyout, Roblox menu/shop/inventory/settings).
- **Follow "How to use a blueprint" below:** take the wireframe as structure, then the Components, States and Copy parts. Do not skip States: empty, loading, error and offline are where screens usually fail.
- **Build each component to its spec** in [[UI Component Behaviour Specs - Inputs and Selection]] and [[UI Component Behaviour Specs - Navigation, Overlays and Data]]; the blueprint says what goes where, the specs say how each part behaves.
- **Money and policy screens need a check against the live rules:** pricing, checkout and Roblox shop blueprints link the policy notes; re-read them before shipping.
- **Adapt the look to the product's design system,** not the ASCII art. Colours in docs go in backticks (e.g. `#3B5866`).
- **Cite like this:** "Built from Screen Blueprints, blueprint 16 (Game shop)".

## Contents
- [[#How to use a blueprint]]
- [[#1. Settings with search and sections]]
- [[#2. Onboarding / first run]]
- [[#3. Sign in, sign up, forgot password and passkeys]]
- [[#4. Licence activation]]
- [[#5. Pricing page]]
- [[#6. Checkout success]]
- [[#7. Account and billing]]
- [[#8. Dashboard overview]]
- [[#9. List → detail]]
- [[#10. Editor with sidebar]]
- [[#11. About, updates and changelog]]
- [[#12. Error, offline and maintenance]]
- [[#13. Admin table]]
- [[#14. Tray flyout]]
- [[#15. Game main menu (Roblox)]]
- [[#16. Game shop (Roblox)]]
- [[#17. Game inventory (Roblox)]]
- [[#18. Game settings (Roblox)]]
- [[#Pitfalls]]

---

## How to use a blueprint

Each screen has the same parts:
1. **Purpose** — the job the screen does, and what "success" looks like.
2. **Wireframe** — ASCII layout at desktop width; narrow-width changes are listed under it.
3. **Components** — the parts to use, named so they map to the spec notes and to WPF/WinUI/shadcn names.
4. **Copy** — headings, button labels, helper and error text to start from.
5. **States** — everything beyond the happy path.
6. **Accessibility** — the screen-specific checks (the general ones are in [[Accessibility Checklist]]).
7. **Links** — references and code blueprints.

Prompt tip for AI builds: paste the blueprint section into the task brief and add "implement every state listed; use the keyboard maps in the component spec notes". Template: [[AI Task Brief and Acceptance Criteria Templates]].

---

## 1. Settings with search and sections

**Purpose.** Let people find and change any setting in under 10 seconds, and trust that it saved.

**Wireframe (desktop app / web app).**
```text
┌──────────────────────────────────────────────────────────────────────┐
│ Settings                                         [🔍 Search settings ]│
├───────────────┬──────────────────────────────────────────────────────┤
│ ● General     │ General                                              │
│   Appearance  │ ┌──────────────────────────────────────────────────┐ │
│   Hotkeys     │ │ Start with Windows                        [ ●──] │ │
│   History     │ │ Opens in the tray when you sign in               │ │
│   Notifications│├──────────────────────────────────────────────────┤ │
│   Privacy     │ │ Language                      [ System default ▾]│ │
│   Advanced    │ ├──────────────────────────────────────────────────┤ │
│   ──────────  │ │ ▸ Updates                                         │ │
│   About       │ │   Channel  (•) Stable  ( ) Beta                   │ │
│               │ │   [Check for updates]   Last checked 10:42        │ │
│               │ └──────────────────────────────────────────────────┘ │
│               │                                 [Reset this page…]   │
└───────────────┴──────────────────────────────────────────────────────┘
```
Narrow (< 640px): nav becomes a list page; tapping a category pushes the section page with a back button. Search stays at the top of the list page.

**Components.**
- Nav: vertical list of links/`NavigationView` items (not tabs, not a tree unless 3+ levels). Selected item marked with `aria-current="page"`.
- Search: search field (`AutoSuggestBox` in WinUI; `Input` in a `<search>` landmark on web). Searches setting **labels, descriptions and keywords/aliases** ("dark" finds Theme).
- Rows: "setting card" = label + description on the left, control on the right. WinUI: Community Toolkit `SettingsCard` / `SettingsExpander`. Web: `Field` + `Switch`/`Select`.
- Controls: switch for instant on/off, select for 4+ choices, radio group for 2–3 visible choices, slider + number for ranges, hotkey recorder, button for actions ("Clear cache").
- Grouping: section headings; expander for related advanced options.
- Reset: per page, behind a confirm (alert dialog).

**Saving model.** Pick one and state it:
| Model | Use when | UI |
|---|---|---|
| Instant apply (default for desktop) | each setting independent, cheap to change | switches; brief "Saved" tick next to the row or a polite live region; no Save button |
| Save/Cancel | settings depend on each other, or apply is expensive (network, restart) | checkboxes and fields; sticky footer with "Save changes" + "Cancel"; warn on leaving with unsaved changes |

**Copy.**
- Labels are nouns or short verb phrases: "Start with Windows", "Theme", "Show FPS counter".
- Descriptions say the effect, not the mechanism: "Opens in the tray when you sign in" (not "Adds a registry Run key").
- Search empty (clipboard-history tool example): "No settings match 'histr'. Try another word." with a link "Search help articles" if you have docs.
- Restart needed: inline InfoBar "Restart the app to use the new language. [Restart now]".

**States.** Loading (skeleton rows, don't flash defaults then real values); saving (row spinner); save failed (revert control + inline error "Couldn't save. Check you have permission to write to the settings folder."); managed by policy (control disabled with "Managed by your organisation"); Pro-locked (lock icon + "Pro" badge + one honest upgrade link); search results view (results grouped by section with breadcrumb "Appearance › Theme", match highlighted, click scrolls to and briefly highlights the row).

**Accessibility.**
- Search results count announced ("3 settings found").
- When jumping to a result, move focus to the control, not just scroll.
- Each control's accessible name = label; description linked via `aria-describedby` / `AutomationProperties.HelpText`.
- Don't nest scroll areas; the page scrolls, the nav is sticky.

**Links.** References: [[Dashboard and Settings Screen References]] (macOS System Settings, VS Code, Discord, Linear). Layout: [[App Layout Patterns - Dashboards, Settings and Tray Popups]]. Code: [[Reusable Feature Blueprints]] section 1 (settings search) and 8 (theme switcher). Storage: [[Notifications Settings Logging and System Integration]]. Recipes: [[Cookbook - WPF and WinUI UI Recipes]].

---

## 2. Onboarding / first run

**Purpose.** Get a new user to their first success (the "aha") fast, ask only for what's needed now, and never block people who already know the app.

**Wireframe (desktop, 3 steps max).**
```text
┌──────────────────────────────────────────────────────────┐
│                                              [Skip setup]│
│              ✦  (app icon, soft glow)                    │
│        Welcome to Snapper                                │
│   Capture any window in two keystrokes.                  │
│                                                          │
│   ┌──────────────────────────────────────────────────┐   │
│   │ Step 1 of 3 · Choose your capture shortcut       │   │
│   │  (•) Print Screen    ( ) Ctrl+Shift+S            │   │
│   └──────────────────────────────────────────────────┘   │
│                                                          │
│   ● ○ ○                         [Back]   [Continue  →]   │
└──────────────────────────────────────────────────────────┘
```
Web/SaaS variant: progressive setup checklist on the dashboard ("Get started: 2 of 4 done") instead of a blocking wizard.

**Components.** Step container (dialog or full window), progress indicator ("Step 1 of 3" text + dots — dots alone aren't enough), radio group/select/switch per step, Back / Continue buttons, Skip link (top-right), optional permission priming panel, finish screen with one clear next action.

**Pattern rules.**
- Ask for nothing you can default or detect (monitor list, save folder, theme from system).
- Permission priming: explain *why* before the OS prompt ("Allow notifications so we can tell you when a capture is saved"). If denied, carry on and show how to enable later.
- End inside the product doing a real task ("Press Print Screen to take your first capture"), not on a "You're all set!" dead end.
- Store "onboarding completed" per version; re-run only for big changes (show "What's new" instead — [[Reusable Feature Blueprints]] section 12).
- Telemetry consent is its own clear step, off by default unless you have a lawful basis ([[Reusable Feature Blueprints]] section 7).

**Copy.** Headline = outcome ("Capture any window in two keystrokes"), not features. Buttons: "Continue", "Back", "Skip setup", final "Start using Snapper". Avoid "Let's get started!" filler.

**States.** Detection running ("Looking for monitors…" with spinner), shortcut already taken by another app (pick another + "Why can't I use Print Screen?" link), permission denied, offline (skip account steps; let them sign in later), resumed (returns to the step they left).

**Accessibility.** On step change move focus to the step heading and announce "Step 2 of 3, Choose a save folder". Skip is a real button reachable early in Tab order. Reduced motion: no sliding transitions, just cross-fade. Don't auto-advance on a timer.

**Links.** [[Onboarding Patterns That Work]], [[First-Time User Experience]], [[Retention Onboarding and Push]], [[Game Menus Inventory Shop and Onboarding]] (game FTUE), [[Reusable Feature Blueprints]] section 2.

---

## 3. Sign in, sign up, forgot password and passkeys

**Purpose.** Let returning users in with the fewest steps (passkey or password manager), let new users create an account without friction, and recover access safely.

**Wireframe — sign in.**
```text
┌─────────────────────────────────────────┐
│ Sign in                                 │
│                                         │
│ Email address                           │
│ [you@example.com                     ]  │  ← autocomplete="username webauthn"
│                                         │
│ Password                     [Show]     │
│ [••••••••••                          ]  │  ← autocomplete="current-password"
│                       Forgot password?  │
│                                         │
│ [          Sign in            ]         │
│ ─────────────── or ───────────────      │
│ [ 🔑 Sign in with a passkey ]           │
│ [ G  Continue with Google  ]            │
│                                         │
│ New here? Create an account             │
└─────────────────────────────────────────┘
```

**Wireframe — sign up.** Email → password (with "Show", strength meter optional, rules shown up front) → name (optional) → terms text with links (not a pre-ticked box) → "Create account". Then verify email (6-digit code field with `autocomplete="one-time-code"`, or magic link), then offer "Create a passkey for faster sign-in".

**Wireframe — forgot password.** Email field → "Send reset link" → confirmation page: "If an account exists for you@example.com, we've sent a link to reset your password. The link expires in 30 minutes." → reset page: new password + "Reset password" → signed in, with "Your password was changed" email sent.

**Components.** Text fields (email, password with show/hide), primary button, secondary passkey button, social buttons (only providers your users actually have), links, error summary, code input (`Input OTP` in shadcn, `OTP Field` in Base UI), checkbox "Keep me signed in" (optional, unchecked).

**Passkeys (web.dev guidance).**
- Keep the normal username + password form; don't make people choose a method first.
- Add `autocomplete="username webauthn"` to the username field and call `navigator.credentials.get({ mediation: "conditional", … })` on page load, so saved passkeys appear in the browser's autofill list beside passwords. Feature-detect with `PublicKeyCredential.getClientCapabilities()` (`conditionalGet`). Abort the pending call when navigating away.
- After a password sign-in, offer to create a passkey (or use conditional create); don't nag repeatedly.
- Don't demand a second factor after a passkey sign-in; passkeys are already phishing-resistant.
- Name them "passkey" consistently; let users see and delete their passkeys in account settings (with device/provider name and last used).

**Password rules (NIST SP 800-63B / NCSC style).** Allow paste and password managers; show/hide toggle; no composition rules ("one symbol, one capital"); check against breached/common password lists; generous maximum (64+). Minimum length: 8 when used with MFA, longer (NIST revision 4 says 15) for password-only accounts — **verify current numbers before quoting in UI**.

**Copy.**
- Errors (GOV.UK style): "Enter your email address", "Enter an email address in the correct format, like name@example.com", "Enter your password".
- Wrong credentials: "Email address or password is incorrect" — don't reveal which.
- Locked: "Too many attempts. Try again in 15 minutes, or reset your password."
- Forgot password: never confirm whether the email exists.
- Buttons: "Sign in", "Create account", "Send reset link", "Reset password". Use "Sign in/Sign out" consistently (not "Log in" in one place and "Sign in" in another).

**States.** Submitting (button pending, fields read-only), wrong credentials, account locked/rate-limited, email not verified (resend link with cooldown "Resend in 30s"), SSO error (provider cancelled or failed — "Google sign-in was cancelled. Try again or use your email."), passkey not available on this device, expired reset link ("This link has expired. Request a new one."), offline.

**Accessibility.** Labels visible (no placeholder-only), error summary at top with focus moved to it, `autocomplete` tokens on every field (WCAG 1.3.5), no CAPTCHA puzzles without accessible alternatives (WCAG 2.2 3.3.8 Accessible Authentication: no cognitive tests like transcribing; allowing paste and password managers satisfies it), OTP field accepts paste of the whole code.

**Desktop apps.** Don't build a password form inside the app; open the system browser with OAuth 2.0 + PKCE (loopback redirect or a custom protocol handler), then return to the app. See [[Auth Protocols OAuth OIDC JWT and Passkeys]] and [[Windows Paths Registry and Protocol Handlers Reference]].

**Links.** [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]], [[Auth Protocols OAuth OIDC JWT and Passkeys]], [[Forms and Validation UX]], [[Web Security - OWASP Top 10 2025, CSP and Headers]].

---

## 4. Licence activation

**Purpose.** Turn a paid licence key into an activated app on this device with one paste, explain limits clearly, and never punish honest users when the server is down.

**Wireframe (desktop dialog or settings page).**
```text
┌───────────────────────────────────────────────────────┐
│ Activate Snapper Pro                                  │
│                                                       │
│ Licence key                                           │
│ Find it in your receipt email from Paddle.            │
│ [ SNP-7K2Q-…-…-…                        ] [Paste]     │
│                                                       │
│ [   Activate licence   ]      Buy a licence ↗         │
│                                                       │
│ ⓘ This licence works on up to 3 devices.              │
│   Lost your key? Find my licence ↗                    │
└───────────────────────────────────────────────────────┘

Activated state:
┌───────────────────────────────────────────────────────┐
│ ✓ Snapper Pro is active                               │
│ Licensed to s•••@example.com · Lifetime · 2 of 3 devices│
│ [Manage devices ↗]   [Deactivate this device]         │
└───────────────────────────────────────────────────────┘
```

**Components.** Text field (monospace, wide, `spellcheck="false"`, `autocomplete="off"`), Paste button (reads clipboard on click), primary button, link buttons, InfoBar for status, alert dialog for "Deactivate this device?".

**Behaviour.**
- Normalise input: trim, uppercase, strip spaces and accidental "Licence key:" prefixes; accept with or without dashes.
- Validate format locally first ("Licence keys are 25 letters and numbers, like SNP-XXXX-…"), then call the server.
- Offline grace: cache a signed activation token; keep Pro working for a grace period (e.g. 14–30 days) when the server can't be reached, and say so.
- Offline activation fallback: "Activate without internet" → show a request code, user pastes a response code from a web page.
- Device limit reached: show the devices list (name, last seen) with "Deactivate" on each, from the web account page.

**Copy.**
- Errors: "Enter your licence key", "This licence key isn't recognised. Check it matches the key in your receipt email", "This licence is already active on 3 devices. Deactivate one to use it here. [Manage devices]", "This licence was refunded, so it can't be activated", "We couldn't reach the licence server. Check your connection and try again. Snapper Pro keeps working for 14 days while offline."
- Success: "Snapper Pro is active. Thanks for supporting an indie developer." (one line, then get out of the way).

**States.** Not activated (trial: "11 days left in your trial"), activating (button pending), activated, offline grace ("Last verified 3 days ago"), expired subscription (features locked, data kept, "Renew" link), revoked/refunded, device limit, server error.

**Accessibility.** Key field has a visible label and the hint about where to find it; status changes announced via live region; masked email is readable ("Licensed to s, dot dot dot, at example dot com" — consider showing the full email to the signed-in user instead).

**Links.** [[In-App Licensing Engineering]], [[Licence Server and Activation Backend]], [[Licensing and Anti-Piracy]], [[Reusable Feature Blueprints]] section 6, [[Paywalls and Upgrade Prompts in Desktop Apps]].

---

## 5. Pricing page

**Purpose.** Let a visitor pick the right plan in one look, trust the price (no surprises at checkout), and start checkout.

**Wireframe.**
```text
┌───────────────────────────────────────────────────────────────────┐
│                 Simple pricing. No surprises.                     │
│           ( Monthly | ● Yearly — save 2 months )                  │
│                                                                   │
│ ┌─────────────┐  ┌──────────────────┐  ┌─────────────┐            │
│ │ Free        │  │ Pro  ★ Most popular│ │ Lifetime    │            │
│ │ $0          │  │ $4/month          │  │ $29 once    │            │
│ │             │  │ billed $40/year   │  │             │            │
│ │ ✓ 50 shots  │  │ ✓ Unlimited       │  │ ✓ Everything│            │
│ │ ✓ Hotkey    │  │ ✓ Share links     │  │   in Pro    │            │
│ │             │  │ ✓ Priority support│  │ ✓ Updates   │            │
│ │ [Download]  │  │ [Start Pro]       │  │ [Buy Lifetime]│          │
│ └─────────────┘  └──────────────────┘  └─────────────┘            │
│ Tax included where it applies. 14-day refund, no questions.       │
│                                                                   │
│ Compare plans  (table: feature rows × plan columns)               │
│ FAQ  (accordion)                                                  │
└───────────────────────────────────────────────────────────────────┘
```
Narrow: cards stack, recommended plan first; comparison table becomes per-plan lists or a horizontally scrollable table with a sticky first column.

**Components.** Billing period switch = radio group/segmented control (two options, `role="radiogroup"` semantics), plan cards (heading, price, period, short value line, feature list, one button each), "Most popular" badge (text, not colour only), comparison `<table>` with `<caption>` and `scope` headers (✓ icons need text alternatives "Included"/"Not included"), FAQ accordion, refund/guarantee line, trust row (payment provider logos, testimonial).

**Copy and honesty rules.**
- Show the **total** price people pay: tax-inclusive where the law expects it (UK and EU consumers see VAT included; US prices are usually shown before sales tax, so say "plus tax" there). Show the billed amount for yearly ("$40 billed yearly"). Drip-pricing rules (UK DMCC Act 2024, EU price-indication rules, US FTC guidance) require mandatory fees in the headline price.
- Savings claims must be true ("Save 2 months" only if yearly = 10 × monthly).
- No fake countdowns, fake "only 3 left", pre-selected add-ons, or confirmshaming on the Free plan ("No thanks, I like messy screenshots") — see [[Dark Patterns and Ethical Monetization]] and [[Dark Patterns and the Law - Regulation Tracker]].
- Say what happens at the end of a trial and how to cancel, near the button.
- Button labels name the outcome: "Start Pro", "Buy Lifetime", "Download free".

**States.** Currency/region detected (show local currency with a switcher; [[Localising the Store Page and Pricing]]), price loading (skeleton price, not "$0"), signed-in current plan ("Your plan" badge, button "Manage plan"), promo applied ("Black Friday: 30% off, ends 2 December 2026" — real date), checkout provider down (fallback message).

**Accessibility.** Each card is a region with the plan name as heading; the price is real text (not an image); the period switch announces the change and prices update in a polite live region ("Prices now shown per year"); comparison table usable with a screen reader (row/column headers).

**Links.** [[Landing Pages That Sell an App]], [[Pricing Models for Desktop Utilities]], [[Subscriptions vs One-Time vs Lifetime Deals]], [[Free vs Pro Feature Splits]], [[Pricing Experiments and A-B Tests for a Solo Product]], [[Web and SaaS UI References]].

---

## 6. Checkout success

**Purpose.** Confirm the purchase, deliver what was bought (licence key, download, access) immediately, and reduce support emails.

**Wireframe.**
```text
┌──────────────────────────────────────────────────────┐
│            ✓  Payment complete                       │
│    Thanks, Sam. Snapper Pro (Lifetime) is yours.     │
│                                                      │
│  Your licence key                                    │
│  ┌────────────────────────────────────┐ [Copy key]   │
│  │ SNP-7K2Q-8M3N-4P5R-6S7T            │              │
│  └────────────────────────────────────┘              │
│  We've also emailed it to sam@example.com.           │
│                                                      │
│  Next steps                                          │
│  1. [Download Snapper for Windows]  (v2.4.1, 18 MB)  │
│  2. Open Snapper › Settings › Licence › Activate     │
│                                                      │
│  Order SNP-2026-11-28-0193 · $29.00 incl. tax        │
│  [View receipt ↗]   Need help? Contact support       │
└──────────────────────────────────────────────────────┘
```

**Components.** Success heading (`h1`, focused on load), read-only key display with Copy button, download button with version and size, numbered steps, receipt link (from Paddle/Stripe/Lemon Squeezy), support link, optional deep link "Open Snapper and activate" (custom protocol `snapper://activate?key=` only if your app registers it; never put the key in analytics URLs).

**Behaviour.**
- Fulfil from the payment **webhook** (e.g. Stripe `checkout.session.completed`), not from this page loading. The page polls your backend for the order status.
- The page must survive refresh and being opened twice (idempotent; look up by session/order id).
- If the webhook hasn't arrived yet, show "Confirming your payment… this usually takes a few seconds" and keep polling (with a timeout message after ~30s: "This is taking longer than usual. We'll email your key as soon as it's ready.").

**Copy.** Lead with the outcome; give the key and the next step before anything else; one line about the email copy; support route. No upsells above the key. A small "Tell a friend" or review ask can go at the very bottom.

**States.** Confirming, success, payment pending (bank transfer / SEPA: "We'll email you when your payment clears"), failed ("Your payment didn't go through. You haven't been charged. [Try again]"), already fulfilled (same page), copy success ("Copied" toast + live region), email bounced (show "Resend to another address").

**Accessibility.** Focus the success heading; Copy button announces "Licence key copied"; key text is selectable and uses a monospace font with clear 0/O and 1/l/I distinction (or exclude ambiguous characters from key generation).

**Links.** [[Payment Providers Compared - Fees Table]], [[Licence Server and Activation Backend]], [[Customer Support and Refunds Playbook]], [[VAT and Sales Tax for Software Sellers]].

---

## 7. Account and billing

**Purpose.** Let customers see what they pay for, change plan, update payment, get invoices, manage devices/passkeys and cancel — without emailing you.

**Wireframe.**
```text
┌──────────────────────────────────────────────────────────────────┐
│ Account                                                          │
├──────────────┬───────────────────────────────────────────────────┤
│ Profile      │ Plan                                              │
│ Security     │ ┌───────────────────────────────────────────────┐ │
│ ● Billing    │ │ Pro · Yearly · $40/year incl. tax             │ │
│ Devices      │ │ Renews on 28 November 2027                    │ │
│ Data & privacy│ │ [Change plan]  [Cancel subscription]          │ │
│              │ └───────────────────────────────────────────────┘ │
│              │ Payment method                                    │
│              │ Visa ending 4242 · expires 08/28  [Update ↗]      │
│              │ Billing details  (name, address, VAT/tax ID)      │
│              │ Invoices                                          │
│              │ ┌──────────┬──────────┬────────┬────────┐         │
│              │ │ Date     │ Amount   │ Status │        │         │
│              │ │ 28 Nov 26│ $40.00   │ Paid   │ PDF ↓  │         │
│              │ └──────────┴──────────┴────────┴────────┘         │
└──────────────┴───────────────────────────────────────────────────┘
```
(The card details shown come from the payment provider's API; you never store card numbers.)

**Components.** Section nav (links), plan card, buttons, invoice `<table>` with download links named "Download invoice for 28 November 2026", devices list with "Deactivate" buttons, passkeys list (name, created, last used, "Remove"), alert dialogs for destructive actions, provider-hosted portal link (Stripe Customer Portal, Paddle, Lemon Squeezy) if you don't build these yourself.

**Cancel flow.** As easy as signing up: one "Cancel subscription" button → one confirm screen stating what happens and when ("You'll keep Pro until 28 November 2027. After that you'll move to Free and keep your captures.") → done, with an email confirmation. An optional one-question "Why are you leaving?" survey that can be skipped. No maze of retention offers. Subscription rules are tightening in several regions (UK DMCC Act 2024 subscription provisions, US state auto-renewal laws, EU consumer rules) — see [[Dark Patterns and the Law - Regulation Tracker]].

**Copy.** Dates in full ("28 November 2027"), amounts with currency and tax note, statuses as words ("Paid", "Failed — update your card", "Refunded").

**States.** Free plan (upgrade card instead of plan card), trialling ("Trial ends 12 December 2026"), past due (InfoBar warning with "Update payment method"), cancelled-but-active, refunded, provider portal unavailable, loading invoices (skeleton rows), no invoices ("Invoices appear here after your first payment").

**Accessibility.** Tables with headers; destructive buttons describe the object ("Remove passkey 'Sam's phone'"); confirm dialogs focus Cancel first.

**Links.** [[Subscriptions vs One-Time vs Lifetime Deals]], [[Customer Support and Refunds Playbook]], [[Mobile Companion App Selling Tied to a Desktop Licence]], [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]].

---

## 8. Dashboard overview

**Purpose.** Answer "Is everything OK, and what needs me?" in five seconds, then link to detail.

**Wireframe.**
```text
┌───────────────────────────────────────────────────────────────────┐
│ Overview (Discord bot)           [Last 7 days ▾]   [+ New rule]   │
├───────────────┬───────────────┬───────────────┬───────────────────┤
│ Servers       │ Commands run  │ Uptime        │ Alerts            │
│ 3             │ 1,240         │ 99.8%         │ 1 needs attention │
│ ▁▂▃▅▃▂        │ ▲ 6% vs last  │ vs 99.5% last │ [Review]          │
├───────────────┴───────────────┴───────────────┴───────────────────┤
│ Usage over time (line chart, 7 days)                              │
│ ╭─╮    ╭──╮                                                       │
│ ╯ ╰────╯  ╰──                                                     │
├───────────────────────────────────┬───────────────────────────────┤
│ Recent activity                   │ Quick actions                 │
│ • Auto-mod removed a message 10:42│ [Open servers]                │
│ • Bot restarted 09:10             │ [Run health check]            │
│ [View all activity]               │                               │
└───────────────────────────────────┴───────────────────────────────┘
```
Narrow: KPI cards become a 2-column grid then 1 column; chart full width; activity list below.

**Components.** Page heading + period select + primary action, KPI cards (label, value, delta with direction **and** sign/word — "▲ 6% vs last week", not colour only), sparkline (decorative, `aria-hidden`, with the value in text), main chart (with a text summary and a data table alternative), activity list (links), quick action buttons, alert card (links to the thing to fix).

**Rules.**
- 4–6 KPIs max, ordered by importance left to right.
- Each card links to its detail view.
- Deltas say compared to what ("vs last 7 days").
- Use tabular numbers (`font-variant-numeric: tabular-nums`) so values don't jitter.
- Chart design and colours: [[Data Visualisation and Chart Design]].

**States.** First run (no data: show an onboarding checklist in place of charts, not zeros everywhere), loading (skeleton cards with fixed heights to avoid layout shift), partial failure (one card shows "Couldn't load · Retry" while others render), stale data ("Updated 5 minutes ago · Refresh"), offline (last known values, marked as such).

**Accessibility.** Cards are not buttons unless the whole card is one link (then one link, with the label as its name). Charts have a heading and a text summary ("1,240 commands this week, up 6% on last week"). Avoid auto-refresh moving focus; announce updates sparingly.

**Links.** [[Dashboard and Settings Screen References]] (Stripe, Vercel, NZXT CAM), [[App Layout Patterns - Dashboards, Settings and Tray Popups]], [[Data Visualisation and Chart Design]], [[Template - Next.js SaaS App]].

---

## 9. List → detail

**Purpose.** Browse a collection and inspect/edit one item without losing your place.

**Wireframe (wide: side by side; narrow: push navigation).**
```text
┌──────────────────────────────┬────────────────────────────────────┐
│ Recipes         [+ New]      │ Chicken curry            [⋯] [Edit]│
│ [🔍 Filter recipes        ]  │ ───────────────────────────────────│
│ Sort: Recently used ▾        │ Servings      4                    │
│ ┌──────────────────────────┐ │ Time          45 min               │
│ │▌Chicken curry   Favourite│ │ Tags          weeknight, spicy     │
│ │ Lentil soup              │ │ Shared        Off                  │
│ │ Banana bread             │ │                                    │
│ │ Pad thai                 │ │ Activity                           │
│ └──────────────────────────┘ │ Cooked 3 times this month          │
│ 4 recipes                    │                                    │
└──────────────────────────────┴────────────────────────────────────┘
```
Breakpoint: below ~720px wide, the list is its own page and the detail page has a back button; the URL/route includes the item id (`/recipes/chicken-curry`).

**Components.** Filter/search field, sort select, list (links or listbox; use a grid if rows have inline buttons), selected row indicator (accent bar + `aria-current="true"` for nav lists, or `aria-selected` in a listbox), detail panel with heading, read view vs edit view (edit in place or a form with Save/Cancel), overflow menu (Duplicate, Export, Delete), resizable splitter (APG Window Splitter: `role="separator"` focusable, arrows resize, Enter collapses).

**Rules.**
- Selecting a row updates the URL so Back/refresh/deep links work.
- Keep list scroll and selection when returning from detail.
- After delete, select the next item (or previous if it was last) and move focus there.
- Unsaved edits: warn before switching items ("Discard changes to Chicken curry?").

**States.** Empty collection (first-use empty state with "Add a recipe"), no filter results ("No recipes match 'lasag'. Clear filter"), nothing selected (detail shows a hint "Select a recipe to see it here" — on wide screens auto-select the first item instead), item loading, item not found (deleted elsewhere), save error.

**Accessibility.** List has a name ("Recipes, 4 items"); when the detail loads after selection on narrow screens, move focus to its heading; on wide screens keep focus in the list (detail updates in place, optionally announced).

**Windows.** WinUI list/details pattern (Microsoft Learn "List/details"); `NavigationView` + `Frame` for push navigation; `ListView` with `SelectionMode="Single"`; WPF `ListBox` + `ContentControl` bound to `SelectedItem`.

**Links.** [[App Layout Patterns - Dashboards, Settings and Tray Popups]], [[Desktop and Tray App UI References]], [[Cookbook - WPF and WinUI UI Recipes]], [[Cookbook - React and Frontend Recipes]].

---

## 10. Editor with sidebar

**Purpose.** A workspace for making things (level editor, overlay designer, notes): content in the middle, navigation on the left, properties on the right, commands on top.

**Wireframe.**
```text
┌────────────────────────────────────────────────────────────────────┐
│ ☰  Overlay Studio — Stream layout*      [Undo][Redo]  [Preview][Save]│
├──────────┬─────────────────────────────────────────┬───────────────┤
│ Layers   │                                         │ Properties    │
│ ▾ Scene  │                                         │ Text          │
│   ▸ HUD  │          ┌───────────────┐              │ [FPS: {fps} ] │
│   • FPS  │          │  FPS: 144     │  ← selected  │ Font  [Inter▾]│
│   • Logo │          └───────────────┘              │ Size  [ 24 ]  │
│          │                                         │ Colour [#58F]│
│ [+ Add]  │             canvas (zoom 100%)          │ ▸ Effects     │
├──────────┴─────────────────────────────────────────┴───────────────┤
│ Saved 10:42 · 1920×1080 · 3 layers · Zoom [−] 100% [+]             │
└────────────────────────────────────────────────────────────────────┘
```
Panes are resizable and collapsible; on narrow windows the side panes become toggled drawers.

**Components.** Toolbar (`role="toolbar"`, one Tab stop; WinUI `CommandBar`), tree view (layers) or list, canvas (custom; needs keyboard selection and nudging), property inspector (form controls: text, select, spin buttons, colour picker), splitters (window splitter pattern), status bar (polite live region for save state), command palette (Ctrl+K / Ctrl+Shift+P), context menus with the same commands as the toolbar.

**Keyboard.**
| Key | Action |
|---|---|
| Ctrl+S | save |
| Ctrl+Z / Ctrl+Y (or Ctrl+Shift+Z) | undo / redo |
| F6 / Shift+F6 | cycle between panes (layers → canvas → properties → toolbar) |
| Arrow keys (canvas) | nudge selected item 1px; Shift+arrows 10px |
| Delete | delete selection (with undo, no confirm) |
| Ctrl+D | duplicate |
| Ctrl+= / Ctrl+- / Ctrl+0 | zoom in / out / reset |
| Escape | deselect, or exit current tool |

**Rules.**
- Autosave or clear unsaved indicator (`*` in title, "Unsaved changes" in status). Warn on close with unsaved changes (Save / Don't save / Cancel).
- Undo for everything, so destructive actions need no confirm dialogs.
- Selection syncs between layers tree, canvas and inspector.
- Remember pane sizes and collapsed state per user.

**States.** New/empty document (canvas hint "Add a layer to start" + button), loading document, read-only (opened from a locked location), conflict (file changed on disk: "Reload" / "Keep mine"), autosave failed, offline (for cloud docs), very large document (virtualised layers list).

**Accessibility.** Each pane is a landmark/region with a name; canvas items reachable by keyboard (Tab into canvas, arrows or Tab between items, or select via the layers tree); every canvas action also available via inspector fields (WCAG 2.5.7 — no drag-only positioning); status messages via live region.

**Links.** [[UI Component Behaviour Specs - Navigation, Overlays and Data]] (toolbar, tree, command palette, drag and drop), [[Window Management for Desktop Apps]], [[Reusable Feature Blueprints]] section 11 (command palette), [[Desktop and Tray App UI References]].

---

## 11. About, updates and changelog

**Purpose.** Show what version is installed, get people onto the latest one, credit open-source licences, and tell users what changed.

**Wireframe (settings › About).**
```text
┌────────────────────────────────────────────────────────┐
│ ✦ Focus Timer                                          │
│ Version 2.4.1 (build 2411.28) · Stable channel · x64   │
│ [Copy version info]                                    │
│                                                        │
│ ┌────────────────────────────────────────────────────┐ │
│ │ ✓ You're up to date        Last checked 10:42      │ │
│ │ [Check for updates]   Automatically install updates [●─]│
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ What's new in 2.4                                      │
│ • Added: per-project timers                            │
│ • Fixed: hotkey not working after sleep                │
│ [Full changelog ↗]                                     │
│                                                        │
│ Third-party licences · Privacy policy · Terms          │
│ Send feedback · Export diagnostics                     │
│ © 2026 Your Studio Ltd                                 │
└────────────────────────────────────────────────────────┘
```

**Update states (the status card).**
| State | Text | Action |
|---|---|---|
| Idle, up to date | "You're up to date" + last checked time | Check for updates |
| Checking | "Checking for updates…" (spinner) | — |
| Available | "Version 2.5.0 is available" + 2-line summary | Download and install / View changes |
| Downloading | "Downloading 2.5.0 — 45%" (progress bar) | Cancel |
| Ready | "Restart to finish updating" | Restart now / Later |
| Failed | "Couldn't check for updates. Check your connection." | Try again |
| Managed | "Updates are managed by your organisation" | — |
| Store-installed | "Updates come from the Microsoft Store" | Open Store |

**Changelog page (web).** Newest first; each version has a heading with version and absolute date ("2.4.1 — 28 November 2026"), grouped Added / Changed / Fixed / Removed / Security (Keep a Changelog style); user-facing language ("Hotkeys now work after your PC wakes from sleep") not commit messages; anchors per version for linking from the in-app "What's new" dialog. RSS/Atom feed optional.

**Copy.** "Copy version info" copies version, build, OS version, architecture — useful for support. Avoid "A new version is available!!" urgency; say what it fixes.

**Accessibility.** Status card is a polite live region; progress bar has a name and value text; changelog headings form a navigable outline.

**Links.** [[Versioning, Changelogs and Release Notes]], [[Reusable Feature Blueprints]] sections 3 (update notification), 10 (diagnostics) and 12 (what's new), [[Packaging and Installers]], [[Open Source, Closed Source and Licences]].

---

## 12. Error, offline and maintenance

**Purpose.** When something fails, tell people what happened in plain words, what they can do, and keep their work safe.

**Wireframes.**
```text
404 (web)                               500 (web)
┌──────────────────────────────┐        ┌──────────────────────────────┐
│ Page not found               │        │ Sorry, something went wrong  │
│ If you typed the web address,│        │ on our side                  │
│ check it is correct.         │        │ Try again in a few minutes.  │
│ If you pasted the web address│        │ Your changes were saved at   │
│ check you copied the whole   │        │ 10:42.                       │
│ address.                     │        │ [Try again]  [Go to home]    │
│ [Go to the home page]        │        │ Error ID 7f3a-19 [Copy]      │
│ [Search the site       🔍]   │        │ Status: status.example.com ↗ │
└──────────────────────────────┘        └──────────────────────────────┘

Offline banner (app or web)             Maintenance (503)
┌──────────────────────────────────┐    ┌──────────────────────────────┐
│ ⚠ You're offline. Changes will   │    │ We're doing planned          │
│   sync when you reconnect. [Retry]│   │ maintenance                  │
└──────────────────────────────────┘    │ Back by 14:00 UTC on         │
                                        │ 28 November 2026.            │
Desktop crash recovery                  │ Your data is safe.           │
┌──────────────────────────────────┐    │ Follow updates ↗             │
│ Focus Timer closed unexpectedly  │    └──────────────────────────────┘
│ Your sessions are safe.          │
│ [Send report]  [Don't send]      │
│ ▸ What's in the report?          │
└──────────────────────────────────┘
```

**Rules.**
- Use the right HTTP status: 404 for missing pages, 500 for server errors, **503 with a `Retry-After` header** for maintenance (search engines then don't drop your pages). Don't return 200 for error pages.
- GOV.UK error pages are a good model for wording: plain headings ("Page not found", "Sorry, there is a problem with the service"), what to do next, no jargon, no blame.
- Show an error ID users can copy for support; log it server-side with the details. Never show stack traces to users.
- Offline: detect with failed requests (not only `navigator.onLine`, which can say online when there's no internet); queue writes locally; show a persistent banner, not a toast; retry with backoff; tell people when it's back ("You're back online").
- In apps, degrade by feature: a failed panel shows its own error with Retry while the rest works.
- Crash reporter: consent, show what's sent, never auto-upload personal data ([[Reusable Feature Blueprints]] section 4).

**Copy patterns.** "Couldn't [thing]. [Reason if known]. [What to do]." — "Couldn't save your settings. The settings file is read-only. Choose another folder in Settings › Advanced." Avoid "Oops!", "Something went wrong" alone, error codes without words, and blaming the user.

**States.** Recoverable (Retry), needs user action (fix permission, sign in again: "Your session has ended. Sign in again to continue — your draft is saved."), not recoverable (contact support), partial (some items failed: list them), rate-limited ("Too many requests. Try again in 30 seconds." with countdown).

**Accessibility.** Error page `<title>` reflects the error ("Page not found – Snapper"); focus the heading; offline/online changes announced via polite live region once (not every retry).

**Links.** [[Error Handling Result Types and Resilience]], [[Data Fetching and State on the Web]], [[Hosting and Deploying Websites]], [[Illustration and Empty-State Art Direction]].

---

## 13. Admin table

**Purpose.** Let an operator find records fast, act on one or many safely, and leave an audit trail. (Applies to SaaS admin, licence admin, and Roblox moderation panels.)

**Wireframe.**
```text
┌──────────────────────────────────────────────────────────────────────┐
│ Licences                                         [Export CSV] [+ New]│
│ [🔍 Search email, key or order]  Status: [All ▾]  Plan: [All ▾]  [⟲] │
│ Active filters: Status = Active ×   Plan = Lifetime ×   Clear all     │
├──┬──────────────────┬───────────┬──────────┬──────────┬──────────┬───┤
│☐ │ Email ▲          │ Plan      │ Devices  │ Status   │ Created  │   │
├──┼──────────────────┼───────────┼──────────┼──────────┼──────────┼───┤
│☑ │ sam@example.com  │ Lifetime  │ 2 / 3    │ ● Active │ 28 Nov 26│ ⋯ │
│☐ │ alex@example.com │ Pro yearly│ 1 / 3    │ ● Active │ 27 Nov 26│ ⋯ │
├──┴──────────────────┴───────────┴──────────┴──────────┴──────────┴───┤
│ 1 selected  [Extend trial] [Revoke…]           1–50 of 1,284  ‹ 1 2 › │
└──────────────────────────────────────────────────────────────────────┘
Row click → detail drawer (right): full record, devices, payments, audit log.
```

**Components.** Search field (debounced, searches key fields), filter selects/comboboxes, active filter chips (removable), data table (sortable headers, selection checkboxes with tri-state header, row actions menu), bulk action bar (appears on selection), pagination with range text, detail drawer (sheet), alert dialogs for destructive actions (type-to-confirm for mass deletes: "Type REVOKE 12 to confirm"), toasts with Undo for reversible actions, audit log table.

**Rules.**
- Filters, sort and page in the URL (shareable, survives refresh).
- Destructive actions say exactly what and how many: "Revoke 12 licences? Customers will lose Pro on their devices within 24 hours."
- Every admin action writes an audit entry (who, what, when, before/after); show it on the record.
- Role-based access: hide or disable (with reason) actions the admin can't perform; enforce on the server.
- Sensitive data masked by default (email partially, keys truncated) with a reveal that is itself audited.
- Exports run as background jobs for big sets ("We'll email you when the export is ready").

**States.** Loading (skeleton rows), empty ("No licences yet"), no results ("No licences match these filters. Clear filters"), error, partial bulk failure ("10 licences revoked. 2 failed — [View failures]"), stale (record changed by someone else: "This record changed since you opened it. Reload").

**Accessibility.** Table caption ("Licences, 1,284 results, sorted by email ascending"), sort buttons with `aria-sort`, selection count announced, bulk bar reachable right after the table or via a skip link, drawer is a modal dialog with focus return.

**Links.** [[UI Component Behaviour Specs - Navigation, Overlays and Data]] (data grid, pagination, drawer), [[Admin, Moderation and Reporting Tools]] (Roblox), [[Licence Server and Activation Backend]], [[Web and SaaS UI References]].

---

## 14. Tray flyout

**Purpose.** Give quick status and the top 2–4 controls of a background utility, opened from the notification area, gone the moment you click away.

**Wireframe (≈ 360 × 480 px, anchored above the tray, bottom-right on a bottom taskbar).**
```text
┌────────────────────────────────────┐
│ ✦ Audio Switcher        ⚙   ↗     │  ← settings, open full app
│ ● Active · Headphones (USB)        │
├────────────────────────────────────┤
│ Auto-switch on connect      [●──]  │
│ Volume      ─────────●──── 80%     │
│ Output      [Headphones (USB) ▾]   │
│ Input       [Desk microphone  ▾]   │
├────────────────────────────────────┤
│ ⓘ Update 2.5.0 ready · Restart     │  ← InfoBar, only when relevant
├────────────────────────────────────┤
│ Pause for 1 hour        Open app → │
└────────────────────────────────────┘
Right-click tray icon → classic context menu: Open, Pause, Settings, Quit.
```

**Behaviour.**
- Left-click icon toggles the flyout; right-click opens the context menu (with **Quit** — the flyout doesn't need it).
- Position next to the tray on the taskbar's edge and monitor (taskbar can be on any edge in Windows 10; Windows 11 is bottom by default; handle multi-monitor and DPI per monitor).
- Light dismiss: close on deactivation (click outside, Escape, Win key). Re-clicking the icon while open closes it (debounce, because deactivation fires first).
- Open fast (< 100ms perceived): keep the window created and hide/show it; animate a short slide-up (respect reduced motion).
- Style: Windows 11 flyout look — Mica/Acrylic backdrop, 8px corner radius, 1px border, no title bar, not in the taskbar or Alt+Tab (`ShowInTaskbar=false`, tool window style).
- Settings changed here apply immediately (switches, not checkboxes).

**Components.** Header (icon, name, status text, icon buttons with tooltips and names), switch, slider with value text, selects, InfoBar (only when there's news), footer link buttons. WinUI: a borderless `Window` with `DesktopAcrylicBackdrop`/`MicaBackdrop` via `AppWindow` presenter settings; WPF: `Window WindowStyle="None" AllowsTransparency` (acrylic needs DWM interop) — see recipes.

**States.** Running/active, paused ("Paused until 11:42 · Resume"), error (device unplugged or not supported: InfoBar with "Learn more"), update ready, not licensed (small "Upgrade" link, not a banner wall), first open (one-line hint "Pin the icon so it's always visible: drag it from the overflow ^").

**Accessibility.** Tray icon has a tooltip/name ("Audio Switcher — Headphones (USB)"); Win+B focuses the notification area, arrows reach the icon, Enter/Space opens the flyout, Shift+F10 or the Menu key opens its context menu; when the flyout opens, focus goes to the first control and Escape returns focus to the tray icon; flyout has a UIA name; all controls named.

**Links.** [[Tray Utilities and Background Helpers Build Guide]], [[Template - WPF Tray Utility]], [[Tray Startup Single Instance and Hotkeys]], [[Desktop and Tray App UI References]], [[App Layout Patterns - Dashboards, Settings and Tray Popups]], [[Modern Windows Look and Fluent Design]].

---

## 15. Game main menu (Roblox)

**Purpose.** Get a player into play within seconds, with the menu reachable again any time. Roblox players join into the world, so the "main menu" is usually a HUD side rail plus an optional first-join splash, not a blocking title screen.

**Wireframe (landscape, PC/console; phone keeps the same rail with larger buttons).**
```text
┌──────────────────────────────────────────────────────────────────┐
│ [Roblox top bar area — keep clear]          💰 12,450   💎 35  [+]│
│                                                                  │
│ ┌────┐                                                           │
│ │Shop│                                                           │
│ ├────┤                     (game world)                          │
│ │Inv │                                                           │
│ ├────┤                                                           │
│ │Quest│ !                                                        │
│ ├────┤                                                           │
│ │ ⚙  │                                                 [ PLAY ▶ ]│ ← first-join splash only
│ └────┘                                                           │
│                                      thumbstick zone (phone) ◯   │
└──────────────────────────────────────────────────────────────────┘
```

**Components.** Left (or right) rail of `ImageButton`s with labels or icons + `TextLabel` captions, currency display (top-right, tap "+" opens shop's currency tab), notification badges ("!" or count) on rail buttons, optional splash with one big Play button and a "Daily reward" prompt after.

**Rules.**
- Respect safe areas: `ScreenGui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets` for HUD (clears the Roblox top bar and notches); read `GuiService.TopbarInset` if you place things next to the top bar.
- No "Quit" button — players leave through the Roblox menu.
- Adapt to input with `UserInputService.PreferredInput` (Touch / KeyboardAndMouse / Gamepad): show button prompts (X, Y icons) on gamepad, bigger targets on touch, keyboard hints (`E`) on PC. Listen to `GetPropertyChangedSignal("PreferredInput")` for live switching.
- Gamepad: rail buttons `Selectable`, a clear `SelectionImageObject`, and a key (e.g. ButtonSelect or DPad) to jump focus to the rail with `GuiService:Select(rail)`.
- Use `Activated` on buttons so touch, mouse and gamepad all work.
- Keep the centre clear; the phone thumbstick (bottom-left) and jump button (bottom-right) zones must stay free.

**Copy.** One-word labels ("Shop", "Pets", "Quests", "Settings"); badge counts real (don't fake "!" to pull clicks).

**States.** First join (splash + tutorial pointer), returning (no splash; daily reward popup once), data loading ("Loading your save…" — block shop/inventory until the profile is loaded so purchases don't hit an unloaded profile), data failed ("Couldn't load your data. You can play, but progress won't save. Rejoin to try again."), event active (themed rail button).

**Accessibility.** Text ≥ 14px at phone scale after `UIScale`, high contrast labels with `UIStroke`, never colour-only rarity/state, reduced camera shake and motion options (see section 18).

**Links.** [[Roblox UI References]], [[Game HUD References]], [[Game UI Types and HUD Design]], [[UI Development]], [[Game Input and Readability]], [[First-Time User Experience]].

---

## 16. Game shop (Roblox)

**Purpose.** Let players browse and buy items with in-game currency or Robux, understand exactly what they get, and never feel tricked.

**Wireframe.**
```text
┌──────────────────────────────────────────────────────────────────┐
│ SHOP                                           💰 12,450  💎 35  ✕│
│ [ Featured ][ Pets ][ Boosts ][ Gamepasses ][ Currency ]          │
├────────────────────────────────────────────┬─────────────────────┤
│ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐        │  ✦ Neon Dragon      │
│ │ 🐉   │ │ 🦊   │ │ 🐙   │ │ 🦄   │        │  Legendary          │
│ │ 500💰│ │ 99 R$│ │ OWNED│ │ 🔒 L10│       │  +25% coins         │
│ └──────┘ └──────┘ └──────┘ └──────┘        │  [ preview model ]  │
│ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐        │                     │
│ │ ...  │ │      │ │      │ │      │        │  [ Buy · 500 💰 ]   │
│ └──────┘ └──────┘ └──────┘ └──────┘        │                     │
├────────────────────────────────────────────┴─────────────────────┤
│ Eggs: odds shown on each egg · Robux purchases open Roblox prompt │
└──────────────────────────────────────────────────────────────────┘
```
Phone: detail panel becomes a bottom sheet over the grid.

**Components.** Modal window (dimmer behind; close button + gamepad B), category tabs (LB/RB on gamepad), item grid (`UIGridLayout` in a `ScrollingFrame`), item card (icon, name, price with currency icon **and** text, state tag: Owned / Equipped / Locked with reason / Sale), detail panel (name, rarity as text + colour, stats, preview `ViewportFrame`), buy button with price, currency balances.

**Purchase flow.**
- In-game currency: client sends a purchase request RemoteEvent → **server** checks price, balance, ownership, level → deducts and grants → client updates. Show "Buying…" then "Bought!" with a short effect; on failure show the reason ("Not enough coins — you need 120 more").
- Robux: `MarketplaceService:PromptProductPurchase` (developer products) or `PromptGamePassPurchase`; grant in `ProcessReceipt` on the server (idempotent, save before returning `PurchaseGranted`). The UI never grants anything itself.
- Paid random items (eggs/crates bought with Robux or with currency bought with Robux) must show odds before purchase, per Roblox policy — see [[Monetisation Policy, Safety and Age Rules]].

**Copy and honesty.** Real prices only; "Sale" with real original price and end time; no fake timers; clear difference between currencies (coins vs Robux icon); "Owned" not "Buy" for owned items.

**States.** Loading prices (skeleton cards; `GetProductInfo` can fail — cache and retry), owned, equipped, locked (level/rebirth requirement shown), can't afford (button shows price in red + "Need 120 more"), purchase pending, purchase failed, sold out/limited (only if true), prompt cancelled (silent, no error).

**Accessibility.** Prices as text, not baked into images; rarity not colour-only (label text); gamepad grid navigation with sensible `NextSelection*`; close with B / Escape; text scaled for phone.

**Links.** [[Game Menus Shops and Inventory References]], [[Game Menus Inventory Shop and Onboarding]], [[Monetisation]], [[Monetisation Policy, Safety and Age Rules]], [[Dark Patterns and Ethical Monetization]], [[Remotes and Networking Patterns]], [[Cookbook - Luau and Roblox Recipes]].

---

## 17. Game inventory (Roblox)

**Purpose.** Show what the player owns, let them equip, compare, sort, sell/delete and manage capacity.

**Wireframe.**
```text
┌──────────────────────────────────────────────────────────────────┐
│ INVENTORY            Pets 34 / 50   [Sort: Power ▾] [🔍 Search]  ✕│
│ [ All ][ Equipped ][ Legendary ][ Locked 🔒 ]                    │
├────────────────────────────────────────────┬─────────────────────┤
│ ┌──┐┌──┐┌──┐┌──┐┌──┐┌──┐                   │ 🐉 Neon Dragon      │
│ │E ││E ││  ││  ││🔒││  │  E = equipped     │ Legendary · Lv 12   │
│ └──┘└──┘└──┘└──┘└──┘└──┘                   │ Power 1,240 (+180 ▲)│
│ ┌──┐┌──┐┌──┐┌──┐┌──┐┌──┐                   │ vs equipped Fox     │
│ │  ││  ││  ││  ││  ││  │                   │ [Equip] [Lock] [⋯]  │
│ └──┘└──┘└──┘└──┘└──┘└──┘                   │                     │
├────────────────────────────────────────────┴─────────────────────┤
│ Equipped 3 / 4      [Equip best]   [Delete selected (0)]          │
└──────────────────────────────────────────────────────────────────┘
```

**Components.** Modal window, filter tabs, sort select, search box (`TextBox`, `ClearTextOnFocus = false`), slot grid (`UIGridLayout`, recycled frames for large inventories), slot (icon, rarity border + rarity text in detail, "E" equipped badge, lock icon, stack count), detail panel with comparison to equipped, action buttons, multi-select mode for bulk delete/sell, capacity counter.

**Rules.**
- All changes (equip, delete, sell, lock) are requests to the server; server validates ownership and rules, then replicates.
- Delete/sell: confirm with count and value ("Delete 5 pets? This can't be undone.") and never allow deleting locked items; offer "Lock" to protect favourites.
- "Equip best" saves taps; show the result.
- Capacity full: say so when hatching/buying ("Inventory full — delete or upgrade storage"), not silently fail.
- Drag-to-equip is optional; tap item → tap Equip must always work (touch and gamepad).

**States.** Empty ("No pets yet. Hatch an egg to get your first pet. [Go to eggs]"), loading, full, filter empty ("No legendary pets yet"), action pending, action failed (revert, message), trade-locked items (greyed with reason).

**Accessibility.** Rarity and equipped state not colour-only; selection visible for gamepad; counts as text; comparison deltas with sign and arrow, not just green/red.

**Links.** [[Game Menus Shops and Inventory References]], [[Game Menus Inventory Shop and Onboarding]], [[Trading System Walkthrough]], [[DataStores, Session Locking and ProfileStore]], [[Client-Server Architecture and Remote Security]].

---

## 18. Game settings (Roblox)

**Purpose.** Let players tune audio, visuals, controls and accessibility, and keep those choices between sessions.

**Wireframe.**
```text
┌──────────────────────────────────────────────────────────┐
│ SETTINGS                                               ✕ │
│ [ Audio ][ Graphics ][ Controls ][ Accessibility ]       │
├──────────────────────────────────────────────────────────┤
│ Music volume        ───────●──────  60%   [−][+]         │
│ Sound effects       ─────────●────  80%   [−][+]         │
│ Mute when unfocused                         [●──]        │
│ ──────────────────────────────────────────────────────── │
│ Accessibility                                            │
│ Reduce camera shake                          [●──]       │
│ Reduce flashing effects                      [●──]       │
│ Larger UI text                               [──○]       │
│ Colourblind-friendly rarity colours          [──○]       │
│                                                          │
│                          [Reset to defaults]             │
└──────────────────────────────────────────────────────────┘
```

**Components.** Modal window, category tabs, sliders with − / + buttons (single-tap alternative to dragging, and easy on gamepad), switches, selects (quality presets), keybind rows (action name + current key + "Change" — see hotkey recorder spec; separate keyboard and gamepad bindings), reset button with confirm.

**Rules.**
- Apply instantly and save (debounced) to the player's profile via the server; load before showing the HUD so audio doesn't blast at default first.
- Don't duplicate Roblox's own settings (graphics quality, camera sensitivity, fullscreen are in the Roblox menu); offer game-specific ones (music, SFX, effects density, UI scale, camera shake).
- Graphics options that are game-side: particle density, post-processing, shadows on decorative parts.
- Accessibility options are first-class, not buried: reduced shake/flash, larger text (`UIScale` or text size multiplier), colourblind palettes (plus icons/patterns), subtitles for voiced lines.

**States.** Loading saved settings, save failed (keep local values, retry silently, show small warning only if it persists), defaults, changed.

**Accessibility.** Every slider has visible value text; gamepad: left/right adjusts the focused slider; text contrast with `UIStroke` over busy backgrounds.

**Links.** [[Save Systems and Settings Menus]], [[Dashboard and Settings Screen References]] (Roblox in-experience settings, PC game settings screens), [[Accessibility as Motivation and Retention]], [[Audio and Sound Design on Roblox]], [[UI Development]].

---

## Worked example

**Task:** build the coin-and-Robux shop for a Roblox simulator from blueprint 16, as a task brief for an AI agent.

1. **Structure:** a modal `ScreenGui` window with a dimmer, close button (also gamepad B and Escape), category tabs (LB/RB on gamepad), a `ScrollingFrame` with `UIGridLayout` of item cards, and a detail panel that becomes a bottom sheet on phones.
2. **Item card:** icon, name, price as **text** with a currency icon (coins and Robux look clearly different), and a state tag: Owned, Equipped, Locked (with the reason, e.g. "Rebirth 2"), or Sale (only with the real original price and end time).
3. **States to build and test:** skeleton cards while prices load (cache `GetProductInfo` results and retry on failure); can't afford ("Need 120 more", price in red); purchase pending ("Buying…"); bought ("Bought!" plus a short effect); failed with the reason; prompt cancelled (silent, no error).
4. **Coins purchase:** the client fires a RemoteEvent with the item id only. The **server** checks price, balance, ownership and level, deducts, grants, saves, then replies. The client never decides.
5. **Robux purchase:** `MarketplaceService:PromptProductPurchase` or `PromptGamePassPurchase`; grant only in the server's `ProcessReceipt`, idempotent, saving before returning `PurchaseGranted`.
6. **Eggs and crates:** odds shown before purchase, computed from the server's table ([[Algorithms for Games - Movement, Space and AI]] section 18, [[Monetisation Policy, Safety and Age Rules]]).
7. **Accessibility and honesty:** rarity as text as well as colour; sensible `NextSelection*` for gamepad; no fake timers; "Owned" instead of "Buy" for owned items.
8. **Style:** apply the game's UI kit (see [[Roblox UI References]]), then review with [[UI Review Checklist]].

## Pitfalls
- **Only the happy path is built.** Fix: list loading, empty, error, offline and permission states before coding; the blueprints above list them per screen.
- **Vague copy.** "Something went wrong", "Invalid input", "Submit". Fix: say what, why, what next; buttons are verbs naming the outcome.
- **Two primary buttons.** Fix: one filled accent button per view; others secondary or links.
- **Settings that silently don't save, or save without telling.** Fix: pick instant-apply or Save/Cancel and show the result.
- **Pricing surprises at checkout.** Fix: tax-inclusive headline prices where buyers expect them (UK, EU), real savings, cancellation terms near the button.
- **Fulfilment tied to the success page.** Fix: webhook-driven fulfilment; success page polls.
- **Tray flyout that lingers or flickers.** Fix: light-dismiss on deactivation and debounce icon clicks.
- **Roblox UI that grants items on the client.** Fix: every purchase/equip/delete is a validated server request.
- **Game menus that ignore phone and gamepad.** Fix: safe-area insets, `PreferredInput`, `Selectable` + `SelectionImageObject`, `Activated`.

## Checklist
- [ ] Wireframe agreed at wide and narrow widths.
- [ ] Components chosen and mapped to WPF/WinUI/shadcn/Roblox names.
- [ ] All states drawn: loading, empty, populated, error, offline/permission (+ screen-specific ones).
- [ ] Copy written: headings, buttons, hints, errors, empty states.
- [ ] One primary action; destructive actions confirmed or undoable.
- [ ] Keyboard path and focus moves defined (especially after navigation, save, delete).
- [ ] Screen reader names, live regions and headings checked.
- [ ] Linked references and blueprints read.

## FAQ

**Do I have to copy the ASCII wireframe exactly?**
No. It fixes structure and order of importance, not pixels. Keep the regions and states; style it with the product's design system.

**Which blueprint for a tray app's main window?**
Blueprint 14 (tray flyout) for the quick popup and blueprint 1 (settings with search and sections) for the full settings window.

**What does the licence activation screen need most?**
Clear states: not activated (with trial days left), activating, activated, offline grace ("Last verified 3 days ago"), expired, revoked/refunded, device limit and server error, each with a next step. Blueprint 4 lists them.

**How do I avoid dark patterns on pricing and shop screens?**
Real prices, real sale end dates, no fake timers, and an easy way to cancel. The pricing and Roblox shop blueprints spell out the honesty rules; [[Dark Patterns and Ethical Monetization]] has the reasoning.

**Where do empty and error states go?**
Every blueprint has a States part, and blueprint 12 covers whole-screen error, offline and maintenance pages. Design them in the same pass as the happy path.

**Can the Roblox blueprints work on phone and gamepad?**
Yes, if you follow their notes: bottom sheets on phones, `NextSelection*` and shoulder-button tabs for gamepad, and text sized for small screens.

**What goes on the About and updates screen of a paid desktop app?**
The installed version with a "Copy version info" button, an update status card, open-source licence credits, and a changelog (newest first, absolute dates, Keep a Changelog groups, user-facing wording). Blueprint 11 has the layout.

## Unverified / changes fast
- NIST SP 800-63B revision 4 password lengths (15 for single-factor, 8 with MFA) are from memory — **verify** before quoting.
- UK DMCC Act 2024: drip-pricing rules apply from 2025; the subscription-contract rules' start date wasn't checked this session — **verify** current status in [[Dark Patterns and the Law - Regulation Tracker]].
- Passkey guidance is from web.dev "passkey form autofill" (checked 2026-11-28); browser support for `getClientCapabilities()` and conditional create varies.
- Roblox APIs named here (`ScreenGui.ScreenInsets`, `GuiService.TopbarInset`, `UIDragDetector`, `UIPageLayout`) were current as far as known on 2026-11-28; `UserInputService.PreferredInput` was confirmed 2026-11-28. Roblox odds-disclosure policy changes — check the current Creator Docs.
- Windows App SDK backdrop and windowing APIs for flyouts change between releases.
- Example prices, version numbers and product names in wireframes are placeholders.

## Sources
- WAI-ARIA APG patterns index (incl. Window Splitter, Feed, Meter) — https://www.w3.org/WAI/ARIA/apg/patterns/ (checked 2026-11).
- APG Dialog (Modal) — https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ (focus rules used for confirm dialogs, drawers). Checked 2026-11.
- GOV.UK Design System Error summary — https://design-system.service.gov.uk/components/error-summary/ and Error message — https://design-system.service.gov.uk/components/error-message/ (form error copy and placement). Checked 2026-11.
- web.dev, Sign in with a passkey through form autofill — https://web.dev/articles/passkey-form-autofill (`autocomplete="username webauthn"`, conditional mediation, keep password form, offer passkey creation after password sign-in). Checked 2026-11.
- Microsoft Learn, Windows controls and patterns — https://learn.microsoft.com/en-us/windows/apps/design/controls/ (List/details pattern, InfoBar, NavigationView, TeachingTip, BreadcrumbBar). Checked 2026-11.
- Fluent 2 Toast usage — https://fluent2.microsoft.design/components/web/react/core/toast/usage (toast vs message bar for critical info). Checked 2026-11.
- Roblox input guide (`PreferredInput`) — https://create.roblox.com/docs/input and `GuiService` reference — https://create.roblox.com/docs/reference/engine/classes/GuiService. Checked 2026-11.
- WCAG 2.2 Understanding 2.5.7 Dragging Movements — https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html (editor canvas, inventory alternatives). Checked 2026-11.
- shadcn/ui components — https://ui.shadcn.com/docs/components (Input OTP, Sheet, Data Table, Empty, Pagination). Checked 2026-11.

## Related
- [[UI Component Behaviour Specs - Inputs and Selection]]
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]]
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]]
- [[Dashboard and Settings Screen References]]
- [[Reusable Feature Blueprints]]
- [[Component State Matrix]]
- [[Forms and Validation UX]]
- [[Accessibility Checklist]] and [[Web Accessibility WCAG 2.2 AA]]
- [[Cookbook - WPF and WinUI UI Recipes]] and [[Cookbook - React and Frontend Recipes]]
- [[UI Patterns That Keep Users]]
- [[Laws of UX]]
