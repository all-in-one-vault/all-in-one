---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [product, accessibility, a11y, specs, process]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "How to treat accessibility as a requirement rather than a late fix: picking a conformance target per product type (WCAG 2.2 AA, WCAG2ICT for desktop, Game Accessibility Guidelines/XAG for games), an accessibility section for the one-page spec, a library of Given/When/Then acceptance criteria, a definition of done, how much time to budget, severity rules for accessibility bugs, self-audits vs paid audits, and an accessibility statement template."
use-when: ["writing the spec for a new app, tool, website or game", "adding accessibility acceptance criteria to stories or AI task briefs", "deciding how much time accessibility will take in an estimate", "setting a definition of done that includes accessibility", "planning an accessibility audit or writing an accessibility statement", "triaging an accessibility bug report"]
level: intermediate
---

# Accessibility as a Product Requirement

> [!summary] TL;DR
> - Pick a **target** at spec time and write it down: **WCAG 2.2 AA** for web, WCAG 2.2 AA applied to desktop (WCAG2ICT) plus Windows UI Automation for desktop apps, **Game Accessibility Guidelines "basic" + Xbox guidelines** for games, "what Roblox allows" for Roblox.
> - Every spec gets an **Accessibility** section and every UI story gets **accessibility acceptance criteria** (keyboard, name/role, contrast, text size, motion, colour independence). Copy them from the library below.
> - Put accessibility in the **definition of done**: a story isn't done until its screen passes a 5-minute automated scan and a keyboard check.
> - Budget it: roughly **10–15% extra on UI work** when built in from the start (rule of thumb, **unverified**); retrofitting costs several times more.
> - An accessibility bug that **blocks a core task** for someone using a screen reader, keyboard or high contrast is **S1/S2**, not "nice to have".
> - Self-audit every release; get **disabled users** to test before 1.0; publish an honest **accessibility statement**.

## Use this note when
- You're writing a spec or task brief and want accessibility in it from the start.
- You need to estimate, schedule or audit accessibility work.

Read something else if: the numbers and tick-boxes (contrast ratios, target sizes) → [[Accessibility Checklist]]; implementing it in WPF/WinUI/Avalonia/Tauri → [[Accessibility for Desktop Apps]]; testing tools and scripts → [[Accessibility Testing for Windows Apps]]; web specifics → [[Web Accessibility WCAG 2.2 AA]]; security-app specifics → [[Accessibility and UX of Security Apps]]; game readability → [[Game Input and Readability]].

## 1. Why it's a requirement, not polish

- **People:** the WHO estimates about 1.3 billion people (around 1 in 6) live with significant disability. Add temporary (broken wrist) and situational (bright sunlight, one hand on a controller) needs and most users benefit from some accessibility feature.
- **Gamers:** colour-blind modes, subtitles, remappable controls and text size are among the most used settings in games (general observation, **unverified** as a statistic).
- **Law:** the **European Accessibility Act** applies to many consumer digital products and services sold in the EU from **2025-06-28** (micro-enterprises providing services are exempt; check if your product is in scope). In the UK, the **Equality Act 2010** requires service providers to make reasonable adjustments; there's no specific WCAG mandate for private apps. In the US, the **ADA** has been applied to websites and apps in court cases with mixed results, and the DOJ's 2024 rule sets WCAG 2.1 AA for state and local government only (**unverified** for private apps). Everywhere, WCAG is the yardstick people use. Detail: [[Accessibility Checklist]] and [[Legal and Ops for Indie Software]].
- **Stores:** Apple's App Store has **Accessibility Nutrition Labels** and Xbox has accessibility feature tags, so features you support become marketing.
- **Cost:** fixing a missing name on a button during the story takes a minute. Fixing 40 custom controls after launch takes weeks.

## 2. Choose a target per product type

