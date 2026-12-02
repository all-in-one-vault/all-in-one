---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, checklist]
source: claude-chat
cssclasses: [sec-uidesign]
type: checklist
summary: "Pre-ship UI checklist for any screen in an app, website, desktop utility or game: a 5-minute quick pass, then full sections on hierarchy, spacing, type, colour, states, content, motion, accessibility, Windows/desktop, dashboards, glass/dark, game-specific checks, AI-generated UI smells, and a severity scale for findings."
use-when: ["before merging or shipping a new or changed screen", "reviewing UI an AI assistant generated", "running a design review on a game menu or HUD", "writing a UI bug report with severity"]
level: beginner
verified: 2026-11-28
---

# UI Review Checklist (before shipping a screen)

Run through this list for every new or changed screen, in an app or a game. Each section links back to the note with the detail. Copy it into a PR or task and tick the boxes.

> [!summary] TL;DR
> - Do the **5-minute pass** on every screen; the full list for new screens and releases.
> - Order: **hierarchy → states → accessibility → platform → polish.** Most shipped UI bugs are missing states (empty, error, loading, focus, long text).
> - For AI-generated UI, check specifically for **raw hex values, missing states, off-scale spacing, placeholder text and fake data**.
> - Rate each finding: **S1 blocks use, S2 hurts many users, S3 inconsistent/ugly, S4 polish**. Ship with no S1/S2.

## Use this note when
- A screen is "done" and about to be merged, shipped or shown.
- Read instead: [[Accessibility Checklist]] for the deep accessibility pass, [[Desktop App Release Checklist]] for release engineering, [[Component State Matrix]] to fix missing states.

## 0. Five-minute quick pass
- [ ] Blur/squint: one focal point and one primary action are obvious.
- [ ] Tab (or D-pad) through everything: focus always visible, order logical, nothing unreachable.
- [ ] Toggle dark/light (and Windows high contrast if desktop): nothing disappears.
- [ ] Set text to 200 % (or zoom 200 %): nothing important truncated or overlapping.
- [ ] Empty, loading and error versions exist.
- [ ] Resize to the smallest supported window/phone and the largest.

## 1. Purpose and hierarchy ([[Visual Design Fundamentals]])
- [ ] I can say what this screen is for in one sentence, and the most important thing is the most prominent.
- [ ] There's exactly **one** primary action, and secondary actions look secondary.
- [ ] The screen still reads clearly in greyscale (blur-squint test).
- [ ] Nothing on screen competes for attention without a reason (NN/g aesthetic and minimalist design).
- [ ] Progressive disclosure used for rare options (expanders, "Advanced").

## 2. Layout and spacing
- [ ] All spacing comes from the scale (4/8 pt), with no stray values.
- [ ] Related items are grouped (proximity / common region), with clearly more space between groups than inside them (≥ 2×).
- [ ] Alignment is consistent, and left edges line up.
- [ ] Works at compact, medium and expanded widths (600/840 dp) and in landscape ([[Mobile Layout and Navigation]]).
- [ ] Controls and text sit inside safe areas, and only backgrounds bleed to the edges.
- [ ] Forms and settings have a max width (~1000 px); data views use the full width ([[App Layout Patterns - Dashboards, Settings and Tray Popups]]).
- [ ] Nested corners follow inner radius = outer − padding.

## 3. Typography
- [ ] Only type-scale sizes are used (2–3 per component), and body text is ≥ 16 px web / 14 px Windows / 17 pt iOS.
- [ ] Line length is about 45–80 characters, and line height is about 1.4–1.6 for body text.
- [ ] Layout survives **200 % text** and the longest localisation (German, Finnish) without truncating key info ([[Localisation for Desktop Apps]]).
- [ ] Live numbers use tabular numerals; numbers in tables are right-aligned.
- [ ] Sentence case for labels and buttons (Windows and most modern systems).

