---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, accessibility, a11y, wcag, aria]
source: claude-chat
cssclasses: [sec-webdev]
type: checklist
summary: "Web-specific accessibility to WCAG 2.2 AA: the checklist per page element, the 2.2 additions (target size 24×24, focus not obscured, accessible authentication), ARIA rules, keyboard patterns, automated testing with axe + Playwright, and UK, EU and US legal context."
use-when: ["building or reviewing any web page or component", "making custom menus, dialogs, tabs or carousels accessible", "adding automated accessibility tests to CI", "checking if the European Accessibility Act, the ADA or UK law applies"]
stack: [html, aria, react, axe-core, playwright]
level: intermediate
verified: 2026-11-28
---

# Web Accessibility — WCAG 2.2 AA

> [!summary] TL;DR
> - Target **WCAG 2.2 Level AA**. It includes 2.1 AA, which is what EN 301 549 / the EU **European Accessibility Act** (applies since 2025-06-28) references today.
> - **Native HTML first**: `<button>`, `<a href>`, `<label>`, `<dialog>`, `<details>`. ARIA is for gaps, and wrong ARIA is worse than none.
> - The big five that catch most issues: **contrast** (4.5:1 text, 3:1 large text/UI), **keyboard** (everything reachable, visible focus), **labels** (every input, every icon button), **alt text**, **headings/landmarks**.
> - 2.2 additions to remember: **targets ≥ 24×24 CSS px**, **focus not hidden** behind sticky bars, **no puzzle-only login** (allow paste and password managers), **dragging has a click alternative**.
> - Automated tools (axe) find about a third to half of issues; always do a keyboard pass and a quick screen-reader pass.

## Use this note when
- You build any page, component or form for the web.
- You make a custom widget (menu, combobox, tabs, slider, carousel).
- You want accessibility checks in CI.

Read instead: [[Accessibility Checklist]] for the cross-platform overview (vision, motor, hearing, cognitive), [[Accessibility Testing for Windows Apps]] for desktop, [[Accessibility and UX of Security Apps]] for security-app specifics (unlock screens, codes, timeouts).

## Legal context (UK, EU, US, checked 2026-11)
- **UK**: the **Equality Act 2010** requires reasonable adjustments for disabled people; it applies to private businesses offering services, including websites. Public sector bodies have specific regulations (WCAG 2.2 AA expected).
- **EU**: the **European Accessibility Act** (Directive 2019/882) has applied since **2025-06-28** to many consumer products and services, including **e-commerce** and consumer-facing digital services. A seller outside the EU (UK, US or elsewhere) selling to EU consumers can be in scope. **Micro-enterprises** (< 10 staff and ≤ €2M turnover) providing services are exempt from the service requirements — **check the directive text or a lawyer**; the exemption is narrower than blogs suggest.
- **US**: the **ADA** (Title III) is regularly applied to commercial websites through lawsuits and demand letters, with WCAG 2.1/2.2 AA used as the benchmark; state and local governments have a DOJ rule (Title II, 2024) requiring WCAG 2.1 AA by set deadlines.
- Practical answer: build to WCAG 2.2 AA and publish an accessibility statement with a contact route.

## WCAG 2.2 new success criteria
| SC | Level | Rule | Practical fix |
|---|---|---|---|
| 2.4.11 Focus Not Obscured (Minimum) | AA | Focused element not fully hidden by sticky header/cookie bar | `scroll-padding-top: 5rem` on `html`; banner not covering content |
| 2.4.13 Focus Appearance | AAA | Thick, high-contrast focus ring | Do it anyway: 2–3 px outline, 3:1 contrast |
| 2.5.7 Dragging Movements | AA | Drag actions have a single-pointer alternative | Reorder buttons next to drag handles; click-to-place on sliders |
| 2.5.8 Target Size (Minimum) | AA | Targets ≥ 24×24 CSS px (or enough spacing) | Min `24px`; aim for 44×44 on touch |
| 3.2.6 Consistent Help | A | Help link/contact in the same place on each page | Footer "Help" / "Contact" always there |
| 3.3.7 Redundant Entry | A | Don't make users re-type info in the same process | Pre-fill, "same as billing" checkbox |
| 3.3.8 Accessible Authentication (Minimum) | AA | No cognitive test (memorise, transcribe, puzzle) to log in, unless there's an alternative | Allow paste, support password managers and passkeys, no "type the 3rd letter of your password" |
| 4.1.1 Parsing | — | **Removed** in 2.2 | — |