| Product | Target to write in the spec | Notes |
|---|---|---|
| Website, landing page, web app | WCAG 2.2 Level AA | The common legal and procurement benchmark |
| Desktop app (WPF, WinUI, Avalonia, Tauri, Electron) | WCAG 2.2 AA as applied by **WCAG2ICT**, plus "every control exposes correct UI Automation name, role and state" | Narrator and NVDA are the test |
| Security or privacy app (authenticator, file encryptor) | As desktop, plus "every security action is keyboard- and screen-reader-operable and announced" | See [[Accessibility and UX of Security Apps]] |
| PC / console game (Godot, Unity) | Game Accessibility Guidelines **Basic** tier, plus chosen Intermediate items; Xbox Accessibility Guidelines as reference | Pick items that fit the genre |
| Roblox experience | GAG Basic items that Roblox UI allows: text size, contrast, colour independence, subtitles for key audio, touch target sizes | Roblox provides some platform settings; check what's yours to do |
| Tray utility, overlay | Desktop target, plus keyboard access to every tray action and **no information only in the overlay** | Overlays are hard for screen readers; offer a window alternative |

WCAG 3 is still a draft (**unverified** status as of 2026-11); don't target it yet. *Re-checked 2026-11-28:* the latest W3C WCAG 3.0 Working Draft is dated 2026-09-10; W3C says it won't be a finished standard for a few more years and that WCAG 2 won't be deprecated for several years after that — so WCAG 2.2 AA stays the target.

## 3. The accessibility section of the spec

Add this to the [[One-Page Spec Template]] (between non-functional requirements and out of scope):

```text
## Accessibility
Target:          WCAG 2.2 AA via WCAG2ICT + full UI Automation support.
Who we design for (situations, not just diagnoses):
  - Screen-reader user (NVDA, Narrator) — blind or low vision
  - Keyboard-only user — motor impairment, or power user
  - Low-vision user at 200% text size and 150–200% display scale
  - Colour-blind user (deuteranopia most common)
  - User sensitive to motion or flashing
  - Gamer with one hand on the mouse (situational)
Must:
  - All features reachable and operable by keyboard; visible focus everywhere.
  - Every control has an accessible name, role and state; status changes announced.
  - Text contrast ≥ 4.5:1 (≥ 3:1 for large text and UI components).
  - Works with Windows text size 225% and high-contrast themes without clipping.
  - No information by colour alone; no flashing > 3 times per second.
  - Respect "Show animations" off / prefers-reduced-motion.
  - Global hotkeys can be changed or turned off.
Should:
  - Settings screen readable top-to-bottom in a logical order by Narrator.
  - Colour-blind-safe default palette for charts and status badges.
Out of scope for v1 (stated honestly):
  - Right-to-left layout; full speech input testing.
Evidence before release:
  - FastPass clean on every screen; manual keyboard + Narrator + NVDA + high-contrast script passed.
```

Writing rules:
- Phrase as **testable** statements, not "should be accessible".
- Use the **EARS** pattern for requirements: "When [trigger], the [system] shall [response]." Example: "When a focus session ends, the app shall announce 'Focus session complete, 5-minute break' to assistive technology."
- List the **out-of-scope** items. Being honest about gaps beats a vague promise.
- For AI coding agents, put the Must list into the CLAUDE.md or task brief so every generated screen follows it ([[Writing Specs for AI Coding Agents]]).

## 4. Acceptance criteria library (copy into stories)

Given/When/Then, grouped by what the story touches. Pick the ones that apply.

**Any new screen or dialog**
```text
Given the screen is open, When I press Tab repeatedly, Then focus visits every interactive
  control in a logical order, focus is always visible, and no control traps focus.
Given Narrator is on, When focus lands on each control, Then it announces a name, a role
  and (where relevant) a state, e.g. "Volume, slider, 60".
Given Windows text size is 225%, When the screen is open, Then no text is clipped or overlapping.
Given a high-contrast theme is active, When the screen is open, Then all text, borders and
  focus indicators are visible using system colours.
Given Accessibility Insights FastPass runs on the screen, Then it reports no failures.
```