## 4. Colour and contrast ([[Accessibility Checklist]])
- [ ] Text is ≥ 4.5:1 (large text ≥ 3:1), and icons, borders and focus rings are ≥ 3:1, in light **and** dark.
- [ ] Only semantic tokens are used, with no hard-coded hex ([[Design Systems and Tokens]], [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]).
- [ ] Nothing depends on colour alone (errors, status, rarity, charts).
- [ ] Glass or translucent surfaces stay legible over the worst-case background ([[Dark Mode, Glass and Neon Styles Done Right]]).
- [ ] One accent colour for interactive elements; neon/brand accents ≤ ~10 % of the screen.

## 5. Interaction and states ([[Component State Matrix]])
- [ ] Every interactive element has **default, hover, focus, pressed, disabled and loading** states, plus **selected** and **error** where relevant.
- [ ] Touch targets are ≥ 44 pt / 48 dp (never below 24 px) with enough spacing; desktop controls ≥ ~32 px ([[Laws of UX]], Fitts).
- [ ] Frequent actions are in the thumb zone or near the cursor path, and destructive ones are separated.
- [ ] Press feedback shows within about 100 ms, responses take under about 400 ms, and anything over 1 s shows progress; > 10 s has Cancel.
- [ ] Destructive actions are undoable or confirmed. Errors say what happened and how to fix it.
- [ ] **Empty, loading, error, offline and first-run states** are all designed, not just the happy path.
- [ ] Disabled controls say why.
- [ ] Loading doesn't shift layout (fixed widths/heights, skeletons match final layout).

## 6. Content
- [ ] Labels use the user's words, and buttons say what they do ("Save changes", not "OK").
- [ ] No jargon or internal names. Numbers, dates and currency are localised.
- [ ] Icons have text labels or accessible names.
- [ ] No lorem ipsum, "TODO", test data or fake testimonials.
- [ ] Error and empty-state copy offers a next step.

## 7. Motion ([[Motion and Micro-interactions]])
- [ ] Durations are within 100–400 ms, exits are faster than entrances, and nothing moves linearly.
- [ ] Motion tokens are used, for consistency.
- [ ] Reduced motion replaces movement with fades, and nothing flashes more than 3 times per second.
- [ ] Only transform/opacity animated in frequently repeated animations; smooth at 60 and 120/144 Hz.

## 8. Accessibility pass
- [ ] Screen reader: logical order, every control has a name, role and state, and decorative images are hidden.
- [ ] Keyboard/controller only: everything is reachable, focus is always visible and never hidden behind sticky UI.
- [ ] Gestures have button alternatives, and drag has a single-pointer alternative.
- [ ] Automated scan passes (axe / Lighthouse / Accessibility Insights / Accessibility Inspector) — see [[Accessibility Testing for Windows Apps]].

## 9. Desktop and Windows specifics ([[Modern Windows Look and Fluent Design]])
- [ ] Works at 100 %, 125 %, 150 %, 200 % display scale and across mixed-DPI monitors.
- [ ] Follows the Windows theme (light/dark/contrast) and accent colour; title bar matches the theme.
- [ ] Window remembers size/position; minimum size set; works snapped to half/quarter screen.
- [ ] Keyboard shortcuts shown in tooltips/menus; Esc closes dialogs; Enter triggers the default button.
- [ ] Tray icon readable at 16 px in light and dark taskbars; tray flyout positions correctly on every taskbar edge ([[Tray Utilities and Background Helpers Build Guide]]).
- [ ] Settings apply instantly and persist across restarts.

## 10. Dashboards and data
- [ ] KPIs show units and comparison period; missing data shows "—", not 0.
- [ ] Charts have accessible colours (≥ 3:1), direct labels or a nearby legend, tooltips on focus, and a table alternative.
- [ ] Tables: sticky header, sortable columns with `aria-sort`, right-aligned numbers, row actions on focus too.
- [ ] Live updates throttled (≤ 2/s for read numbers).