## Page-level checklist

### Structure
- [ ] `<html lang="en-GB">`; page `<title>` unique and descriptive
- [ ] Landmarks: one `<header>`, `<nav aria-label="Main">`, `<main id="main">`, `<footer>`
- [ ] **Skip link** as the first focusable element: `<a class="skip" href="#main">Skip to content</a>`
- [ ] One `<h1>`; headings in order (no jumping h2 → h4 for styling)
- [ ] Lists are `<ul>/<ol>`; tables have `<th scope>` and `<caption>`

### Visual
- [ ] Text contrast ≥ **4.5:1** (≥ 3:1 for 24 px+ or 18.66 px+ bold)
- [ ] UI parts and focus indicators ≥ **3:1** against neighbours
- [ ] Colour is not the only signal (errors have icon + text; links in text are underlined)
- [ ] Works at **200% zoom** and at **320 px width** without horizontal scroll (reflow)
- [ ] Text spacing can be increased without breaking (line-height 1.5, letter spacing 0.12em)
- [ ] `prefers-reduced-motion` respected; no flashing > 3 times/second
- [ ] Dark mode keeps contrast (check both themes)

### Keyboard
- [ ] Every action works with Tab, Shift+Tab, Enter, Space, Esc, arrows where expected
- [ ] Focus order follows visual order; no `tabindex` > 0
- [ ] Visible `:focus-visible` style on everything
- [ ] No keyboard traps (except a modal, which must close on Esc and return focus to its trigger)
- [ ] Custom shortcuts can be turned off or remapped if single-key (2.1.4)

### Content
- [ ] Informative images have useful `alt`; decorative images `alt=""`
- [ ] Icon-only buttons have an accessible name (`aria-label` or visually hidden text)
- [ ] Link text makes sense out of context ("Download for Windows", not "Click here")
- [ ] Video has captions; autoplay video is muted and can be paused (2.2.2)
- [ ] Error messages are text, specific, and linked to the field

### Forms
- [ ] Every input has a `<label for>`; groups use `<fieldset>` + `<legend>`
- [ ] Required fields marked in text (not just a red asterisk); `required` attribute
- [ ] `autocomplete` tokens (`email`, `name`, `current-password`, `one-time-code`)
- [ ] Errors: `aria-invalid="true"` + `aria-describedby` → message; summary with `role="alert"` on submit
- [ ] Time limits can be extended
See [[Forms and Validation with React Hook Form and Zod]] for code.

## ARIA rules
1. **Don't use ARIA if a native element exists.** `<button>` not `<div role="button">`.
2. **Don't change native semantics** (`<h2 role="tab">` is wrong; wrap instead).
3. **All interactive ARIA controls must be keyboard-operable.**
4. **Don't hide focusable elements** with `aria-hidden="true"` or `role="presentation"`.
5. **All interactive elements need an accessible name.**

Useful attributes: `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-expanded`, `aria-controls`, `aria-current="page"`, `aria-pressed`, `aria-live="polite"`, `aria-busy`, `aria-invalid`.

## Patterns with code

Not run — check before use.

### Skip link + visible-on-focus
```html
<a class="skip-link" href="#main">Skip to content</a>
<main id="main" tabindex="-1">…</main>
```
```css
.skip-link { position: absolute; left: 1rem; top: -3rem; padding: .5rem 1rem; background: #0F172A; color: #FFFFFF; z-index: 100; }
.skip-link:focus { top: 1rem; }
html { scroll-padding-top: 5rem; }      /* sticky header won't hide focused targets (2.4.11) */
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
```

### Mobile nav disclosure
```tsx
"use client";
import { useId, useState } from "react";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <nav aria-label="Main">
      <button aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)} className="min-h-11 min-w-11">
        <span className="sr-only">Menu</span>
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" /></svg>
      </button>
      <ul id={id} hidden={!open}>
        <li><a href="/features">Features</a></li>
        <li><a href="/pricing" aria-current="page">Pricing</a></li>
        <li><a href="/download">Download</a></li>
      </ul>
    </nav>
  );
}
```

