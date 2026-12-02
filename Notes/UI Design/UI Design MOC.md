---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, moc]
source: claude-chat
cssclasses: [sec-uidesign]
type: moc
summary: "Map of the UI Design section: every note with a one-line summary, a start-here order, read paths for building a Windows utility, web/SaaS dashboard, landing page, Discord bot dashboard, mobile app, game HUD/menus or Roblox UI, links to the Sleek UI References, the key numbers, and known gaps."
use-when: ["starting any UI work and wanting to know which note to read", "an AI assistant needs the design rules before building a tool, site, app or game", "looking up a core UI number quickly"]
level: beginner
verified: 2026-11-28
---

# UI Design MOC

Map of content for UI/UX design in apps and games (late 2026). Notes here give concrete, buildable specs: scales, tokens, state matrices, timings, layouts and code. Visual examples live in [[UI References MOC]]; the Windows-specific look in [[Modern Windows Look and Fluent Design]].

> [!summary] TL;DR
> - New to the section? Read **[[What Makes a UI Feel Sleek - Patterns and Recipes]] → Visual Design Fundamentals → Design Tokens Starter Kit → Component State Matrix → UI Review Checklist**.
> - Every note (except this MOC) has a **What great looks like** acceptance checklist, a **Common AI mistakes** table, two worked examples on different project types, and copy-paste code for web, desktop, mobile and game stacks (expanded 2026-12-01).
> - Building something specific? Use the read paths below.
> - Core numbers: text 4.5:1 / UI 3:1, targets 44 pt / 48 dp / 24 px floor, 4/8 spacing, 100 ms feedback / 200–300 ms transitions, game text 26 px console / 18 px PC at 1080p.

## Start here (in order)
0. [[What Makes a UI Feel Sleek - Patterns and Recipes]] (UI References) — the sleek defaults every note here agrees with.
1. [[Visual Design Fundamentals]] — the rules and numbers.
2. [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] — paste the values into your stack.
3. [[Component State Matrix]] — make every control complete.
4. [[App Layout Patterns - Dashboards, Settings and Tray Popups]] or [[Game UI Types and HUD Design]] — whole screens.
5. [[Accessibility Checklist]] and [[UI Review Checklist]] — before shipping.

## All notes

### Foundations
- [[Visual Design Fundamentals]] — hierarchy, 4/8 spacing scale, layout grids, type scales (web, Windows 11, Material 3, iOS), OKLCH ramps and ramp code, contrast pairs, elevation, radius, icons, font stacks and loading, how these numbers map to the sleek defaults, SwiftUI/Compose/Godot/Roblox equivalents, a Roblox shop built from first principles.
- [[Laws of UX]] — Fitts, Hick, Jakob, Miller/Cowan, Doherty, Gestalt, Peak-End, Goal-Gradient and more, turned into build rules per platform (web, Windows, mobile, console, Roblox), formulas on real numbers, a spinner-delay hook, a tray flyout and a Discord bot `/setup` example.
- [[Motion and Micro-interactions]] — NN/g durations, full M3 duration/easing/spring tokens, Windows 11 curves, micro-interaction recipes, reduced motion, CSS/WPF/WinUI/Luau plus Motion (React), CSS `linear()` springs, SwiftUI, Compose and Godot code, and a command-palette motion spec.
- [[Accessibility Checklist]] — WCAG 2.2 AA/AAA numbers, Apple, Windows UIA, XAG and GAG tick-boxes, platform APIs, a CI contrast checker, SwiftUI/Compose/Roblox code, engine screen-reader status, Discord bot rules, legal context (EU, UK, US incl. the 2026 DOJ deadline extension).