## 11. Game-specific
- [ ] HUD keeps the centre clear, shows only context-relevant info and uses bars or shapes for at-a-glance values ([[Game UI Types and HUD Design]]).
- [ ] HUD inside title-safe area; ultrawide handled; HUD scale/opacity settings exist.
- [ ] Text meets 26 px@1080p (console) or 18 px@1080p (PC), and scales to 200 % ([[Game Input and Readability]]).
- [ ] Prompts show the active device's glyphs, hot-swap on change (with hysteresis), and A = confirm / B = back are consistent.
- [ ] The menu works fully with gameplay input only (controller-only, touch-only).
- [ ] Shop: price and balance are clear, there's a purchase confirmation and no dark patterns ([[Game Menus Inventory Shop and Onboarding]]).
- [ ] The tutorial teaches by doing, is skippable for veterans, and its hints are timed from playtests.
- [ ] Juice doesn't hide information or add input lag, and shake, flash and haptics have toggles ([[Game Feel and Juice]]).
- [ ] Roblox: tested on phone, tablet, PC and console (gamepad) with the Device Emulator; UI clear of the top bar ([[UI Development]]).

## 12. Platform and performance
- [ ] Follows platform conventions (tab bar vs toolbar, back behaviour, system sheets) unless there's a deliberate reason not to ([[Platform Design Languages]]).
- [ ] Animations run at the target frame rate on the lowest-spec supported device, and images are sized and lazy-loaded.
- [ ] Screenshot at the smallest and largest supported sizes, compared against the design.
- [ ] ≤ 2–3 live blur layers; no live blur in game overlays.

## 13. AI-generated UI smells
AI coding tools produce plausible UI fast, with predictable gaps. Check:
- [ ] No raw hex/rgb or arbitrary Tailwind values (`bg-[#1a1a2e]`, `p-[13px]`) — map to tokens.
- [ ] Hover-only interactions have focus equivalents; `outline: none` not present without replacement.
- [ ] `div`/`span` used as buttons → real buttons.
- [ ] Every list/table has empty and loading states; every async action has error handling in the UI.
- [ ] Icons from one library; no emoji used as functional icons unless intended.
- [ ] Copy is real (no "Lorem", no invented stats, no fake reviews).
- [ ] Colours checked for contrast — AI palettes often use `#9CA3AF`-type greys on white (2.5:1).
- [ ] Layout tested at real data lengths (long names, 6-digit numbers, missing images).
- [ ] Gradients/glows/glass not applied everywhere "to look modern".

## 14. Validate
- [ ] Watched at least one person who didn't build it use the screen (the widely cited "test with 5 users" guideline is Jakob Nielsen's, not re-checked in this research, unverified).
- [ ] Ran an automated accessibility scan (axe / Lighthouse / Accessibility Inspector).
- [ ] Found issues logged with severity (below).

## 15. Sleek / polish pass (after S1–S2 are fixed)
The difference between "works" and "feels premium". Values from [[What Makes a UI Feel Sleek - Patterns and Recipes]].
- [ ] 90 % neutrals, one accent; semantic colours only for status.
- [ ] Borders 1 px at 6–10 % contrast; shadows only on floating layers (menus, dialogs, toasts).
- [ ] 2–3 radii by level; nested radius = outer − padding.
- [ ] Type: ≤ 2 families, ≤ 8 sizes, headings ≥ 32 px tracked −0.02 em, tabular numbers in data.
- [ ] Section gaps ≥ 2× in-card gaps; content widths capped (prose ≈ 65ch, settings 640–768 px, forms 400–520 px).
- [ ] Hover 100–150 ms, menus 150–200 ms, dialogs 200–250 ms; exits faster than entrances.
- [ ] Skeletons match final layout; optimistic updates with rollback toast.
- [ ] Shortcuts printed in menus/tooltips; Ctrl/⌘+K where there are > ~20 actions.
- [ ] Dark mode uses a tone ladder (page → panel → card each 4–8 L* lighter), not inverted colours.
- [ ] Compared side by side with one reference screen from [[Sleek SaaS and Web App UI References]], [[Sleek Desktop App UI References]], [[Sleek Mobile App UI References]] or [[Sleek Game and Roblox UI References]]; differences listed as S3/S4 findings.