### Live announcements (toasts, async results)
```html
<div aria-live="polite" aria-atomic="true" class="sr-only" id="announcer"></div>
<script>
  function announce(msg) { const el = document.getElementById("announcer"); el.textContent = ""; setTimeout(() => (el.textContent = msg), 50); }
</script>
```

### Modals
Use `<dialog>` with `showModal()` (native focus trap and Esc) or a library (Base UI, Radix, React Aria). Give it `aria-labelledby` pointing at its heading, and return focus to the opener on close.

### Carousels
Avoid auto-advancing carousels on landing pages. If you must: pause button, pauses on hover/focus, arrow buttons with names, slide count ("Slide 2 of 5"), and `prefers-reduced-motion` stops auto-play.

## Testing

| Layer | Tool | When |
|---|---|---|
| Linting | `eslint-plugin-jsx-a11y`, Biome a11y rules | Every save |
| Browser extension | axe DevTools, WAVE, Accessibility Insights for Web | While building |
| Lighthouse accessibility | DevTools / CI | Quick score (not proof) |
| Automated E2E | `@axe-core/playwright` | Every PR |
| Keyboard pass | Your hands | Every new component |
| Screen reader | **NVDA** + Firefox/Chrome (Windows, free), Narrator, **VoiceOver** (macOS/iOS), TalkBack (Android) | Before launch, key flows |
| Zoom/reflow | Browser at 200% and 320 px wide | Before launch |
| Contrast | DevTools colour picker, WebAIM checker, APCA tools | During design |

### axe in Playwright
```ts
// tests/a11y.spec.ts
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const pages = ["/", "/pricing", "/download", "/blog"];

for (const path of pages) {
  test(`no WCAG A/AA violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .exclude("#third-party-widget")
      .analyze();
    expect(results.violations, JSON.stringify(results.violations.map((v) => [v.id, v.nodes.length]), null, 2)).toEqual([]);
  });
}

test("keyboard: skip link works", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});
```

## Decision guide
| Need | Use |
|---|---|
| Dropdown menu of links | Disclosure button + list (above), or `popover` |
| Menu of actions (app toolbar) | Base UI/Radix/React Aria Menu (roving focus, arrows) |
| Modal | `<dialog>` or library Dialog |
| Tabs | Library Tabs (arrow keys between tabs) |
| Accordion/FAQ | `<details>/<summary>` |
| Toggle | `<button aria-pressed>` or `<input type="checkbox" role="switch">` |
| Tooltip | Only for supplementary info; must show on focus and be dismissible with Esc (1.4.13) |

## Quick reference
| Requirement | Number |
|---|---|
| Normal text contrast | 4.5:1 |
| Large text contrast | 3:1 (24 px, or 18.66 px bold) |
| Non-text (UI, focus) contrast | 3:1 |
| Min target size (AA) | 24×24 CSS px |
| Recommended touch target | 44×44 |
| Flashing | ≤ 3 per second |
| Reflow width | 320 CSS px |
| Zoom | 200% without loss |

## Patterns that come up on app-selling sites

### Download links that say what they are
```html
<a href="/download/clipkeep-setup-x64.exe" download>
  Download ClipKeep for Windows <span class="meta">(64-bit installer, EXE, 48 MB)</span>