**Buttons, icons, custom controls**
```text
Given an icon-only button, Then its accessible name describes the action ("Delete recipe"),
  not the icon ("trash").
Given a custom control, Then it exposes the matching UI Automation control type and patterns
  (e.g. a toggle exposes Toggle pattern and state changes).
Given any clickable target, Then it is at least 24×24 px (WCAG 2.2 target size minimum).
```

**Status, errors and notifications**
```text
When an action succeeds or fails, Then the result is announced to assistive tech without
  moving focus (live region / UIA notification).
When a form field has an error, Then the error text is shown next to the field, linked to it,
  and does not rely on red colour alone.
When a toast or tray notification appears, Then the same information is available in the app.
```

**Motion, timing, colour**
```text
Given "Show animations in Windows" is off (or prefers-reduced-motion), Then non-essential
  animations are removed or reduced to fades.
Given a timed action (e.g. clipboard auto-clear in 30 s), Then the user can see the time left,
  and can extend or turn off the timer in settings.
Given a status shown by colour, Then it also has text or an icon shape.
```

**Hotkeys and input**
```text
Given a global hotkey, Then it can be changed or disabled in settings and does not override
  common screen-reader keys (Insert, Caps Lock combos).
Given a game action, Then the control can be remapped; hold actions offer a toggle option.
```

**Games and Roblox**
```text
Given important dialogue or audio cues, Then subtitles/captions are available, on by default
  or offered at first launch, with readable size and background.
Given UI text on a phone, Then it is at least the agreed minimum size and passes contrast.
Given team or rarity colours, Then they are also distinguished by shape, icon or label.
```

## 5. Definition of done

Per story (UI-changing):
- [ ] Acceptance criteria above that apply are met.
- [ ] FastPass (desktop) or axe (web) scan clean on changed screens.
- [ ] Keyboard pass on changed screens (2 minutes).
- [ ] New strings have accessible names; no icon-only control without a name.

Per release:
- [ ] Manual script from [[Accessibility Testing for Windows Apps]] (20–30 minutes): Narrator, NVDA, keyboard-only, high contrast, 225% text, reduced motion.
- [ ] Accessibility bugs: no open S1/S2.
- [ ] Accessibility statement updated if features or known issues changed.
- [ ] Release notes mention accessibility fixes (users look for them).

Add the per-release items to [[Desktop App Release Checklist]] and [[UI Review Checklist]] practice.

## 6. Budgeting time

Rules of thumb for a solo builder (**unverified** as industry data; adjust after your first project):

| Work | Built in from the start | Retrofitted later |
|---|---|---|
| Design tokens with checked contrast | 1–2 hours once | Re-theme every screen |
| Per new screen (names, focus order, scan, keyboard check) | 15–30 minutes | 1–3 hours per screen |
| Custom control with an AutomationPeer | 1–3 hours | Same, plus finding them all |
| Text scaling and high contrast | Little if layouts are fluid from day one | Often a layout rewrite |
| Release manual pass | 30–60 minutes | 30–60 minutes plus a pile of bugs |
| Usability session with a disabled tester | 1 hour each + reward | Same, but findings cost more to fix |

In estimates ([[MVP Scoping and Estimation]]):
- Add **10–15% to UI stories** rather than one "accessibility" story at the end. A separate story at the end is the first thing cut.
- Classify accessibility Musts as Musts in MoSCoW. Keyboard and screen-reader access to the **core loop** is never a Should.
- Prefer standard controls; every custom control is an accessibility cost. Check the [[Component State Matrix]] for focus and disabled states up front.

## 7. Severity rules for accessibility bugs

Use the same scale as [[Bug Triage Repro and Crash Dumps]]:

| Severity | Accessibility example |
|---|---|
| S1 (blocker) | A screen-reader or keyboard user can't complete a core task (sign in, save a recipe, start a session, buy) |
| S2 (major) | Core task possible only with a workaround; status changes not announced; focus lost after a dialog |
| S3 (minor) | Unclear name ("button 3"), low contrast on secondary text, illogical but usable tab order |
| S4 (cosmetic) | Focus ring slightly clipped; redundant announcement |