## 16. Native mobile specifics ([[Mobile Layout and Navigation]])
- [ ] Bottom bar / rail / drawer chosen by width class; tab labels visible.
- [ ] Safe-area and IME insets read, not hard-coded; primary button visible with keyboard open.
- [ ] Dynamic Type / font scale 200 % passes; VoiceOver / TalkBack read every control with name, role, state.
- [ ] System back and edge swipes work; sheets dismiss by drag and by button.
- [ ] Haptics only for success/error/selection, and the app works with haptics off.

## 17. Landing pages and marketing sites ([[Sleek Landing Page and Marketing Site References]])
- [ ] Above the fold: one headline (≤ 12 words), one sub-head, one primary CTA, one real product image.
- [ ] LCP ≤ 2.5 s and CLS ≤ 0.1 on a mid-range phone (Core Web Vitals "good" thresholds); hero image ≤ 200 KB.
- [ ] Pricing table: plan names, price with period and currency, what is included, one highlighted plan, no hidden fees.
- [ ] No fake logos, invented testimonials or made-up user counts.
- [ ] Cookie banner offers "Reject" as easily as "Accept" where UK/EU rules apply; US state privacy notices where relevant.

## 18. Discord bot UI (messages and dashboard)
- [ ] Embeds/Components V2: one clear title, ≤ 5 action rows, button labels are verbs, destructive buttons use the Danger style plus a confirm step ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).
- [ ] Ephemeral replies for errors and personal info; public replies only for things the channel needs.
- [ ] Every interaction responds within 3 s (defer if slower) and shows a result or error.
- [ ] Dashboard: server picker shows only servers the user can manage; permission errors explain which permission is missing ([[Discord Bot Security, Permissions and Abuse Prevention]]).
- [ ] Dashboard colours sit comfortably beside Discord's own dark greys; compare with [[Discord Bot Dashboard and Website UI References]].

## Automating the repeatable checks

Playwright + axe accessibility and visual check for a web screen. Not run — check before use (`npm i -D @playwright/test @axe-core/playwright`).
```ts
// tests/ui-review.spec.ts
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const themes = ["light", "dark"] as const;
for (const theme of themes) {
  test(`settings page passes axe and matches snapshot (${theme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.goto("/settings");
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(results.violations, JSON.stringify(results.violations.map(v => v.id))).toEqual([]);
    await expect(page).toHaveScreenshot(`settings-${theme}.png`, { maxDiffPixelRatio: 0.01 });
  });
}

test("keyboard: every interactive element shows a focus ring", async ({ page }) => {
  await page.goto("/settings");
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return "none";
      const s = getComputedStyle(el);
      return s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2 ? "ok" : s.boxShadow !== "none" ? "ok" : "missing";
    });
    expect(outline, `focus ring missing on tab stop ${i}`).not.toBe("missing");
  }
});
```

Roblox Studio command-bar audit for small text and small buttons (run in Play mode with the device emulator set to a phone). Not run — check before use.
```lua
local Players = game:GetService("Players")
local gui = Players.LocalPlayer:WaitForChild("PlayerGui")
local MIN_TEXT, MIN_BUTTON = 14, 44 -- on-screen pixels at the current emulated device
for _, obj in gui:GetDescendants() do
	if obj:IsA("GuiObject") and obj.Visible then
		local size = obj.AbsoluteSize
		if obj:IsA("TextLabel") or obj:IsA("TextButton") or obj:IsA("TextBox") then
			local effective = obj.TextScaled and obj.TextBounds.Y or obj.TextSize
			if effective < MIN_TEXT then
				warn(("[small text] %s  size=%d"):format(obj:GetFullName(), effective))
			end
		end
		if (obj:IsA("TextButton") or obj:IsA("ImageButton")) and (size.X < MIN_BUTTON or size.Y < MIN_BUTTON) then
			warn(("[small target] %s  %dx%d"):format(obj:GetFullName(), size.X, size.Y))
		end
	end