### Systems and tokens
- [[Design Systems and Tokens]] — token tiers, naming grammar, DTCG 2025.10 syntax, Figma → Style Dictionary pipeline, cross-stack mapping table (CSS/Tailwind/XAML/SwiftUI/Compose/Godot/Unity/Luau), modes beyond light/dark, a raw-value CI lint, and one token set driving a Discord bot's dashboard and embeds.
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] — contrast-checked OKLCH palette and semantic light/dark roles as CSS variables, Tailwind v4 and v3, DTCG JSON, WinUI 3 and WPF dictionaries, Roblox theme table, a sleek neutral (zinc) preset, size/density tokens, Unity USS, Flutter and Discord outputs.
- [[Component State Matrix]] — default/hover/pressed/focus/selected/disabled/loading/error/empty for buttons, inputs, toggles, lists, cards, tabs, sliders, tooltips, menus, chips, toasts, skeletons and game buttons, with CSS, React/Tailwind, WPF, SwiftUI, Compose, Godot and Luau code, plus Discord component states.
- [[Icon Systems - Building a Custom Icon Set]] — 16/20/24/32 grids and keylines, stroke and optical rules, naming and size tokens, one pipeline to SVG sprite, SVGR components, icon font, WPF/WinUI geometry and Roblox atlas; custom SF Symbols, Compose vectors, engine import settings, Discord emojis, animated icons.

### Patterns and content
- [[Forms and Validation UX]] — form layout numbers, validation timing (reward early, punish late), error wording, password/OTP/licence fields (NIST SP 800-63B-4), control choice table, multi-step, autocomplete table, HTML/Tailwind/WPF/SwiftUI/Compose/Godot/Luau code, a Discord modal application form.
- [[Search UX - Search Boxes, Results and Filters]] — search box spec, instant vs submitted search, autocomplete and the combobox pattern, typo tolerance, results and snippets, facets with counts and URL state, no-results wording, settings and in-page find, engine decision table, React/WinUI/SwiftUI/Compose/Roblox/Discord code.
- [[Notifications, Toasts and Alerts - Designing a Feedback System]] — which surface for which message (inline, toast, banner, dialog, badge, inbox, OS notification), severity colours, toast timing/stacking rules, wording, live regions, notification centre, OS permission UX, game/Roblox notification priorities, React/WinUI/WPF/SwiftUI/Compose/Luau/Discord code.
- [[Loading, Progress and Perceived Performance]] — pattern by wait time (busy control, inline spinner, skeleton, stale-while-revalidate, determinate progress, background job), 300/500 ms anti-flicker rule, optimistic UI with rollback, honest progress, accessible loading, React 19/View Transitions/WinUI/WPF/SwiftUI/Compose/Discord code, a Roblox loading screen.
- [[Data Tables and Data Grid Design]] — table vs grid vs cards, density tokens (32/44/56 px), alignment and number formatting, sort/filter/column UI, selection and bulk bars, inline editing, paging vs virtualisation, responsive strategies, table vs `role=grid` accessibility, leaderboards and logs, React/WPF/SwiftUI/Compose code.
- [[Onboarding and First-Run Experience Design]] — surface ladder (sample data → empty state → tips → checklist → wizard → tour), coach-mark, checklist and wizard specs, permission priming, skip/resume rules, accessible tours, Popover API tour, Driver.js, WinUI TeachingTip, SwiftUI TipKit, Compose tooltips, Roblox tutorial highlight.
- [[Data Visualisation and Chart Design]] — chart choice table, contrast-checked light/dark/Okabe–Ito/Carbon palettes, dark-mode chart spec, KPI delta semantics, sparklines, FPS and temperature gauges, Recharts/ECharts/Chart.js/ScottPlot/LiveCharts2/OxyPlot/Swift Charts/Compose code, game and Roblox charts, Discord chart images.
- [[Illustration and Empty-State Art Direction]] — what each empty/error/offline/locked state needs, art sizes and styles, art-direction spec, copy formula, ghost-preview pattern for sleek SaaS, libraries vs custom vs AI pipeline, motion, CSS/Tailwind/WPF/SwiftUI/Compose/Luau code, Discord empty replies.
- [[Localisation Layout - RTL and Text Expansion]] — expansion by string length and language, RTL mirror/don't-mirror table, CSS logical properties and Tailwind, FlowDirection, script fonts and line heights, SwiftUI/Compose/Flutter/Godot/Unity RTL, `Intl` formatting, ICU messages, Roblox mirroring, pseudo-localisation, a localised Discord bot.