Ranking: accessibility S1/S2 bugs sit with crash bugs, above new features ([[Prioritisation Frameworks]]).

## 8. Auditing

| Level | Who | When | Cost |
|---|---|---|---|
| Automated scan | You (FastPass, Axe.Windows, axe-core) | Every changed screen | Free |
| Manual script | You | Every release | 30–60 min |
| Peer review | Another dev with the checklist | Before 1.0 | Swap time |
| User testing | 2–5 people who use assistive tech daily | Before 1.0 and major redesigns | Pay them a fair rate or give licences |
| Expert audit (WCAG report) | Accessibility consultant | When selling to businesses, education or public sector | Hundreds to thousands (pounds, dollars or euros) depending on scope (**unverified**) |

Business buyers may ask for an **Accessibility Conformance Report (ACR)** based on the ITI **VPAT** template (VPAT 2.x, with WCAG, Section 508 and EN 301 549 editions; **verify** current revision). Fill it in honestly: "Partially supports" with notes beats a false "Supports".

### Audit report template

```text
| Screen / feature | Criterion | Result (Pass / Fail / Partial / N/A) | Notes | Issue link |
|---|---|---|---|---|
| Settings | 2.1.1 Keyboard | Pass | | |
| Settings | 1.4.3 Contrast (minimum) | Partial | Secondary text 3.9:1 | GH-123 |
| Tray menu | 4.1.2 Name, Role, Value | Fail | "Sessions" submenu unnamed | GH-124 |
```

## 9. Accessibility statement (template)

Put it on the website and link it from the About screen and store listing.

```text
Accessibility — FocusBar
Last reviewed: 2027-02-20 (version 1.0.0)

We want FocusBar to be usable by everyone. Our target is WCAG 2.2 Level AA applied to
desktop software.

What works:
- Every feature works with the keyboard; global hotkeys can be changed or turned off.
- Narrator and NVDA read all controls and announce when a session starts or ends.
- Supports Windows text size up to 225%, high-contrast themes and "Show animations" off.

Known issues:
- The optional floating timer can't be read by screen readers. The same information is in
  the main window (Ctrl+Shift+T).
- The break chime has no visual alternative on the lock screen; the reminder appears as a
  notification after you unlock.

Tell us: accessibility@yourapp.example — we aim to reply within 3 working days and treat
blocking issues as top-priority bugs.
How we test: automated checks each release, a manual screen-reader and keyboard pass, and
testing with users of assistive technology before major releases.
```

## 10. Targets for more product types

| Product | Target to write in the spec | Notes |
|---|---|---|
| Mobile app (iOS, Android, Expo, Flutter) | WCAG 2.2 AA via the platform guidelines; VoiceOver and TalkBack can complete every core flow; Dynamic Type / font scale to 200% without loss | [[Mobile Accessibility and Localisation for Expo and Flutter]] |
| Discord bot | Discord renders the UI, so the target is content: every embed readable without images or colour, buttons and selects have clear text labels, no information only in emoji, alt text on images the bot posts where supported | Screen-reader users hear embeds as text; keep them short and structured |
| Browser extension | Popup and options pages to WCAG 2.2 AA; keyboard shortcut for the main action; content-script UI doesn't trap focus or hide page content | Test with the browser's own screen-reader support |
| CLI | Plain-text output that reads well in a screen reader; no meaning only in colour; respect `NO_COLOR`; machine-readable `--json` for scripting | Spinners and progress bars should degrade in non-interactive terminals |

## 11. Automated checks in CI (web, Electron, extension pages)

Automated scanners catch roughly the mechanical third of issues (missing names, contrast, roles); keyboard and screen-reader checks remain manual. **Not run — check before use** (`@axe-core/playwright` exports `AxeBuilder`; confirm the current API in its README).