end
print("UI audit done")
```
Note: `TextSize` ignores any `UIScale` above the label, so treat the text result as a first filter and confirm visually.

WPF/WinUI: run **Accessibility Insights for Windows → FastPass** on each window; it flags missing names, contrast and keyboard issues automatically. Add [[Snapshot Testing with Verify]] for visual diffs.

## Self-review prompt for an AI assistant (paste after it generates UI)

```text
Review the UI you just wrote against this checklist and output a findings table
(ID, section, finding, severity S1–S4, exact fix). Check specifically:
1) raw colours or arbitrary values instead of tokens; 2) missing states: hover, focus-visible,
pressed, disabled, loading, empty, error, offline; 3) contrast of every text/background pair
you introduced (state the ratio); 4) touch/click targets below 44px (mobile) or 32px (desktop);
5) more than one primary button per view; 6) spacing values not on the 4px scale;
7) motion over 300ms or without a reduced-motion path; 8) placeholder or invented content.
Then fix all S1–S2 findings and list what remains.
```
An AI's self-review catches code-level issues; it cannot replace the keyboard, scale and screen-reader passes.

## Second worked example: review of a Discord moderation bot's "warn" flow (dashboard + in-Discord)

| ID | Surface | Finding | Sev | Fix |
|---|---|---|---|---|
| D1 | Slash command | `/warn` reply is public and shows the moderator's note to the whole channel | S1 | Ephemeral confirmation to the moderator; optional public notice without the private note |
| D2 | Buttons | "Ban" and "Dismiss" are both Primary (blurple) | S2 | Ban = Danger style + confirm modal "Ban @user? Type the reason"; Dismiss = Secondary |
| D3 | Timing | Logging to the database takes 4 s; interaction fails with "This interaction failed" | S1 | `deferReply({ flags: MessageFlags.Ephemeral })` (the older `ephemeral: true` option is deprecated in discord.js) within 3 s, then `editReply` |
| D4 | Embed | Six fields in random order, timestamps as Unix numbers | S3 | Fields: User · Reason · Warns (n/3) · Moderator; Discord timestamp markup `<t:UNIX:R>` |
| D5 | Dashboard | Warn history table has no empty state | S2 | "No warnings in this server yet" + link to auto-mod settings |
| D6 | Dashboard | Muted text `#6B6F76` on `#1A1B1E` ≈ 3.4:1 | S2 | Use `#A0A4AB`-class muted grey (≥ 4.5:1; recheck) |
| D7 | Dashboard | Server switcher lists servers where the user lacks Manage Server | S2 | Filter by permission; show "Ask an admin to add the bot" for others |
| D8 | Polish | Dashboard uses 4 accent colours across charts and buttons | S4 | One accent for actions; categorical palette only inside charts ([[Data Visualisation and Chart Design]]) |

Verdict: 2 × S1, 4 × S2 → do not ship. Re-test D1–D3 in a test server with a non-admin account. Background: [[Discord Bot Teardowns - What the Top Bots Do Right]], [[Discord Bot Features That Make a Great Bot]].

## Common AI mistakes when reviewing UI

| AI tends to… | Do instead |
|---|---|
| Report "looks good" without numbers | Every finding has a measured value (ratio, px, ms) and a fix value |
| Check only the default state | Enumerate states from [[Component State Matrix]] and check each |
| Estimate contrast by eye | Compute it (WCAG relative luminance) or use a tool |
| Mark everything S1 | Use the scale; S1 only when a task cannot be completed or users are harmed |
| Suggest a redesign for an S4 | Smallest fix that resolves the finding |
| Ignore platform conventions | Check against [[Platform Design Languages]] for the target OS |

## Severity scale

| Level | Meaning | Examples | Ship? |
|---|---|---|---|
| S1 Blocker | Users can't complete the task or are harmed | Keyboard trap, invisible primary button, purchase without confirm, unreadable text | No |
| S2 Major | Many users struggle or a group is excluded | Missing focus, contrast fails, no error state, controller can't reach a menu | No |
| S3 Minor | Inconsistent or confusing but workable | Off-scale spacing, mixed icon styles, unclear label | With a ticket |
| S4 Polish | Cosmetic | Slight misalignment, motion timing | Yes |