</a>
```
File type and size in the link text help everyone, and are required context for screen-reader users who otherwise hear only "Download, link". Do not open downloads in a new tab.

### Pricing: a real table for comparisons, cards for plans
- Plan cards: each card is an `<article>` with an `<h3>` plan name, price as text ("$29, one-off payment" — never only a strike-through for the old price, which screen readers often skip), and a button whose name includes the plan: `aria-label` is not needed if the visible text is "Buy Pro".
- Feature comparison: a `<table>` with `<caption>`, `<th scope="col">` for plans and `<th scope="row">` for features. Use text or `<span class="sr-only">Included</span>` next to ✓ icons, because "check mark" or nothing is what assistive tech says otherwise.
- Billing toggle (monthly/yearly): a `role="radiogroup"` or two `aria-pressed` buttons (see [[TypeScript and React Patterns for Websites]]), and announce the new price with `aria-live="polite"` on the price element.

### Before/after comparison slider
A native `<input type="range">` with a `<label>` is already keyboard- and screen-reader-accessible (arrows, Home/End). Give it `aria-valuetext="70% after"` if the raw number is unclear, and describe both images in `alt` text. Do not build it from a draggable `div` — that fails 2.5.7 Dragging Movements without extra buttons.

### Video
- Captions: a WebVTT track: `<track kind="captions" src="/media/demo.en.vtt" srclang="en" label="English" default>`.
- A silent product demo with no speech needs no captions, but needs a text description of what it shows (in the page or via `aria-describedby`) if it carries information not in the text.
- Autoplaying video longer than 5 seconds needs a visible pause control (2.2.2), and should not autoplay under `prefers-reduced-motion: reduce`.

### Password and security fields
- Show/hide password: a `<button type="button" aria-pressed="false" aria-controls="pw">Show password</button>` that toggles `type` between `password` and `text`. Keep the label text in sync ("Hide password").
- Strength meters: give the meter text ("Strength: strong") in an `aria-live="polite"` region, updated on pause rather than every keystroke.
- One-time codes: one `<input autocomplete="one-time-code" inputmode="numeric">`, not six separate boxes — split boxes break paste, autofill and screen readers.
- Never block paste (3.3.8). See [[Accessibility and UX of Security Apps]].

### Contrast check in code
Not run — check before use.
```ts
// scripts/contrast.ts — WCAG 2.x contrast ratio for two hex colours
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (hex: string) => {
  const [r, g, b] = (hex.replace("#", "").match(/../g) ?? []).map((h) => lin(parseInt(h, 16) / 255));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};
// contrast("#94A3B8", "#0F172A") ≈ 6.9 → passes 4.5:1 for body text on a dark slate background
```
Run it over your token pairs in CI (text on background, muted text on muted surface, primary button text on primary) for **both** themes. For OKLCH tokens, convert to sRGB hex first (the `culori` package does this).

### Screen-reader quick keys for a five-minute check
| Reader | Start/stop | Next heading | Landmarks | Links list | Forms mode |
|---|---|---|---|---|---|
| NVDA (Windows) | Ctrl+Alt+N / Insert+Q | H | D | Insert+F7 | Enter on a field (auto) |
| Narrator (Windows) | Win+Ctrl+Enter | H (scan mode, Caps+Space) | D | Caps+F7 | Automatic |
| VoiceOver (macOS) | Cmd+F5 | VO+Cmd+H | VO+U → Landmarks | VO+U → Links | VO+Shift+Down to interact |

Listen for: page title read first, one `<h1>`, sensible heading outline, every button named, form errors announced.

## Accessibility statement template
```markdown
# Accessibility statement for example.com
We want everyone to be able to use this website. We aim to meet WCAG 2.2 level AA.

## How accessible this website is
Last tested: 2026-11-28, with axe-core, keyboard-only use, NVDA 2025 with Firefox, and VoiceOver on iOS.
Known issues:
- The embedded demo video has no audio description (the page text describes every step).

## Feedback and contact
If you find a problem or need information in a different format, email accessibility@example.com.
We reply within 5 working days.