### Platforms, layout and styles
- [[Platform Design Languages]] — Fluent 2 / Windows 11, Material 3 Expressive and Apple Liquid Glass (incl. iOS 27 changes) side by side, control equivalents across five platforms, macOS and Linux conventions, Electron/Tauri per-OS shells, Roblox and Discord conventions, console and Steam Deck notes.
- [[Mobile Layout and Navigation]] — tab bar vs rail vs drawer, window and size classes, thumb zones, targets, safe areas and edge-to-edge (Android 16 opt-out disabled), screen anatomy numbers, sheet vs dialog vs push, dynamic type, haptics, PWA/SwiftUI/Compose/Roblox code.
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] — app shell sizes, a sleek React/Tailwind shell, data-heavy dashboards, Windows-style settings pages (WinUI SettingsCard code), tray flyouts, master-detail, overlay widgets, landing page section rhythm, a Discord bot dashboard modules page.
- [[Dark Mode, Glass and Neon Styles Done Right]] — three dark ladders (neutral, tinted, warm), no-flash theme switching, glass/acrylic/Mica/Liquid Glass recipes and fallbacks, neon palette with contrast, glow CSS/WPF, dark mode per stack, a Discord bot dashboard dark theme.
- [[Navigation and Information Architecture]] — inventory → card sort → labels → tree test, organising schemes, depth/breadth numbers, pattern decision table (sidebar, tabs, rail, hub-and-spoke, palette), settings IA, URLs and deep links, React/WinUI/SwiftUI/Compose/Roblox nav code, invoicing SaaS and pet-simulator examples.
- [[Terminal and TUI Interface Design]] — CLI output hierarchy, stdout/stderr, NO_COLOR and colour depth, semantic ANSI palette for light and dark terminals, symbols with fallbacks, progress and OSC 9;4, prompts, TUI layout and key conventions, Windows and accessibility, Rich/Lip Gloss/Ratatui/Textual/Spectre code.
- [[UI Trends 2025-2026]] — what's current (glass, expressive, bento, bold type, AI/generative UI, command palettes) with verdicts, accessibility costs, an adopt-or-not decision table, a trend → implementation map per stack and a Roblox event hub example.

### Games
- [[Game UI Types and HUD Design]] — diegetic/spatial/meta/non-diegetic, screen zones and safe areas, element sizes at 1080p, HUD visual language and colour roles, contextual visibility timings, genre layouts, off-screen markers (Unity), Godot HUD, performance rules, Luau health bar, a Godot roguelike HUD.
- [[Game Menus Inventory Shop and Onboarding]] — Hodent's pillars, menu and settings structure, two premium menu styles, inventory grid spec (Unity UI Toolkit code), shop tile and purchase dialog, codes, battle pass, index and rebirth screens, transition timings, onboarding timeline, Luau menu stack.
- [[Game Input and Readability]] — controller focus and mapping (incl. Nintendo swap), glyph hot-swap with hysteresis (Luau, Unity, Godot), radial dead zones, rebinding UI spec, touch control sizes, text sizes for TV/PC/Deck/phone, subtitles, a Godot pause/settings menu.
- [[Game Feel and Juice]] — control feel values, juice toolbox, trauma screen shake, hit-stop (Godot, Unity), UI sound spec, haptics per platform, UI juice recipes, intensity tiers, app-grade juice for product apps, Luau shake and coin-fly code, a habit-app completion moment.
- [[UI Sound Design and Haptic Feedback]] — when products should make sounds, a 5–8 earcon palette with durations and contours, specs for sound designers, UI bus mixing and anti-fatigue rules, accessibility and controls, cross-platform haptic vocabulary, Web Audio/Howler/WinUI/SwiftUI/Android/Godot/Roblox code.