## How to run each check (exact settings)

| Check | Windows (WPF/WinUI) | Web | Roblox |
|---|---|---|---|
| Focus walk | Tab / Shift+Tab, arrow keys inside lists; Xbox controller via Game Bar off | Tab only, mouse unplugged | `GuiService.SelectedObject` with gamepad in Studio (Test → Device: Xbox) |
| 200 % text | Settings → Accessibility → Text size 225 % max; test 150 % and 200 % | Browser zoom 200 %, and Firefox "Zoom text only" | `TextScaled` off + manual sizes × 1.5 at phone emulator |
| Display scale | 100/125/150/200 % on one monitor, then drag window to a second monitor at a different scale | n/a (zoom covers it) | Device emulator at 1080p, 1440p, iPhone SE, iPad |
| High contrast | Settings → Accessibility → Contrast themes → "Night sky" and "Desert" | `forced-colors: active` via DevTools Rendering panel | n/a |
| Reduced motion | Settings → Accessibility → Visual effects → Animation effects off | DevTools Rendering → `prefers-reduced-motion: reduce` | Your own settings toggle (Roblox exposes `GuiService.ReducedMotionEnabled`, **unverified** name — check Creator Docs) |
| Contrast | Accessibility Insights for Windows, Colour Contrast Analyser (TPGi) | axe DevTools, Lighthouse | Screenshot → Colour Contrast Analyser eyedropper |
| Screen reader | Narrator (Ctrl+Win+Enter), check name/role/state | NVDA + Firefox or Chrome | n/a (no screen reader); check text size and colour-blind modes instead |
| Long text | Pseudo-locale `qps-ploc` (+30–40 % length) | Replace strings with German | Translate tool preview in Localization Tools |

Budget: the 5-minute pass really takes 5 minutes; the full list is 45–90 minutes for a new screen. Log findings as you go in a table: **ID · section · screen state · finding · severity · fix · owner**.

## Worked example

**Review: notes app sign-in screen + notes list (WPF, dark theme), version 0.4.** Findings from one full pass, with the fixes as exact values.

| ID | Section | Finding | Sev | Fix |
|---|---|---|---|---|
| U1 | 8 Accessibility | Password `PasswordBox` has no accessible name; Narrator says "edit" | S1 | `AutomationProperties.Name="Password"` and a visible label above the field |
| U2 | 5 States | Wrong password shakes the field but shows no text; screen-reader users get nothing | S2 | Error text "That password doesn't match this account. Check Caps Lock and try again." in danger `#FF958E` on `#0F1217` (≈ 8:1), `AutomationProperties.LiveSetting="Assertive"` |
| U3 | 4 Colour | Placeholder "Search notes" is `#5A5E66` on `#0F1217` ≈ 2.7:1 | S2 | Use tertiary `#9498A0` (6.5:1) |
| U4 | 5 States | Sign in button has no loading state; the server check takes ~700 ms and users double-click | S2 | Disable on click, show 16 px ring + "Signing in…", keep width fixed at 120 px so layout doesn't shift |
| U5 | 5 States | Caps Lock on: no warning | S3 | Inline hint row "Caps Lock is on" with 16 px icon, `#EEA74B` |
| U6 | 5 States | Empty account shows a blank list | S2 | Empty state: 64 px notebook illustration, "No notes yet", primary "New note", secondary "Import Markdown files" (see [[Illustration and Empty-State Art Direction]]) |
| U7 | 2 Layout | Note row heights 38/40/44 px mixed | S3 | All rows 48 px (two-line: title 14 px `#FAFAFB`, first line of text 12 px `#B4B7BE`), 12 px horizontal padding |
| U8 | 9 Windows | At 150 % scale the note thumbnails blur | S3 | Load 32 px source for 16 px display, or use vector fallback glyph |
| U9 | 13 AI smells | `Background="#1a1a2e"` hard-coded in 6 places | S3 | Replace with `{ThemeResource LayerFillColorDefaultBrush}` or the kit's `SurfaceBrush` |
| U10 | 7 Motion | Notes list fades in over 600 ms after sign-in | S4 | 200 ms fade + 8 px rise, `cubic-bezier(0,0,0,1)`; none when reduced motion is on |
| U11 | 5 States | Copy-link button gives no feedback | S2 | Icon swaps to check for 1.5 s + toast "Link copied" |
| U12 | 9 Windows | Esc doesn't close the detail pane | S4 | Esc closes pane; Ctrl+N creates a note (shown in tooltip) |