## Enforcement
If you are in the EU, you can contact your national market surveillance authority. Adjust this section for each market you sell in.
```
Link it from the footer on every page (that also satisfies 3.2.6 Consistent Help if it includes the contact route).

## Worked example
**Goal:** a pre-launch accessibility pass on the Astro site of ClipKeep, an example Windows clipboard-history app (`/`, `/pricing`, `/download`, `/docs/*`, `/support`), in about two hours.

Not run — check before use.

**Step 1 — automated sweep in CI.** Add the Playwright + axe spec above with the real page list, run it against the preview deploy, and fix every violation. Typical first-run finds: low-contrast muted text in dark mode, icon-only "copy" buttons in docs code blocks without names, and a missing `<label>` on the newsletter field.

**Step 2 — token contrast.** Run `contrast.ts` over the design tokens. Example fix: muted text `#64748B` on `#0F172A` is about 3.8:1 (fails body text) → lighten to `#94A3B8` (~6.9:1).

**Step 3 — keyboard pass.** Tab from the address bar through `/`: skip link first, then nav, then hero CTA. Open and close the download menu with Enter and Esc; focus returns to the button. On `/pricing`, toggle billing with Space and check the price change is announced.

**Step 4 — the docs.** Starlight's defaults are good (skip link, landmarks, search dialog). Check that custom MDX components (tabs for "Windows / macOS" install steps) use the built-in `<Tabs>` rather than hand-made divs, and that screenshots have `alt` text describing the UI state ("ClipKeep settings, Privacy tab, 'Skip password fields' switched on").

**Step 5 — support form.** Submit empty: focus moves to the first error, each error is read with its field, the honeypot is invisible to screen readers (`aria-hidden` wrapper, `tabindex="-1"`), and Turnstile's widget is reachable by keyboard (it is, in its default mode).

**Step 6 — zoom and reflow.** 200% zoom and a 320 px wide window: no horizontal scroll, the comparison table scrolls inside its own container (`overflow-x: auto` with `tabindex="0"` and a label so keyboard users can scroll it).

**Step 7 — screen reader smoke test.** NVDA + Firefox on `/` and `/pricing` with the quick keys table above. VoiceOver on an iPhone for the mobile menu.

**Step 8 — publish** the accessibility statement and add the axe spec to the required CI checks.

## Pitfalls
- **Six separate boxes for a one-time code** — breaks paste, autofill and screen readers. Use one input with `autocomplete="one-time-code"`.
- **✓ / ✗ icons alone in a pricing table** — read as nothing or "check mark". Add visually hidden text.
- **Scrollable table regions with no focus** — keyboard users cannot scroll them. Add `tabindex="0"`, `role="region"` and an `aria-label`.
- **`div` with `onClick`** — not focusable, no Enter/Space, no role. Use `<button>`.
- **`outline: none`** with no replacement focus style.
- **Placeholder as label** — disappears on typing and often fails contrast.
- **`aria-label` on non-interactive `div`s** — ignored by many screen readers.
- **Overlay "accessibility widgets"** promising instant compliance — they don't fix the code and have drawn lawsuits and complaints; fix the site instead.
- **Disabling paste on password/code fields** — fails 3.3.8 and annoys everyone.
- **Neon-on-dark gaming aesthetics** with mid-grey body text — check contrast in OKLCH/hex, not by eye.

## FAQ
**Does a one-person business legally need WCAG compliance?** In the UK, the Equality Act's duty to make reasonable adjustments applies to businesses of any size; in the US, small businesses also receive ADA website demand letters. WCAG 2.2 AA is the accepted way to show you have done the work. There is no automatic fine, but complaints and claims are possible.

**Does the European Accessibility Act apply to me?** Possibly, if you sell to EU consumers online; micro-enterprises providing services are exempt from the service requirements, but the definitions are narrow. Build to AA anyway and get advice if EU sales are large.

**Are overlay widgets (accessiBe and similar) a shortcut?** No. They do not fix the underlying code, users often turn them off, and they have been the subject of complaints and regulatory action. Fix the site.

**Is a Lighthouse accessibility score of 100 enough?** No. It runs a subset of axe rules; keyboard, screen-reader and zoom checks still find real problems.

**Should I use APCA instead of WCAG contrast?** WCAG 2.x ratios are what the law and audits use today. APCA is useful as a second opinion for dark themes, but meet 4.5:1 / 3:1 first.

**Do I need captions on a silent demo video?** No captions without speech, but the information it shows should be available as text on the page.

**How should a gaming-style dark neon site handle contrast?** Keep the neon for accents, borders and large headings; body text near-white on dark (`#E5E7EB` on `#0B0F19`) and check focus rings against both background and the neon colour.

**What about WCAG 3.0?** Still a draft; keep targeting 2.2 AA.

## What great looks like
Accessibility is "done" for a release when there is evidence, not intent:
- [ ] **axe (Playwright) passes** on every route **and** on key states: menu open, dialog open, form with errors, empty state, dark mode.
- [ ] **ARIA snapshots** (Playwright `toMatchAriaSnapshot`) lock the accessible structure of the header, main nav and one key form, so a refactor that drops a label fails CI.
- [ ] **A recorded keyboard pass** of the main flows (sign up, buy, core task) with no traps, visible focus everywhere, logical order.
- [ ] **Screen-reader smoke test** on at least NVDA + a browser and VoiceOver on iOS for the main flow.
- [ ] **Zoom 200%, 400% reflow at 320 px, text-spacing bookmarklet, Windows contrast themes (forced colours)**: nothing lost or overlapping.
- [ ] **Motion**: everything non-essential stops under `prefers-reduced-motion: reduce`; nothing flashes.
- [ ] **Client-side navigation announces the new page** and moves focus sensibly.
- [ ] **Accessibility statement** published with a working contact route and a last-tested date.

## App patterns (dashboards and SaaS)
Not run — check before use.

### Sortable data table
```tsx
type SortDir = "ascending" | "descending" | "none";
function SortHeader({ label, dir, onSort }: { label: string; dir: SortDir; onSort: () => void }) {
  return (
    <th scope="col" aria-sort={dir}>
      <button type="button" onClick={onSort} className="inline-flex items-center gap-1">
        {label}
        <span aria-hidden="true">{dir === "ascending" ? "▲" : dir === "descending" ? "▼" : "↕"}</span>
      </button>
    </th>
  );
}
// Announce the result: <p aria-live="polite" className="sr-only">Sorted by {label}, {dir}</p>
```
Only one column has `aria-sort` other than `none` at a time. Keep the `<table>` semantics even when styling it as cards on phones (use CSS, not `div`s), or provide a list view with the same data.

### Route changes in client-rendered apps
Next.js (App Router) and SvelteKit include a route announcer that reads the new page title. Custom SPAs (Vite + React Router in data mode, hand-rolled routers) need their own:
```tsx
// After each navigation: move focus to the page heading and announce the title
import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

export function PageHeading({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const { pathname } = useLocation();
  useEffect(() => { ref.current?.focus(); }, [pathname]);
  return <h1 ref={ref} tabIndex={-1} className="outline-none focus-visible:outline-2">{children}</h1>;
}
```
Also set `document.title` per route — screen-reader users hear it first.

### Toasts that everyone notices
- Status toasts ("Saved") go in a polite live region; errors that block the user use `role="alert"` **and** stay until dismissed.
- Never put the only copy of important information in a toast that disappears in 4 seconds (WCAG 2.2.1 Timing Adjustable). Pause timers on hover and focus. shadcn's Sonner and Base UI/Radix Toast handle the live region; check the duration and that actions inside the toast are keyboard reachable (a hotkey such as F8 to jump to toasts helps).

### Combobox, date picker, menus
Do not hand-roll these. Use Base UI, Radix, React Aria or Ariakit. React Aria has the most complete date picker and combobox keyboard behaviour; test each with a screen reader anyway, because the label, description and error wiring are still your job.

### Charts
Give every chart a text alternative: a one-sentence summary ("Signups rose from 120 to 410 between March and June, peaking in May") plus a "Show data table" toggle with the underlying numbers. Do not rely on colour alone to separate series — add markers, patterns or direct labels ([[Data Visualisation and Chart Design]]).

## Forced colours, high contrast and user preferences
Windows contrast themes (forced colours) replace your colours with the user's. Most native controls survive; custom ones break when they rely on backgrounds or box-shadows.
```css
/* Focus rings built from box-shadow vanish in forced colours: add a real outline */
@media (forced-colors: active) {
  :focus-visible { outline: 2px solid CanvasText; outline-offset: 2px; }
  .toggle[aria-checked="true"] .knob { background: Highlight; forced-color-adjust: none; }
  .icon { forced-color-adjust: auto; }          /* SVG icons using currentColor follow the theme */
}
@media (prefers-contrast: more) {
  :root { --muted-foreground: var(--foreground); --border: color-mix(in oklch, var(--foreground), transparent 40%); }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important;
                           transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}