### Shipping
- [[UI Review Checklist]] — 5-minute pass, full pre-ship list, Windows/dashboard/game/mobile/landing-page/Discord bot sections, a measurable sleek polish pass, AI-generated UI smells and a self-review prompt, Playwright+axe and Roblox audit scripts, severity scale, worked reviews (notes app, Discord moderation bot).

## If you are building X, read A → B → C

| Building | Read path |
|---|---|
| **Windows tray utility / gaming app** (audio switcher, focus timer, game profiles, hotkeys) | [[Sleek Desktop App UI References]] → [[Platform Design Languages]] → [[Modern Windows Look and Fluent Design]] → [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] → [[App Layout Patterns - Dashboards, Settings and Tray Popups]] → [[Component State Matrix]] → [[Dark Mode, Glass and Neon Styles Done Right]] → [[UI Review Checklist]] (also [[Template - WPF Tray Utility]]) |
| **Security app** (2FA authenticator, file encryptor, password tools) | [[Visual Design Fundamentals]] → [[Component State Matrix]] (inputs, errors) → [[Accessibility Checklist]] → [[Accessibility and UX of Security Apps]] → [[UI Review Checklist]] |
| **Web app / SaaS dashboard** | [[What Makes a UI Feel Sleek - Patterns and Recipes]] → [[Sleek SaaS and Web App UI References]] → [[Visual Design Fundamentals]] → [[Design Systems and Tokens]] → [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] → [[App Layout Patterns - Dashboards, Settings and Tray Popups]] → [[Data Visualisation and Chart Design]] → [[Forms and Validation UX]] → [[Motion and Micro-interactions]] → [[UI Review Checklist]] |
| **Mobile or companion app** | [[Sleek Mobile App UI References]] → [[Mobile Layout and Navigation]] → [[Platform Design Languages]] → [[Component State Matrix]] → [[Accessibility Checklist]] |
| **Game overlay / FPS counter** | [[Dark Mode, Glass and Neon Styles Done Right]] → [[Game UI Types and HUD Design]] → [[Data Visualisation and Chart Design]] (gauges, frametime) → [[Overlays, Widgets and Desktop Skins Build Guide]] |
| **App that will be translated** | [[Localisation Layout - RTL and Text Expansion]] → [[Localisation for Desktop Apps]] → [[Icon Systems - Building a Custom Icon Set]] (mirrored icons) |
| **PC/console game HUD and menus** | [[Sleek Game and Roblox UI References]] → [[Game UI Types and HUD Design]] → [[Game Input and Readability]] → [[Game Menus Inventory Shop and Onboarding]] → [[Game Feel and Juice]] → [[Accessibility Checklist]] |
| **Roblox game UI** (simulator menus, shop, HUD) | [[UI Development]] → [[Game UI Types and HUD Design]] → [[Game Menus Inventory Shop and Onboarding]] → [[Game Feel and Juice]] → [[Mobile Layout and Navigation]] (safe insets) → [[Roblox UI References]] → [[Sleek Game and Roblox UI References]] |
| **Landing page / store page** | [[What Makes a UI Feel Sleek - Patterns and Recipes]] → [[Visual Design Fundamentals]] → [[UI Trends 2025-2026]] → [[App Layout Patterns - Dashboards, Settings and Tray Popups]] (section rhythm) → [[Sleek Landing Page and Marketing Site References]] |
| **Discord bot dashboard + in-Discord UI** | [[Discord Bot Dashboard and Website UI References]] → [[Design Systems and Tokens]] (one token set for dashboard and embeds) → [[App Layout Patterns - Dashboards, Settings and Tray Popups]] (modules page) → [[Dark Mode, Glass and Neon Styles Done Right]] → [[Component State Matrix]] (Discord component states) → [[Forms and Validation UX]] (modals) → [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] |
| **Make an existing UI look premium** | [[What Makes a UI Feel Sleek - Patterns and Recipes]] → [[UI Review Checklist]] (section 15 polish pass) → [[Visual Design Fundamentals]] (reconciliation table) → the matching Sleek References note |
| **AI feature inside an app** | [[UI Trends 2025-2026]] (AI section) → [[UX Patterns for AI Features]] → [[Component State Matrix]] (loading/error) |
| **CLI tool or terminal UI (TUI)** | [[Terminal and TUI App UI References]] → [[Terminal and TUI Interface Design]] → [[CLI Tools Build Guide]] → [[Accessibility Checklist]] |
| **Planning screens, menus and settings for a new product** | [[Navigation and Information Architecture]] → [[Search UX - Search Boxes, Results and Filters]] → [[App Layout Patterns - Dashboards, Settings and Tray Popups]] → [[Screen Blueprints - Common App and Web Screens]] |
| **Feedback and notifications (toasts, banners, inbox, push)** | [[Notifications, Toasts and Alerts - Designing a Feedback System]] → [[Component State Matrix]] → [[Motion and Micro-interactions]] → [[Notification System Backend - Inbox, Preferences and Fan-out]] |
| **Browser extension, AI chat or game launcher UI** | [[Browser Extension UI References]] · [[AI Chat and Assistant Interface References]] · [[Game Launcher, Library and Mod Manager UI References]] → the matching UI Design notes above |
| **Data-heavy admin, logs or leaderboards** | [[Data Tables and Data Grid Design]] → [[Search UX - Search Boxes, Results and Filters]] → [[Loading, Progress and Perceived Performance]] → [[Data Tables, Filters and Dashboards in React]] or [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] |
| **First-run, tours and permission requests** | [[Onboarding and First-Run Experience Design]] → [[Onboarding Patterns That Work]] → [[Illustration and Empty-State Art Direction]] → [[Notifications, Toasts and Alerts - Designing a Feedback System]] |
| **Waiting states (loading screens, uploads, exports, slow commands)** | [[Loading, Progress and Perceived Performance]] → [[Component State Matrix]] → [[Web Performance and Core Web Vitals]] |
| **UI sounds and haptics (apps or games)** | [[UI Sound Design and Haptic Feedback]] → [[Game Feel and Juice]] → [[Audio in Games]] → [[Accessibility Checklist]] |
| **Media player, docs site, online shop or creative editor UI** | [[Media Player and Streaming App UI References]] · [[Documentation Site and Developer Portal UI References]] · [[E-commerce Storefront, Product Page and Checkout UI References]] · [[Creative Tool and Editor UI References]] → the matching UI Design notes above |