Result: 1 × S1, 5 × S2 → **do not ship**. After fixes, re-run only sections 4, 5, 8 and the 5-minute pass. Ship when S1/S2 = 0; S3s become tickets.

**Second pass, Roblox shop (phone emulator, iPhone SE 667 × 375 landscape):** Buy buttons 36 px tall (S2 → 48 px, `UDim2.new(1, -16, 0, 48)`); close button inside the Roblox top-bar zone (S1 → respect `GuiService:GetGuiInset()` / `ScreenInsets = CoreUISafeInsets`); price shown only as icon colour (S2 → add the number and Robux icon); no purchase confirm for 1,000+ coin items (S2 → `MarketplaceService` prompt for Robux; custom confirm for soft currency over 25 % of balance).

## Pitfalls

| Mistake | Fix |
|---|---|
| Reviewing only the happy path with demo data | Review every state: empty, loading, error, offline, 1 item, 1,000 items, 60-character names |
| Reviewing in the designer's setup (one monitor, 100 %, dark mode) | Always flip theme, scale and text size in the 5-minute pass |
| Treating automated scans as the review | axe/Accessibility Insights find about a third of issues (widely quoted, **unverified**); keyboard and screen-reader passes find the rest |
| Logging "looks off" with no severity or fix | Every finding gets section, severity and an exact fix value |
| Fixing S4 polish before S1/S2 | Work the table top-down by severity |
| Re-running the entire list after small changes | Re-run the 5-minute pass plus the sections the fix touched |

## Key takeaways

- Check hierarchy first, then states, then accessibility, then polish.
- Most shipped UI bugs are **missing states**: empty, error, loading, focus and long text.
- For games, add focus/glyph, HUD-readability and juice-toggle checks to the app checklist.
- For AI-generated UI, hunt raw values, missing states and fake content.

## FAQ

**How long should a UI review take?**
Five minutes for the quick pass on every change; 45–90 minutes for the full list on a new screen. Big releases: full list on the 3–5 most-used screens only.

**Can an AI assistant run this checklist for me?**
Partly. It can check code for raw hex, missing states, missing `AutomationProperties.Name` and `outline: none`. It cannot judge focus visibility, contrast over real backgrounds or feel — do the keyboard, scale and screen-reader passes yourself.

**What counts as S1 versus S2?**
S1 means someone cannot finish the task or is harmed (keyboard trap, purchase without confirmation, unreadable primary text). S2 means many users struggle or a group is excluded (contrast fails, no error text). Ship with zero of both.

**Do I need to test with real people as a solo dev?**
Yes, even one or two. Ask a friend to do one task ("find yesterday's note and share it") while you watch silently. See [[Beta Testing and Manual QA]].

**Which tools do I install first on Windows?**
Accessibility Insights for Windows (FastPass), Narrator (built in) and TPGi Colour Contrast Analyser. See [[Accessibility Testing for Windows Apps]].

**How do I review a Roblox UI properly?**
Use Studio's Device emulator for phone, tablet and console, plug in a gamepad, check `GetGuiInset` clearance, and test at the smallest phone in landscape. See [[Roblox UI References]] and [[Game UI Types and HUD Design]].

**What do I check first in AI-generated UI?**
Section 13: raw colours, arbitrary spacing, `div` buttons, hover-only actions, missing empty/error states and invented content. These appear in almost every first draft.