```
Test forced colours in Chrome DevTools → Rendering → "Emulate CSS media feature forced-colors", and on Windows with a contrast theme on.

## Cognitive accessibility (often skipped, always valuable)
- Plain language: short sentences, common words, one idea per paragraph; explain jargon on first use.
- Predictable UI: the same component behaves the same everywhere; navigation does not move between pages (3.2.3).
- Time: warn before a session timeout and allow extending it (2.2.1); never time out a checkout without warning.
- Errors: prevent them (confirm destructive actions, undo where possible) as well as reporting them (3.3.4 for legal/financial submissions).
- Reading level matters for help pages and error messages more than for marketing copy.

## ARIA snapshot tests
Not run — check before use.
```ts
// tests/aria.spec.ts — Playwright 1.49+ ARIA snapshots
import { test, expect } from "@playwright/test";

test("header structure stays accessible", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("banner")).toMatchAriaSnapshot(`
    - link "Skip to content"
    - link /home/i
    - navigation "Main":
      - list:
        - listitem: - link "Features"
        - listitem: - link "Pricing"
        - listitem: - link "Docs"
    - button "Toggle theme"
  `);
});

test("menu open state has no violations", async ({ page }) => {
  await page.goto("/");
  await page.setViewportSize({ width: 375, height: 800 });
  await page.getByRole("button", { name: "Menu" }).click();
  // run axe here as in the main axe spec, scoped to the open menu
});
```
Snapshots are partial matches: list what must be there, not every node. Update them deliberately (`--update-snapshots`) and review the diff like code.

## Second worked example: a browser game's menus and settings
**Goal:** an example indie browser game (Phaser/Three.js canvas, HTML/CSS menus) that is playable by more people: keyboard-only play, remappable keys, captions for story audio, colour-blind support and reduced motion. Game-side guidance lives in [[Game Input and Readability]] and [[Game Menus Inventory Shop and Onboarding]]; this covers the web layer.

Not run — check before use.

**Step 1 — menus are HTML, not canvas.** Title screen, pause menu, settings and inventory are real `<button>`s and `<dialog>`s layered over the canvas. Screen readers and keyboards work out of the box, and text scales with browser zoom. The canvas gets `role="img"` with an `aria-label` that updates on scene changes ("Level 2: Crystal Caves"), or `aria-hidden="true"` when the HTML HUD carries the information.

**Step 2 — remappable controls.** Store bindings as `{ action: "jump", keys: ["Space", "KeyW"] }` in `localStorage`, read `KeyboardEvent.code` (layout-independent) for gameplay, and show labels with `navigator.keyboard?.getLayoutMap()` where supported so French and German players see the right letters. Support gamepads through the Gamepad API with the same action names.

**Step 3 — no single-key traps.** Single-character shortcuts used outside gameplay (e.g. `M` for map in menus) can be turned off or remapped (WCAG 2.1.4). `Esc` always opens pause and returns focus to the last menu item when closing.

**Step 4 — captions and audio.** Story lines play with a caption box (`aria-live="polite"`, speaker name, high-contrast background, size setting). Important sound cues (an enemy behind you) also have a visual indicator.

**Step 5 — colour and motion settings.** A colour-blind mode swaps the palette for team/danger colours and adds shapes or patterns; a "Reduce motion" toggle defaults to the OS `prefers-reduced-motion` value and turns off screen shake, flashes and parallax. Never flash more than three times a second.

**Step 6 — difficulty and time.** Offer slower game speed or an assist mode instead of hard timers; let players pause anywhere, including in cutscenes.

**Step 7 — test.** Play the first level keyboard-only, with a gamepad, at 200% zoom (menus reflow), with NVDA on the menus, and with Windows contrast themes. Add an axe check on the menu pages (the canvas itself is excluded).

## Common AI mistakes
| Mistake | Fix |
|---|---|
| `aria-label` on everything "to be safe" | Visible text labels first; ARIA only where text is not visible |
| `role="button"` on a `div` with `onClick` | `<button type="button">` |
| `aria-hidden="true"` on a container that holds focusable elements | Remove them from tab order (`inert`) or do not hide them |
| Six OTP boxes, blocked paste | One input, `autocomplete="one-time-code"`, paste allowed |
| `alt="image of…"` or the file name as alt | Describe the purpose; decorative images get `alt=""` |
| Custom focus ring with `box-shadow` only | Add an outline for forced colours |
| Disabling zoom with `maximum-scale=1` | Never restrict zoom |
| Toast as the only error message | Inline error at the field + `role="alert"` summary |
| Relying on an overlay widget | Fix the code |
| `tabindex="1"` to "fix" order | Fix DOM order; never positive tabindex |
| Running axe only on the initial page state | Also test open menus, dialogs, errors and dark mode |

## More FAQ
**How do I make a modal accessible with the least code?** `<dialog>` with `showModal()`, a heading referenced by `aria-labelledby`, a close `<button>`, and returning focus to the trigger on `close`. Add `closedby="any"` (light dismiss) only where that is supported and appropriate.

**What is `inert` for?** Making whole regions non-interactive and hidden from assistive tech (background content behind a custom drawer, offscreen slides). It is Baseline and better than juggling `tabindex` and `aria-hidden`.

**Do icon fonts cause problems?** Yes — screen readers may read private-use characters and forced-colours mode can break them. Use inline SVG with `aria-hidden="true"` plus a text label.

**How should infinite scroll work with keyboards?** Keep a "Load more" button, make the footer reachable, and announce how many items were added.

**Is a dark-only site accessible?** It can be, if contrast passes; some people with astigmatism read light themes more easily, so offer a light theme when practical and respect `prefers-color-scheme`.

## Unverified / changes fast
- NVDA/Narrator/VoiceOver key combos: from memory, **unverified** against current versions.
- Contrast figures quoted in the worked example are approximate; run the script.
- EAA micro-enterprise exemption scope and enforcement in each member state: **unverified**; get advice if selling heavily into the EU.
- WCAG 3.0 is still a Working Draft (**unverified** status as of 2026-11); keep targeting 2.2.
- axe tag `wcag22aa` coverage: some 2.2 criteria can't be tested automatically.
- Playwright `toMatchAriaSnapshot` syntax (introduced in 1.49): **unverified** for the current Playwright version.
- `<dialog closedby>` attribute support across engines: **unverified** 2026-12-01.
- `navigator.keyboard.getLayoutMap()`: Chromium only as of the last check, **unverified**.

## Real-world references
- [[UI Component Behaviour Specs - Inputs and Selection]] and [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — keyboard and focus behaviour per component.
- [[Standards, RFCs and Specs Every App Developer Meets]] — WCAG 2.2, EN 301 549, ARIA.
- [[Reference Repos - Websites and Web Apps]] — shadcn/ui and other repos built on accessible primitives.
- [[Template - Astro Marketing Site]] — starter with skip link, landmarks and the axe Playwright test.
- [[Definition of Done Checklists per App Type]] — where these checks sit in "done".
- W3C WAI ARIA Authoring Practices: https://www.w3.org/WAI/ARIA/apg/ — widget patterns with keyboard tables.
- MDN Accessibility: https://developer.mozilla.org/en-US/docs/Web/Accessibility — guides and ARIA reference.
- GOV.UK accessibility statement guidance: https://www.gov.uk/guidance/make-your-website-or-app-accessible-and-publish-an-accessibility-statement — statement structure.
- [[Game Input and Readability]] — game-side input and readability that pairs with the browser game example.
- [[Data Visualisation and Chart Design]] — accessible charts.

## Sources
- https://www.gov.uk/guidance/make-your-website-or-app-accessible-and-publish-an-accessibility-statement — statement template structure (from memory, **unverified** 2026-11-28)
- https://www.w3.org/TR/WCAG22/ — WCAG 2.2 criteria (checked 2026-11)
- https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/ — what's new in 2.2
- https://www.w3.org/WAI/ARIA/apg/ — ARIA Authoring Practices patterns
- https://www.traverssmith.com/knowledge/knowledge-container/a-new-milestone-for-accessibility-the-european-accessibility-act-applies-tomorrow/ — EAA from 2025-06-28 (checked 2026-11)
- https://www.taylorwessing.com/en/interface/2025/accessibility/the-uks-regulatory-approach-to-accessibility — UK approach (checked 2026-11)
- https://github.com/dequelabs/axe-core-npm/tree/develop/packages/playwright — `@axe-core/playwright`
- https://playwright.dev/docs/aria-snapshots — ARIA snapshot assertions (checked from memory 2026-12-01, **unverified**)
- https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors — forced colours media query and `forced-color-adjust`
- https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable — 2.2.1 for toasts and timeouts
- https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts — 2.1.4 single-key shortcuts

## Related
- [[Web Development MOC]] · [[Accessibility Checklist]] · [[UI Review Checklist]] · [[Laws of UX]]
- [[Forms and Validation with React Hook Form and Zod]] · [[Modern HTML and CSS Features]] · [[UI Automation for Desktop and Web]]