## Reference Library pointers
The notes above give the rules; these Reference Library and UI References notes give exact component behaviour, whole-screen blueprints and real repos to copy from. Read the matching one alongside the UI Design note.

| Need | Reference note | Pair with |
|---|---|---|
| Exact behaviour of a button, switch, field, combobox, slider, hotkey recorder or colour picker (states, keyboard map, ARIA role, WPF/WinUI/shadcn equivalents) | [[UI Component Behaviour Specs - Inputs and Selection]] | [[Component State Matrix]], [[Forms and Validation UX]] |
| Exact behaviour of tabs, menus, dialogs, toasts, tooltips, command palette, data grid, empty states, drag and drop | [[UI Component Behaviour Specs - Navigation, Overlays and Data]] | [[Component State Matrix]], [[Motion and Micro-interactions]], [[Illustration and Empty-State Art Direction]] |
| A whole screen: settings with search, onboarding, sign-in/passkeys, licence activation, pricing, dashboard, tray flyout, Roblox main menu/shop/inventory/settings | [[Screen Blueprints - Common App and Web Screens]] | [[App Layout Patterns - Dashboards, Settings and Tray Popups]], [[Game Menus Inventory Shop and Onboarding]] |
| Windows repos to read (PowerToys, Files, EarTrumpet, WPF UI) for tray, settings and theming code | [[Reference Repos - Windows Desktop Apps]] | [[Platform Design Languages]], [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] |
| Web repos (shadcn/ui, Excalidraw, Cal.diy, Umami) for component and token structure | [[Reference Repos - Websites and Web Apps]] | [[Design Systems and Tokens]], [[Data Visualisation and Chart Design]] |
| Roblox UI libraries (Fusion, React-Lua, Vide, Iris) | [[Reference Repos - Roblox and Luau]] | [[Game UI Types and HUD Design]], [[Game Feel and Juice]] |
| Primary standards behind the numbers (WCAG 2.2, WAI-ARIA, Unicode) | [[Standards, RFCs and Specs Every App Developer Meets]] · [[Official Documentation Directory]] | [[Accessibility Checklist]], [[Localisation Layout - RTL and Text Expansion]] |
| Sleek, premium-looking references with images and specs (the quality bar) | [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Sleek SaaS and Web App UI References]] · [[Sleek Landing Page and Marketing Site References]] · [[Sleek Desktop App UI References]] · [[Sleek Mobile App UI References]] · [[Sleek Game and Roblox UI References]] · [[Discord Bot Dashboard and Website UI References]] | Every note in this section links the matching one |
| Written specs of real screens to imitate | [[Desktop and Tray App UI References]] · [[Dashboard and Settings Screen References]] · [[Web and SaaS UI References]] · [[Mobile App UI References]] · [[Game HUD References]] · [[Game Menus Shops and Inventory References]] · [[Mobile Game UI References]] · [[Roblox UI References]] · [[UI Inspiration Galleries]] | The matching UI Design note above |