**Where are the exact expected behaviours for each control?**
In [[UI Component Behaviour Specs - Inputs and Selection]] and [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — use them as the "expected" column in findings.
**How do I review a screen against "sleek" without being subjective?**
Use section 15: each item is measurable (count colours, radii, sizes, durations). Then compare with one named reference screen and list concrete differences.

**Should visual snapshot tests block merges?**
Yes for the kitchen-sink page and 3–5 key screens, with a small tolerance (≈ 1 % pixel ratio). Review and accept intended changes deliberately.

**What is the minimum review for a Discord bot?**
Every command: response under 3 s (or deferred), ephemeral where private, danger actions confirmed, and errors that say what to do. See section 18.

## Unverified / changes fast
- Roblox reduced-motion property name in the run table is **unverified**; the "automated tools catch about a third" figure is widely quoted but **unverified**.
- "Test with 5 users" attribution not re-checked.
- Tool names (axe, Lighthouse, Accessibility Insights) are stable but features change.
- `deferReply` ephemeral option vs `flags: MessageFlags.Ephemeral` differs across discord.js 14.x minor versions; check current docs.
- Core Web Vitals thresholds (LCP 2.5 s, CLS 0.1, INP 200 ms) as published by web.dev; re-check yearly.

## Real-world references
- [[UI Component Behaviour Specs - Inputs and Selection]] — expected behaviour for every input control under review.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — dialogs, toasts, menus, data grids, empty states.
- [[Screen Blueprints - Common App and Web Screens]] — compare a finished screen against the blueprint's required states.
- [[Dashboard and Settings Screen References]] · [[Desktop and Tray App UI References]] — real screens as a quality bar.
- NN/g, Severity Ratings for Usability Problems — https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/
- WCAG 2.2 — https://www.w3.org/TR/WCAG22/
- WAI-ARIA Authoring Practices Guide — https://www.w3.org/WAI/ARIA/apg/
- GOV.UK Design System (error message and form patterns that pass review) — https://design-system.service.gov.uk/
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — the measurable polish rules behind section 15.
- [[Sleek SaaS and Web App UI References]] · [[Sleek Landing Page and Marketing Site References]] · [[Sleek Desktop App UI References]] · [[Sleek Mobile App UI References]] · [[Sleek Game and Roblox UI References]] — quality bars to compare against.
- [[Discord Bot Dashboard and Website UI References]] — bot dashboards and message designs for section 18.

## Sources
- NN/g – 10 Usability Heuristics: https://www.nngroup.com/articles/ten-usability-heuristics/
- NN/g – Animation duration: https://www.nngroup.com/articles/animation-duration/
- NN/g – Severity ratings for usability problems: https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/
- W3C – What's new in WCAG 2.2: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- Apple HIG – Accessibility: https://developer.apple.com/design/human-interface-guidelines/accessibility
- Apple HIG – Layout: https://developer.apple.com/design/human-interface-guidelines/layout
- Android Developers – Window size classes: https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes
- Microsoft Learn – Typography in Windows (checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography
- Xbox Accessibility Guideline 101: https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101
- Apple HIG – Game controls: https://developer.apple.com/design/human-interface-guidelines/game-controls
- Laws of UX: https://lawsofux.com/
- Deque – axe-core Playwright integration: https://github.com/dequelabs/axe-core-npm/tree/develop/packages/playwright
- Playwright – Visual comparisons (`toHaveScreenshot`): https://playwright.dev/docs/test-snapshots
- web.dev – Web Vitals thresholds: https://web.dev/articles/vitals
- Discord Developer Docs – Receiving and responding to interactions (3-second rule): https://discord.com/developers/docs/interactions/receiving-and-responding

## Related
- [[Accessibility Checklist]] · [[Component State Matrix]] · [[Visual Design Fundamentals]]
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] · [[App Layout Patterns - Dashboards, Settings and Tray Popups]]
- [[Desktop App Release Checklist]] · [[Code Review for a Solo Developer]] · [[Working with AI Coding Assistants]]
- [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Sleek SaaS and Web App UI References]]