```typescript
// tests/a11y.spec.ts — fail the build on serious or critical axe violations
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const pages = ["/", "/settings", "/pricing"];

for (const path of pages) {
  test(`no serious a11y violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const serious = results.violations.filter(v => v.impact === "serious" || v.impact === "critical");
    expect(serious.map(v => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
  });

  test(`keyboard reaches the primary action on ${path}`, async ({ page }) => {
    await page.goto(path);
    for (let i = 0; i < 15; i++) {
      await page.keyboard.press("Tab");
      const isPrimary = await page.evaluate(() =>
        document.activeElement?.getAttribute("data-primary-action") === "true");
      if (isPrimary) return;
    }
    throw new Error("Primary action not reachable within 15 Tab presses");
  });
}
```

Mark the main button with `data-primary-action="true"` so the keyboard test has a target. Desktop equivalents (UI Automation, Accessibility Insights): [[Accessibility Testing for Windows Apps]]. Web details: [[Web Accessibility WCAG 2.2 AA]], [[End-to-End Web Testing with Playwright]].

## 12. Briefing an AI agent for accessible UI

Agents produce inaccessible UI by default in predictable ways. Put these lines in CLAUDE.md or the task brief for any UI work:

```markdown
## Accessibility rules (UI tasks)
- Use native controls (button, a, input, select; WPF Button; Roblox TextButton) — never clickable divs/frames.
- Every control has an accessible name (visible label, aria-label, AutomationProperties.Name).
- Never convey meaning by colour or emoji alone; pair with text or an icon + label.
- Visible focus indicator on every focusable element; logical Tab order; Escape closes dialogs and returns focus.
- Contrast ≥ 4.5:1 for text, 3:1 for large text and UI components (check, don't guess).
- Respect reduced motion (prefers-reduced-motion / system setting); no flashing above 3 per second.
- Text scales to 200% without clipping; no fixed-height text containers.
- Verify: run the a11y tests and a keyboard-only pass; paste results.
```

| Common AI output | Problem | Correct pattern |
|---|---|---|
| `<div onClick>` buttons | Not focusable, no role | `<button type="button">` |
| `aria-label` on everything, including text that's already visible | Double or mismatched announcements | Prefer visible labels; ARIA only to fill gaps |
| Icon-only buttons without names | Screen readers say "button" | Name every icon button |
| Custom dropdowns without keyboard support | Unusable without a mouse | Native `select`, or follow [[UI Component Behaviour Specs - Inputs and Selection]] |
| Modals that don't trap or restore focus | Focus lost behind the dialog | Focus trap + return focus on close ([[UI Component Behaviour Specs - Navigation, Overlays and Data]]) |
| Placeholder text as the only label | Disappears on typing; low contrast | Persistent label |
| Red/green status dots | Colour-only meaning | Text status + shape |

## 13. What great looks like (release level)

- [ ] Target written in the spec and in the accessibility statement.
- [ ] Automated scan clean of serious/critical issues on every main screen.
- [ ] Keyboard-only pass completes every core flow; focus always visible.
- [ ] Screen-reader pass (Narrator/NVDA, VoiceOver, TalkBack as relevant) completes every core flow.
- [ ] Text at 200% / largest system size: nothing clipped or overlapping.
- [ ] Reduced-motion and high-contrast modes respected.
- [ ] Known gaps listed honestly in the statement with a planned fix version.
- [ ] At least one disabled tester before 1.0, credited if they agree.

## Worked examples

1. **Focus-timer tray tool.** The product runs on timers and chimes, so the spec states the honest limit (the floating timer is visual only) and the mitigation (time left announced on request, every chime also shown as a notification, timers adjustable per WCAG 2.2.1). Musts: tray menu fully keyboard-operable, hotkeys remappable, overlay info duplicated in the window. Budget: +12% on UI stories. One NVDA user and one keyboard-only user test before 1.0.
2. **2FA authenticator app.** Screen-reader access to unlock, search, copy and the code countdown is S1-level. Acceptance criterion: "When a code is copied, Then 'Copied, clears in 30 seconds' is announced, and the timer can be extended." Announce time left on request rather than every second. See [[Accessibility and UX of Security Apps]] and [[TOTP Authenticator Build Guide]].
3. **Roblox simulator.** Spec adds: text never below the agreed minimum on phone, rarity shown by colour **and** border shape, subtitles for boss audio cues, a settings toggle to reduce screen shake and flashing effects. Tested on a small phone and with a colour-blindness simulator. See [[UI Development]].

### Filled example — FocusBar 1.1 "Weekly schedules" (spec section, story criteria, audit result)

**Spec section (added 2026-11-28):**

```text
## Accessibility
Target:          WCAG 2.2 AA via WCAG2ICT + full UI Automation name/role/state on every control.
Who we design for:
  - NVDA / Narrator user (low vision or blind) planning their working week
  - Keyboard-only user (motor impairment or preference)
  - Colour-blind user (deuteranopia is the most common)
  - High-contrast / 200% text-scaling user
Musts (1.1):
  - Days picker is a standard list with check boxes; each item announces
    "Monday, 09:00 to 12:00, 4 sessions, checked"
  - Session-length slider announces minutes and moves in 1 min (arrow) / 5 min (Page Up/Down)
  - Tray menu "Today" submenu is keyboard reachable and readable
  - No state shown only by colour (focus/break uses icon + text)
Shoulds: a "Test reminder" button announces "Test reminder sent"
Out of scope (honest): the floating timer is visual only;
  time left is in the main window and announced on request (Ctrl+Shift+T).
Testing: Accessibility Insights FastPass per screen; NVDA + keyboard script per release;
  one NVDA tester from the beta group before 1.1 ships.
Budget: +12% on the three UI stories (≈ 1 session total).
```

**Story acceptance criteria (Days picker, copied from the library and filled):**

```gherkin
Scenario: Picker is keyboard-operable
  Given the Edit schedule dialog is open
  When I press Tab until the Days list has focus
  Then the first day is announced with name, time range and checked state
  And Space toggles it and the new state is announced

Scenario: Session state is not colour-only
  Given a focus session is running
  When I view the tray menu "Today"
  Then the current session shows a clock icon and the text "Focus, 12 min left" and the next shows "Break"
```

**Release audit result (1.1.0-rc.1, 2026-12-20):**

| Check | Result | Severity | Action |
|---|---|---|---|
| FastPass on 4 screens | 2 issues: slider missing name; low contrast on secondary text (3.9:1) | S2 / S3 | Fixed both before release |
| Keyboard-only full flow | Pass; focus not visible on the "Days" list in dark theme | S2 | Fixed (focus visual style) |
| NVDA script | Day name announced, time range missing | S3 | Fixed |
| 200% text scaling | Dialog clips the Save button | S2 | Dialog now scrolls |
| Colour-blind simulator | Pass | — | — |
| NVDA beta tester (paid a gift voucher, e.g. £20 / $25 / €25) | "Easier than the built-in Windows focus settings" — wants hotkey announcements | — | Logged for 1.2 |

No open S1/S2 at release → shipped. The statement's "known issues" list updated with "Test reminder isn't announced on Windows 10 Narrator" (S3, open).

### Filled example 2 — Discord bot embeds and components

Spec section for a moderation bot's mod-log and `/report` flow:

```markdown
## Accessibility
Target: content readable by screen-reader users in the Discord client; no meaning in colour or emoji alone.
Criteria:
- AC-A1: Every mod-log embed has a title that states the action in words ("Message deleted"), not only an emoji or colour bar.
- AC-A2: Embed fields are ≤ 6 and each has a text label; timestamps use Discord's timestamp format so they localise.
- AC-A3: Buttons have text labels ("Undo", "Ban user"); emoji are decorative extras, never the only label.
- AC-A4: `/report` uses a modal with labelled text inputs; error replies say what to fix.
- AC-A5: Images the bot posts (charts) are accompanied by a text summary in the message.
Check: read each message with a screen reader in the desktop client; review in a colour-blindness simulator.
```

Audit result (2026-12-01): two failures — the "severity" field was shown only as 🟥/🟨/🟩 squares (fixed: "Severity: high"), and the weekly stats chart had no text summary (fixed: one-line summary under the image). See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

## Checklist
- [ ] Target written in the spec for this product type.
- [ ] Accessibility section in the spec with Musts, Shoulds and honest out-of-scope items.
- [ ] Acceptance criteria added to every UI story (and to AI task briefs).
- [ ] Definition of done includes scan + keyboard check per story and the manual script per release.
- [ ] Estimates include accessibility time inside UI stories.
- [ ] Severity rules agreed; no open accessibility S1/S2 at release.
- [ ] User testing with assistive-tech users planned before 1.0.
- [ ] Accessibility statement published and linked from About and the store.

## Pitfalls
- **"We'll do accessibility at the end."** It gets cut. Put it in every story's acceptance criteria.
- **Vague requirements** ("should be accessible"). Write testable statements with a target.
- **Trusting automated scans alone.** They catch only part of the problems; keyboard and screen-reader passes are required.
- **Custom controls everywhere.** Each one needs its own automation support. Use standard controls unless the design truly needs custom.
- **Overlay-only or toast-only information.** Duplicate it somewhere a screen reader can reach.
- **Claiming full compliance.** An honest statement with known issues builds more trust and less legal risk.
- **Testing only with sighted, mouse-using friends.** Recruit assistive-tech users and pay them.
- **Hotkeys that clash with screen readers.** Avoid Insert and Caps Lock combinations; make all hotkeys remappable.

- **Trusting automated scans as "accessible".** They catch a minority of issues; keyboard and screen-reader passes are still required.
- **Letting agents build custom controls.** Native controls carry accessibility for free; custom ones need it all rebuilt.

## FAQ

**Is accessibility legally required for my small app?**
It depends on where you sell. In the EU, the European Accessibility Act covers in-scope consumer products and services from 2025-06-28. In the UK there's no specific WCAG mandate for private apps, but the Equality Act 2010's reasonable-adjustment duty applies to services. In the US, ADA claims against websites and apps are decided case by case (**unverified** how they apply to small private apps). Treat WCAG 2.2 AA as the yardstick and get advice if a big customer or market depends on it ([[Legal and Ops for Indie Software]]).

**Should I wait for WCAG 3?**
No. It's still a working draft (latest 2026-09-10) and W3C expects years before it's final; WCAG 2.2 AA is what audits, buyers and laws reference today.

**How much time does accessibility add?**
Built in from the start, roughly 10–15% on UI stories (rule of thumb, **unverified**). Retrofitting after launch costs several times more because custom controls and layouts have to be reworked.

**Do automated scanners catch everything?**
No — they catch a part (missing names, contrast, some structure). Keyboard and screen-reader passes find the rest, and real assistive-tech users find what your script missed ([[Accessibility Testing for Windows Apps]]).

**What's the minimum for a Roblox game?**
Readable text sizes on phones, colour plus shape for important states, subtitles or visual cues for key audio, reduced motion/flash options, and large touch targets. Use the Game Accessibility Guidelines basic tier as the checklist.

**How do I make a colour-focused app (like a photo filter or theme editor) accessible?**
Be honest that the visual effect needs sight, and make everything else accessible: names, numeric values, keyboard control, announcements. Colour-blind users still use colour tools, so test with them.

**Should I publish an accessibility statement for a tiny app?**
Yes — a short honest one with your target, known issues and a contact. It reassures users, and it's cheap to keep current at each release.

**How do I find assistive-technology testers?**
Ask in your beta sign-up form, accessibility gaming communities (for example AbleGamers' audience) and screen-reader user forums, and pay them for their time ([[Running a Beta Programme End to End]]).

**Do Discord bots need accessibility work if Discord renders everything?**
Yes, for content: labels, text alternatives for colour and emoji, short structured embeds, and text summaries for images.

**Can an AI agent do the accessibility audit?**
It can run scanners, review code for the patterns in section 12 and draft the audit report. A person must do the keyboard and screen-reader passes and judge whether core tasks are actually completable.

## Unverified / changes fast
- Time budgets (10–15% on UI work, per-screen minutes) are rules of thumb, not measured data.
- WCAG 3 status, VPAT current revision, expert audit prices.
- EAA scope for small software sellers and enforcement practice by country.
- Apple Accessibility Nutrition Labels and Xbox accessibility tags: requirements and rollout details.
- WHO 1.3 billion figure is from the WHO disability fact sheet (2023 figure); not re-checked this session.

- The `@axe-core/playwright` API in section 11 and the "about a third of issues" automated-coverage estimate are from general knowledge; check the axe-core docs.

## Real-world references
- [[Accessibility and UX of Security Apps]] — security-app specifics (unlock, copy, auto-clear announcements).
- [[Accessibility as Motivation and Retention]] — why accessible games keep players.
- [[UI Component Behaviour Specs - Inputs and Selection]] — Reference Library: keyboard and state behaviour of standard controls.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — Reference Library: menus, dialogs and overlays.
- [[Standards, RFCs and Specs Every App Developer Meets]] — Reference Library: WCAG and related standards.
- [[Definition of Done Checklists per App Type]] — Build Kit: accessibility lines in "done".
- W3C WCAG 3 introduction and status — https://www.w3.org/WAI/WCAG3 (checked 2026-11-28)
- Accessibility Insights for Windows — https://accessibilityinsights.io/

## Sources
None of these URLs were fetched in this session (2026-11-28); facts come from general knowledge and the linked vault notes, so treat the dates and scope details as **unverified** until checked.
- W3C, WCAG 2.2 — https://www.w3.org/TR/WCAG22/ — success criteria referenced (24×24 target size, contrast); from general knowledge, not re-fetched this session.
- W3C, WCAG2ICT (applying WCAG to non-web ICT) — https://www.w3.org/TR/wcag2ict-22/ — **unverified** URL for the 2.2 edition.
- Game Accessibility Guidelines — https://gameaccessibilityguidelines.com/ — basic/intermediate/advanced tiers.
- Xbox Accessibility Guidelines — https://learn.microsoft.com/gaming/accessibility/guidelines — reference for games.
- ITI VPAT — https://www.itic.org/policy/accessibility/vpat — ACR template editions.
- WHO, Disability fact sheet — https://www.who.int/news-room/fact-sheets/detail/disability-and-health — 1.3 billion estimate.
- European Accessibility Act, Directive (EU) 2019/882 — https://eur-lex.europa.eu/eli/dir/2019/882/oj — application date 2025-06-28, micro-enterprise exemption for services.
- https://www.w3.org/WAI/WCAG3 and https://www.w3.org/TR/wcag-3.0/ — WCAG 3 Working Draft dated 2026-09-10, not expected final for years (searched 2026-11-28; this line is the exception to the note above)
- Existing vault notes [[Accessibility Checklist]], [[Accessibility for Desktop Apps]] and [[Accessibility Testing for Windows Apps]] for numbers, APIs and tools.

## Related
- [[Accessibility Checklist]] — the numbers and tick-boxes
- [[Accessibility for Desktop Apps]] — implementation per stack
- [[Accessibility Testing for Windows Apps]] — tools and the manual script
- [[Web Accessibility WCAG 2.2 AA]] — web specifics
- [[One-Page Spec Template]] — where the accessibility section goes
- [[MVP Scoping and Estimation]] — fitting the time into estimates
- [[Product & Process MOC]]

- [[Accessibility Testing for Windows Apps]] — desktop testing tools
- [[Web Accessibility WCAG 2.2 AA]] — the web target in depth
- [[Mobile Accessibility and Localisation for Expo and Flutter]] — mobile specifics