Map of the whole library: [[Reference Library MOC]] · [[UI References MOC]].

Every UI Design note (except this MOC) now ends with the same three parts: a **Worked example** on a realistic screen (tray flyouts for an audio switcher or focus timer, sign-in screens and lists for notes, recipe and invoicing apps, a habit-tracker PWA, a Godot playtest panel, the Roblox shop, a landing page), an **FAQ**, and **Real-world references** linking the notes above plus primary sources (Fluent 2, Material 3, Apple HIG, WAI-ARIA APG, GOV.UK Design System).

## Quick numbers
| Thing | Value |
|---|---|
| Text contrast | 4.5:1 (large text 3:1), AAA 7:1 |
| UI component / focus contrast | 3:1 |
| Touch target | 44 pt iOS / 48 dp Android / 24 px WCAG minimum; desktop ~32 px |
| Spacing base | 8 pt (4 pt half-step) |
| Body text | 16 px web / 14 px Windows / 17 pt iOS / 14 sp M3 body-medium |
| Line height | 1.4–1.6 body, 1.1–1.25 headings |
| Console game text | 26 px at 1080p (PC 18 px) |
| Feedback animation | about 100 ms |
| Modal/sheet animation | 200–300 ms |
| Windows 11 entrance curve | `cubic-bezier(0, 0, 0, 1)`, 167/250/333 ms |
| M3 standard easing | `cubic-bezier(0.2, 0, 0, 1)` |
| Response threshold | under 400 ms |
| Flashing limit | 3 per second |
| Windows radius | 4 px controls, 8 px overlays |
| Sleek defaults (web/SaaS) | Sidebar 240 px, top bar 48 px, body 14 px app / 16–18 px marketing, radii 6–8 / 8–12 / 12–16, 1 px borders at 6–10 %, shadows only on floating layers |
| Sleek motion | Hover 100–150 ms, menus 150–200 ms, dialogs 200–250 ms, page ≤ 350 ms |
| Sleek dark ladder (neutral) | `#0A0A0A` → `#141414` → `#1C1C1C`, border `#262626`, text `#EDEDED`, muted `#8F8F8F` |
| Light primary / dark primary (kit) | `#3654CF` with white (6.3:1) / `#99B5FE` with `#0A0D13` (9.6:1) |

## Related sections
- [[UI References MOC]] — screenshots and galleries by category; start with [[What Makes a UI Feel Sleek - Patterns and Recipes]]
- [[Modern Windows Look and Fluent Design]] · [[Desktop Starter Template]] — Windows implementation
- [[UI Patterns That Keep Users]] · [[Delight and Polish Details]] · [[Feature Ideas Bank]] — product patterns
- [[Colour & Palette Tools]] · [[Fonts & Typography]] · [[Icon Libraries]] · [[Design & Prototyping Tools]] — tools
- [[Game UI Implementation in Engines]] · [[UI Development]] — engine implementation
- [[App Building Hub]] · [[Note Standard - AI Reference Format]]

## Remaining gaps
- **2026-12-01 expansion:** all 22 notes gained an acceptance checklist ("What great looks like"), a "Common AI mistakes" table, a second worked example on a different project type (Discord bot, Roblox, mobile, Godot/Unity, Electron/Tauri), more stacks in code (SwiftUI, Compose, Godot, Unity, React/Tailwind), FAQ entries and links to the Sleek UI References. Facts re-checked that day: `prefers-reduced-transparency` (Chromium only), scroll-driven animations (Baseline with Firefox 159 per web.dev), Android 16 edge-to-edge opt-out disabled, US DOJ Title II deadlines moved to 2027-04-26 / 2028-04-26, NIST SP 800-63B-4 password lengths (15 single-factor / 8 with MFA; SHALL wording to confirm), plus recomputed contrast values (violet Robux button: white text fails, dark text passes).
- The five gaps listed on 2026-11-27 (icon systems, data visualisation, forms, empty-state art, localisation layout) were filled on 2026-11-28.
- **2026-12-01 new notes:** [[Navigation and Information Architecture]], [[Search UX - Search Boxes, Results and Filters]], [[Notifications, Toasts and Alerts - Designing a Feedback System]] (fills the toast/notification gap) and [[Terminal and TUI Interface Design]]. New unverified items: SwiftUI `TabSection`/`.sidebarAdaptable` and Compose `NavigationSuiteScaffold`/`SearchBar` signatures, Compose snackbar durations, Sonner defaults, Roblox Experience Notifications limits, Bubble Tea/Lip Gloss v2 API names, OSC 9;4 support beyond Windows Terminal, `<search>` element support.
- **2026-12-01 (second batch):** the three gaps listed here were filled — [[Data Tables and Data Grid Design]], [[UI Sound Design and Haptic Feedback]] and [[Onboarding and First-Run Experience Design]] — plus [[Loading, Progress and Perceived Performance]]. New unverified items: WinUI taskbar-progress helper, Discord defer limits, `PullToRefreshBox`, SwiftUI `Table` on compact widths, TipKit/Compose tooltip signatures, CSS anchor positioning status, web `navigator.vibrate` on iOS, Android haptic constant API levels, WinUI `ElementSoundPlayer` defaults.
- Possible next notes: responsive web layout and container queries, modals/drawers/popovers as a design decision, typography deep dive (variable fonts, fluid type).
- 2026-11-28 expansion: every note gained a Worked example, FAQ and Real-world references; WCAG 3.0 re-checked (still a W3C Working Draft, latest dated 2026-09-10 — see [[Accessibility Checklist]]). New unverified items added in the worked examples are listed in each note's "Unverified" section (Style Dictionary custom XAML format, ScottPlot styling calls, WinUI Composition glow, Roblox top-bar height, Segoe Fluent Icons code points).
- **New unverified items (2026-12-01):** Roblox `GuiService.ReducedMotionEnabled` name, SwiftUI `glassEffect` API names, Unity 6 / Godot 4.5 screen-reader coverage, Discord Components V2 modal and Premium button details, Electron `backgroundMaterial`, Community Toolkit SettingsControls namespaces, Compose autofill `ContentType`, chartjs-node-canvas status.
- **Unverified items to re-check by 2027-05:** iOS 27 HIG text for Liquid Glass, M3 Expressive library status, WCAG 3.0 status, Steam Deck font guidance, Roblox `GuiService` accessibility properties; plus from the new notes: LiveCharts2 WPF package status, WinUI 3 input validation, Roblox RTL layout support, illustration library licences, Windows pseudo-locale names.
