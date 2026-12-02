---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, teardown, productivity]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Side-by-side teardowns of 13 productivity apps and launchers (Raycast, Alfred, Flow Launcher, PowerToys Command Palette, Everything, Notion, Obsidian, Linear, Arc/Dia, Zen, Things 3, Todoist, Superhuman): hooks, UI specs, stack, prices and what to copy."
use-when: ["building a launcher, command palette or keyboard-first tool", "designing a notes, tasks or issue-tracker app", "choosing a free vs paid line for a productivity app", "copying a theme generator or keyboard onboarding", "comparing speed and lock-in strategies"]
level: intermediate
stack: [windows, macos, wpf, webview2, electron, react]
---

# Productivity and Launcher Teardowns

> [!summary] TL;DR
> - The shared spine of every loved power-user tool is **global hotkey → command palette → per-item actions → profiles/themes**. Raycast, Alfred, Flow Launcher, PowerToys Command Palette, Linear, Obsidian, Arc, Zen and Superhuman all have it.
> - **Speed is the feature people name first** (Superhuman, Everything, Linear). **Slowness is the top complaint** when an app loses it (Notion).
> - **Gate limits, not features:** Raycast keeps 3 months of clipboard free, Todoist caps projects and history, Linear caps issues at 250, Notion meters AI credits.
> - **Onboarding that ends in real work** (Linear's blinking cursor, Things' tip project, Raycast's hotkey picker) beats product tours.
> - Money models that work here: freemium with limits (Raycast, Todoist, Linear), free app + paid cloud (Obsidian), one-time per platform (Things, Alfred), premium subscription with white-glove setup (Superhuman).
> - For a Windows solo dev, **integrate rather than rebuild**: use Everything's SDK for file search, a JSON-RPC plugin protocol like Flow Launcher, and Fluent motion tokens.

## Use this note when
- You are building a launcher, command palette, tray tool, notes app, task app or anything keyboard-first.
- You need real numbers (prices, onboarding steps, memory use, theme variables) to compare against.
- You want a proven free/paid split for a productivity tool.
- **Read instead:** [[Raycast and PowerToys Command Palette Extensions]] to *write an extension* for these launchers; [[UI Patterns That Keep Users]] for the command-window spec; [[Feature Ideas Bank]] section 1 for build notes; [[AI App Teardowns]] for Cursor, ChatGPT and Claude.

**How to read each block.** Every app uses the same order: What it is · Who uses it · Business model & price (2026-11) · Core loop · Hook features (with the psychology) · Onboarding · UI look · Tech stack · What users say · What to steal · What to avoid. The core loop follows Nir Eyal's *Hooked* model: trigger → action → reward → investment (investment = what the user puts in that makes the next loop better). Psychology terms link to [[Player Motivation Models]], [[Laws of UX]] and [[Retention Mechanics That Work]].

**Marks.** (v) = verified on the vendor's own page on 2026-11-27 or earlier the same day. (gk) = general knowledge of the app, not confirmed on a fetched page. (3p) = third-party source only. **unverified** = could not be confirmed. Effort: S = a day or two, M = about a week, L = several weeks or needs a backend (my estimates for a solo developer). Prices were checked in Black Friday week; sale prices are flagged.

---

## Comparison table

| App | Category | Price (2026-11) | Top hook | Main psychology | Lock-in source | Biggest complaint |
|---|---|---|---|---|---|---|
| Raycast | Launcher | Free; Pro $10/mo or $96/yr (v) | Extensions + clipboard history on one hotkey | Habit via muscle memory; investment | Extensions, aliases, snippets | AI price; Windows file search (3p) |
| Alfred | Launcher (Mac) | Free; Powerpack one-time (price **unverified**) | Workflows | IKEA effect (users build it) | Workflows | Mac only; dated look (gk) |
| Flow Launcher | Launcher (Win) | Free, open source (v) | Plugin store + Everything search | Speed; collection | Plugins, themes | Setup for plugins (gk) |
| PowerToys Command Palette | Launcher (Win) | Free, open source (v) | Prefix modes + quick-access shelf | Hick's law (fewer choices) | Pins, Dock | Young product (gk) |
| Everything | File search (Win) | Freeware (v) | Results as you type | Doherty threshold (<400 ms) | Becomes a backend for others | Plain UI (gk) |
| Notion | Workspace | Free; Plus £8.50/seat/mo on the UK page (v, earlier; other regions differ) | Databases + templates | IKEA effect; social proof | Your "life OS" lives there | Speed (v, Capterra) |
| Obsidian | Notes | Free; Sync $4/mo yearly (v) | Local files + plugins + graph | Ownership/autonomy | Links, plugins (files stay portable) | Learning curve (v) |
| Linear | Issue tracker | Free (250 issues); Basic $10/user/mo (v) | Speed + keyboard | Competence/mastery | Team workflows | Not researched |
| Arc / Dia | Browser | Free; Dia Pro $20/mo (**unverified**) | Spaces with colour | Identity; orientation | Spaces, Boosts, Skills | Arc in maintenance mode (gk) |
| Zen | Browser | Free, open source (v) | Workspaces + compact mode | Autonomy; calm | Workspaces, mods | Young, small team (gk) |
| Things 3 | Tasks (Apple) | Mac ~$49.99 one-time ($34.99 on sale) (v) | Today/This Evening + Magic Plus | Delight; goal-gradient | Areas, projects | Areas vs Projects confusing (v) |
| Todoist | Tasks | Free; Pro $5/mo yearly (v) | Quick Add + Karma | Loss aversion (streaks) | Projects, history | Not re-researched |
| Superhuman | Email | $25/member/mo annual (v) | Speed + Split Inbox | Mastery; identity | Shortcut muscle memory | Price (gk) |

---

## Raycast (macOS, Windows, iOS)

**What it is.** A keyboard launcher that replaces Spotlight or the Start menu, then grows into a hub for clipboard history, snippets, window management, AI chat and an extensions store.

**Who uses it.** Developers, designers and "power users" who live on the keyboard; teams who share snippets and quicklinks. Windows users since the 2026 2.0 release.

**Business model & price (2026-11, raycast.com/pricing — v):**

| Plan | Monthly | Yearly | AI credits/month |
|---|---|---|---|
| Free | $0 | $0 | none |
| Pro | $10 | $96 | 500 |
| Plus | $20 | $192 | 3,000 |
| Max | $50 | $480 | 7,500 |
| Teams Pro / Plus / Max | $15 / $25 / $65 per user | $144 / $240 / $624 | 500 / 3,000 / 7,500 |

Free keeps **3 months** of clipboard history; Pro makes it unlimited and adds Cloud Sync, custom themes, dictation, translator, custom window-management commands, MCP and bring-your-own-key. Advanced AI models are in Plus/Max, not Pro. Students get 50% off Pro. Trial length is not stated. This replaces the older "$8/month Pro" figure. Windows reached 2.0 out of beta on 25 Aug 2026 (Raycast changelog — v).

**Core loop.** *Trigger:* you need an app, a file or a past clipboard item (internal trigger: "where was that?") → *Action:* hotkey, type 2–3 letters, Enter → *Reward:* instant result; sometimes an extension does the whole job (variable reward) → *Investment:* aliases, hotkeys, snippets, installed extensions and a clipboard history that gets more valuable every day.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Extensions Store (Linear, Spotify, Notion, Slack, Zoom…) — act on tools "without opening them" | Every extension is one more reason the hotkey is muscle memory | Investment / switching cost; habit through repetition |
| Clipboard history, Snippets (keyword expansion), Quicklinks | Daily utility hit dozens of times; small wins compound | Habit loop with a high-frequency trigger |
| Hotkeys and aliases per command | Your Raycast becomes uniquely yours | IKEA effect; endowment effect |
| Quick AI on one hotkey + AI chat + AI Extensions using your tools | Novelty and a reason to upgrade | Variable reward; curiosity |
| Raycast Notes | Capture without a context switch | Zeigarnik effect (offload open loops) |
| Free tier limited by *time* (3 months of clipboard) | Users feel the value before they hit the cap | Loss aversion at the limit |

**Onboarding (manual + third-party walkthroughs).**
1. "Begin setup" welcome screen.
2. Toggle which built-in extensions are on (clipboard, snippets, window management…).
3. Pick the global hotkey. Default on macOS is ⌥Space; the manual suggests taking ⌘Space from Spotlight so there is only one launcher to learn.
4. Optional email sign-up, then "Launch Raycast".
5. Permissions (Accessibility, Calendar, Full Disk Access…) are asked only when a feature first needs them.
The Windows manual describes the same short flow ending at the hotkey choice. Activation = first command run from the hotkey, under a minute (gk).

**UI look.**
- *Layout (v, "fresh look and feel" post):* enlarged search field set apart from results; bigger leading icons in rows; an **action bar at the bottom** with the current command title and toasts on the left and context actions with their shortcuts on the right; full action list on **⌘K / Ctrl+K**; optional **Compact Mode** that hides everything but search + results. A v0.66 changelog added an "Interface Size" setting that scales every window.
- *Colours:* neutral dark/light chrome with extension icons carrying the colour; brand red-orange keycap app icon (exact hex **unverified**). Custom themes are Pro.
- *Type:* system font (SF Pro on Mac, Segoe UI Variable on Windows — gk).
- *Motion:* near-instant open; translucency/acrylic blur on Windows (v for acrylic, from the Windows post). Exact window pixel size was not published — measure it if you need to match it (**unverified**).

**Tech stack (v, Raycast's technical deep dive).** Raycast 2.0 is a native shell around a system WebView — Swift/AppKit + WKWebView on macOS, **C#/.NET 8/WPF + WebView2 on Windows** — with one shared React/TypeScript frontend, a long-lived Node backend (database, extension runtime) and a Rust core (data layer, sync schema, a custom file indexer that reads the NTFS Master File Table directly on Windows). Beta memory: about 350–450 MB versus 200–300 MB for the old native v1 — the price of the shared web UI. Extensions are React + TypeScript with the `@raycast/api` package (gk).

**What users say (Product Hunt, G2 — small samples).** Praise for extensions, snippets, clipboard history, notes and AI "replacing several small utilities". Complaints: AI pricing feels steep; on Windows, file/folder search and uninstall behaviour drew criticism; setup friction with remote MCP servers. The web-UI memory increase is a likely future complaint (my inference).

**What to steal**
- **Gate limits, not features** — free clipboard history for 3 months, unlimited + synced on Pro.
- Launcher core (hotkey, fuzzy search, actions panel) — **M**. Windows: C#/.NET 8 + WPF or WinUI 3, `RegisterHotKey` for the global hotkey, a borderless topmost window that hides on deactivate. A scored subsequence matcher is enough below ~50k items.
- File search — don't write an indexer first; query Everything's SDK/IPC or Windows Search, as Flow Launcher does (**S**).
- Extension store — **L**; start with a folder of JSON/script "commands" users can drop in, add a gallery later.
- Clipboard history — **S–M**: `AddClipboardFormatListener`, store text + images in SQLite with a size cap; skip anything flagged with the `ExcludeClipboardContentFromMonitorProcessing` format (password managers set it).

**What to avoid.** Memory bloat from a web UI on a tool that should feel weightless; AI tiers so layered (Pro/Plus/Max) that users can't tell what they get; asking for every permission at first launch.

---

## Alfred (macOS)

**What it is.** The long-running Mac launcher (Alfred 5 — gk) with clipboard history, snippets and **Workflows**: visual node graphs that chain hotkeys, keywords, scripts and actions.

**Who uses it.** Long-time Mac power users, scripters and people who prefer a one-time licence to a subscription.

**Business model & price (2026-11).** Core app free; the **Powerpack** is a one-time licence for a major version, with a lifetime "Mega Supporter" option that includes future versions. Alfred sells in GBP; typical prices are about £34 single and £59 Mega Supporter, converted at checkout elsewhere (gk — **unverified**, page not fetched).

**Core loop.** *Trigger:* any repeated job (rename files, open a project, search a site) → *Action:* keyword or hotkey → *Reward:* the job runs in one step → *Investment:* every workflow you build or install.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Workflows editor (nodes for triggers, inputs, actions, outputs) | Users build their own tools | IKEA effect; competence |
| Workflow gallery and community sharing (`.alfredworkflow` files — gk) | Free content you didn't make | Social proof; collection |
| One-time Powerpack | No subscription fatigue | Fairness / trust |
| Clipboard history, snippets, file actions | Daily small wins | Habit |

**Onboarding (gk).** Short welcome with hotkey choice (⌥Space default); Powerpack features are visible but locked, with a clear "Buy Powerpack" path in Preferences.

**UI look (gk).** Single search bar with result rows; theme editor with many community themes; Preferences is a classic multi-tab Mac window. Neutral, slightly dated look.

**Tech stack (gk).** Native Objective-C/Swift app; workflows run scripts in any language (bash, Python, AppleScript, JavaScript for Automation).

**What to steal.** A **visual workflow builder** is L, but a **"workflow = file you can share"** format is S and lets a community form. One-time licence per major version suits a mature utility.

**What to avoid.** A purely Mac-native codebase blocked Alfred from following Raycast to Windows; plan cross-platform early if you want both markets (inference).

---

## Flow Launcher (Windows, open source)

**What it is.** A free Alfred/Raycast-style launcher for Windows with a plugin store.

**Who uses it.** Windows power users who want Raycast-like speed for free; plugin writers in C#, Python and JS.

**Business model & price (2026-11).** Free, open source, sponsorship (v, flowlauncher.com).

**Core loop.** Same as Raycast; investment is installed plugins, custom hotkeys and themes.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Alt+Space hotkey to search apps, files (via Everything or Windows Search), web, bookmarks | Speed | Doherty threshold; habit |
| Plugin Store; plugins in C#, F#, Python, JS, TS | Community grows the catalogue | Collection; social proof |
| Themes, animation and sound options, build-your-own | Looks like *your* launcher | Identity; autonomy |
| Shell commands incl. run as admin; calculator; system commands | Replaces several small tools | Consolidation value |

**Onboarding (gk).** Installs with a short welcome; Alt+Space works immediately; the Plugin Store is one settings tab away.

**UI look.** Single search bar overlay with a result list; theme-able with many community themes; Fluent-ish dark default (gk).

**Tech stack (gk).** C#/.NET + WPF; fork lineage from Wox; plugins in other languages talk **JSON-RPC over stdio**.

**What to steal.** Multi-language plugins via **JSON-RPC over stdio** (**M**) — the app launches the plugin process, sends `query` messages, receives result lists; language-agnostic and crash-isolated. **Integrate with the tool users already trust** (Everything for files) instead of rebuilding it.

**What to avoid.** Plugins that silently break between releases; publish a versioned plugin API and a `min_app_version` field.

---

## PowerToys Command Palette and the PowerToys suite (Windows)

**What it is.** Microsoft's free power-user suite (FancyZones, PowerRename, Color Picker, Text Extractor OCR, Always on Top, Keyboard Manager, Peek, Advanced Paste, Workspaces, ZoomIt and more — gk) plus **Command Palette**, the extensible launcher that succeeds PowerToys Run (Win+Alt+Space — v).

**Who uses it.** Windows enthusiasts, IT admins, developers. It ships through GitHub, WinGet and the Microsoft Store (gk).

**Business model & price (2026-11).** Free, MIT-licensed open source (gk for licence); funded by Microsoft as a Windows retention tool.

**Core loop.** *Trigger:* need to run, find or calculate something → *Action:* Win+Alt+Space, type or use a prefix → *Reward:* result in one keystroke; the shelf has your pins before you type → *Investment:* pins, Dock layout, bookmarks with placeholders, extensions.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Prefix commands: `>` run, `??` web search, `$` Windows Settings, `=` calculator, `file ` search (v) | Prefixes are learnable shortcuts | Hick's law (narrow the choice set) |
| Home page with **Pin to Home**, recent items, **quick access shelf** in compact mode (Alt+1…9) (v) | Your top commands one keystroke away | Fitts's law; recognition over recall |
| **Dock** — persistent edge toolbar with pinned commands and live CPU, RAM, GPU, network, disk, battery bands (v) | Ambient value without opening anything | Mere-exposure effect |
| **Bookmarks with `{query}` placeholders** prompted inline (v) | Power users build mini-tools | IKEA effect |
| Extension Gallery built in; WinGet search; Copilot key can open it; pending Windows Update surfaced (v) | Ecosystem + OS integration | Default effect (it's already there) |

**Onboarding (gk).** Installed as one PowerToys module; a welcome page in PowerToys Settings with a short animation per tool ("OOBE" pages); Command Palette works right away with sensible defaults.

**UI look (v, Microsoft Learn).**
- *Layout:* "How Command Palette opens" can be set to **Compact search box**, which expands only when results need room; Down/Tab expands it. The **quick access shelf** shows pinned then recent commands under the compact box and hides when results expand; Alt+1…9 runs a shelf item, Alt+Shift+1…9 selects without running; drag to reorder or onto "Pin to home"/"Remove from quick access". An empty shelf shows a **tip explaining how to pin** — a model empty state. Each monitor gets its own Dock, pinned or auto-hidden until you hover the edge.
- *Colours:* follows Windows theme; themes, backdrop effects (Mica/acrylic), background images, custom colours (v).
- *Type:* Segoe UI Variable (gk).
- *Motion:* Fluent defaults; Ctrl+K context menu, Ctrl+Shift+Enter run as admin (for supported .exe/.bat/.cmd/.msc/.cpl results), right-click → "Copy command link" (v).

**Tech stack (gk).** C#/.NET + WinUI 3; extensions are WinRT/COM out-of-process components with a C# template and published through WinGet or the Store. See [[Raycast and PowerToys Command Palette Extensions]].

**What to steal.** **Compact mode + quick-access shelf** — **S–M** in WPF/WinUI: two window heights (search-only ~56 px vs expanded), animate height over ~167 ms with Fluent's decelerate curve. **Empty states that teach the next step.** A **suite with one settings app** lets each small tool share hotkeys, theming and updates.

**What to avoid.** Hotkey collisions between modules; PowerToys ships a conflict detector for a reason (gk). Too many modules on by default also costs RAM — default to off for niche tools.

---

## Everything (voidtools)

**What it is.** Instant filename search for Windows.

**Who uses it.** Almost every Windows power user; other launchers (Flow Launcher, Command Palette extensions) as a backend.

**Business model & price (2026-11).** Freeware, donation-supported. The FAQ does not address commercial use (**unverified**). Current builds: 1.4.1 stable, 1.5 beta (v).

**Core loop.** *Trigger:* "where is that file?" → *Action:* type part of the name → *Reward:* results before you finish typing → *Investment:* none needed — speed alone keeps it installed.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Results as you type across the whole disk | Speed so extreme it becomes habit | Doherty threshold |
| Real-time updates via the NTFS USN Journal | Results are always right, even for changes while it was off | Trust / reliability |
| Tiny footprint, portable/Lite builds | No reason to uninstall | Low cost of ownership |
| SDK/IPC used by other launchers | Ecosystem lock-in | Network effect |

**Numbers (voidtools FAQ — v).** A fresh Windows 11 install (~250,000 files) indexes in about **5 seconds** using about **35 MB RAM**; 1,000,000 files take about **1 minute** and about **100 MB RAM**. Only file and folder names are indexed.

**Onboarding.** Installer asks whether to run as a service (for non-admin indexing) — then the window opens already populated (gk).

**UI look.** Plain Win32 window: search box, columns (Name, Path, Size, Date Modified). No decoration — speed *is* the UI.

**Tech stack (gk).** Native C/Win32; reads the NTFS Master File Table and USN Journal (needs admin or the service).

**What to steal.** **Do one thing absurdly fast and publish the numbers** (index time, RAM) on your site — they are marketing. Reading the MFT yourself is **L** (admin rights or a service); call Everything's SDK if installed and fall back to Windows Search.

**What to avoid.** Nothing big; its weakness is discoverability — new users don't know search syntax. A one-line syntax hint in the empty state would help (inference).

---

## Notion

**What it is.** A blocks-based workspace for notes, docs, databases and wikis that you shape into your own system.

**Who uses it.** Students, creators, startups and teams; template sellers.

**Business model & price (2026-11).** Free; Plus £8.50/seat/month; Business £16.50 (UK pricing page — US and EU pages show local prices) with 1,500 Standard + 500 Select AI credits per seat per month; Enterprise custom (notion.com/pricing, fetched during earlier research — v). Marketplace fees on paid templates are about 10% per third-party sources (**unverified**); Notion is merchant of record for template sales (v, help page).

**Core loop.** *Trigger:* a task, meeting or idea → *Action:* open a page, type `/` → *Reward:* a tidy, good-looking page fast; sharing gets comments → *Investment:* databases, relations and templates that become your personal operating system.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Templates + Template Marketplace (creators sell) | Fast start and a creator economy that markets Notion for free | Social proof; reciprocity |
| Databases with many views (table, board, calendar…) | Your system is modelled inside it | IKEA effect; sunk cost |
| Slash `/` command to insert any block | Speed + discoverability without menus | Recognition over recall |
| Notion AI (credits on Business) and Agents | AI works over pages you already have | Novelty; convenience |
| Public pages and team sharing | Every shared page is an ad | Viral loop |
| Offline mode (Aug 2025) — mark pages available offline per device | Closes the gap with local-first rivals | Trust |

**Onboarding (gk).** Sign up → "what will you use Notion for?" (personal / team / school) → workspace with starter pages and a "Getting Started" checklist page you tick inside the product. Learning the product and using it are the same act.

**UI look.** White (or dark) page, lots of whitespace, page font choice (default / serif / mono), emoji + cover image per page (identity), left sidebar tree. The `/` menu and drag handles (⋮⋮) on hover are signatures (gk). Typography is a system sans stack in the app (gk). Motion is minimal: quick fades on menus.

**Tech stack (gk).** Web app (React) wrapped in Electron for desktop; server-backed block storage; local cache for offline pages.

**What users say (Capterra).** Negative reviews are dominated by **speed** — slow loading and lag on large pages and heavy databases. Offline mode was welcomed but reviewers call it a workaround: pages are pre-selected per device, and some report sync conflicts and duplicated entries. Mobile on slow connections is a common gripe.

**What to steal.** A **template gallery** where users publish and share setups (**M**: JSON templates + preview images; no backend until you add publishing). The **in-product checklist page** (**S**). A block editor is **L** — use TipTap/ProseMirror or Lexical.

**What to avoid.** **Speed complaints follow server-dependent, Electron-heavy designs** — local-first desktop utilities can win on speed alone. Don't let AI credits become a confusing second currency.

---

## Obsidian

**What it is.** Local-first Markdown notes with links, graph view and a huge plugin and theme community. (This vault runs in it.)

**Who uses it.** Researchers, writers, developers, "second brain" fans and privacy-minded users.

**Business model & price (2026-11, obsidian.md/pricing — v).** Core app free without limits. Sync $4/user/month yearly ($5 monthly), end-to-end encrypted with version history; Publish $8/site/month yearly; Catalyst $25 one-time supporter badge; Commercial licence $50/user/year (optional).

**Core loop.** *Trigger:* a thought or something to remember → *Action:* new note, type `[[` → *Reward:* the link resolves, backlinks appear, the graph grows → *Investment:* every note and link raises the vault's value; plugins and CSS snippets raise switching cost (though files stay portable).

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Notes are plain local files, no telemetry | Users stay because they *can* leave | Autonomy (Self-Determination Theory); trust |
| Community plugins and themes | Every vault is unique | IKEA effect; collection |
| `[[Wikilinks]]`, backlinks, graph view | Seeing knowledge connect is delightful | Variable reward; endowed progress |
| Command palette (Ctrl/Cmd+P) | Every plugin command reachable by typing | Competence |
| Catalyst badge ($25 one-time) | Supporters get badges and early access | Identity; reciprocity |

**Onboarding (gk).** "Create new vault" or "Open folder as vault" → a sample Welcome note → nothing else. No account, no tour; community plugins stay off ("Restricted mode") until you turn them on — trust-first, but it explains the learning-curve complaints.

**UI look.** Dark by default (`#1e1e1e`-ish background — gk), purple accent (`#7c3aed`-family — gk, **unverified**), panes and tabs, left file tree, right backlinks/outline panel, command palette overlay. Interface font is the system UI font; editor font configurable. Theme-able with CSS variables and snippets.

**Tech stack (gk).** Electron + TypeScript; CodeMirror 6 editor; plugins are TypeScript against the public Obsidian API; mobile via Capacitor.

**What users say (Capterra, G2, DEV).** Praise for ownership, speed and the plugin ecosystem. Complaints: a real **learning curve** (one reviewer needed weeks to understand folders vs tags); core-feeling features (queries, kanban, tables) live in community plugins that **break on updates**; mobile lags desktop; no real-time collaboration. Users who sync with Dropbox/iCloud/Git get plugin errors when `.obsidian` config syncs to a phone.

**What to steal.** **Free app + paid sync/publish** — make the local app free and charge for what costs you money (cloud). Ship local-first with export/import (**S**); sell sync only once you can support it (sync done right is **L**: E2E encryption, conflict handling, version history).

**What to avoid.** Making core features depend on fragile third-party plugins — ship the 3–4 most-installed plugin features yourself (Obsidian later shipped Bases for this reason — gk).

---

## Linear

**What it is.** An issue tracker built for speed, opinionated workflows and keyboard-first use.

**Who uses it.** Startup and scale-up product/engineering teams.

**Business model & price (2026-11, linear.app/pricing — v).** Free — 250 issues, 2 teams, unlimited members, 10 MB uploads. Basic $10 and Business $16 per user/month (annual billing; monthly rates not shown). Enterprise custom, annual only. (The pricing page contained an instruction addressed to AI agents; it was ignored.)

**Core loop.** *Trigger:* a bug, a request, a teammate mention → *Action:* press C, type, Enter → *Reward:* done in seconds; the inbox shows a teammate's face; closing issues feels crisp → *Investment:* workflows, cycles, labels, team history.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Command menu (Cmd/Ctrl+K) and single-key shortcuts | Feels faster than every alternative | Competence / mastery; flow |
| Themes from 3 variables (base, accent, contrast) in LCH | Personal themes that never look broken; high contrast for free | Autonomy |
| Display modes (list, board, timeline, split, fullscreen) | Same data, your lens | Autonomy |
| Inbox grouped by type with teammates' faces | Notifications feel like people | Relatedness |
| Cycles and project updates (gk) | Team rhythm → weekly habit | Commitment and consistency |
| Linear Agent as the default home in 2026 ("Ask Linear…", Skills, recent chats) | AI is the front door, not a side panel | Novelty; convenience (Candu teardown — 3p) |

**Onboarding (Candu and uxdesign.cc teardowns — 3p).** About **seven quick screens in about a minute**, no product tour, no progress bar, no tooltips. Google sign-in → create workspace (auto-join for your email domain) → choose a theme → a **keyboard-shortcut lesson** with big keycap visuals (C = create issue, Cmd+K = command menu, X = select, M = assign to me) → you land on a **blinking cursor in your first issue**. No "what's your role?" questions. Activation = first issue created and resolved in that session.

**UI look (2024 redesign post — v).** Reduced visual noise; tighter alignment of sidebar labels, icons and buttons; denser navigation; neutral "timeless" palette with chrome blue limited; text and neutral icons darker in light mode and lighter in dark mode; **Inter Display** for headings, **Inter** for body. Theme generation moved from HSL to **LCH**, cutting each theme from **98 variables to 3**; a contrast slider produces high-contrast themes (the post compares contrast 30 and 100). Brand indigo is roughly `#5E6AD2` (gk — **unverified**). Motion is fast and subtle (gk).

**Tech stack (gk).** React + TypeScript web app with a local-first sync engine (IndexedDB cache, real-time sync), wrapped in Electron for desktop.

**Process worth copying (v).** The redesign took about six weeks with three product designers, shipped behind a feature flag with an internal toggle, then private beta, then a **daily percentage rollout** before GA.

**What users say.** Not researched for this pass (**unverified**). Its reputation for speed is general knowledge.

**What to steal.** The **3-variable theme generator** (**M**): convert base/accent to OKLCH, step lightness for surfaces (±3–6 L per elevation), clamp chroma for neutrals, compute text colours to hit a WCAG target scaled by the contrast slider. **Onboarding that lands on a blinking cursor** (**S**). Local cache first, network second, so every action feels instant.

**What to avoid.** Opinionated workflows are a strength for its audience but a wall for teams that need custom fields — know which side your users are on.

---

## Arc / Dia (The Browser Company)

**What it is.** Arc rethought the browser around a sidebar and Spaces; Dia is the AI-first follow-up where you chat with your tabs.

**Who uses it.** Design-minded Mac users first, then Windows; Dia targets AI-curious knowledge workers.

**Business model & price (2026-11).** Arc free. Dia free core; Pro $20/month for unlimited chat (from earlier sources; **unverified**, not re-checked). The company was acquired by Atlassian; Dia ships on Mac and Windows with 2026 updates (v, diabrowser.com/updates).

**Core loop.** *Trigger:* switching context (work/personal) → *Action:* swipe or shortcut to a Space → *Reward:* a clean, colour-coded set of tabs → *Investment:* pinned tabs, Spaces, Boosts, Skills, Memory.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Arc **Spaces** — tab workspaces, each with its colour/theme | One glance tells you where you are | Identity; context-dependent memory |
| Arc **Command Bar** (Cmd+T/L) | Spotlight-like for tabs, settings, actions | Competence |
| Arc **Boosts** — per-site CSS/JS | Users "own" their web | IKEA effect |
| **Little Arc** — mini window for quick lookups | Low-friction entry | Reduced effort (Fogg: ability) |
| Dia **chat with tabs**, @-mention tabs, **Skills**, **Memory** | AI that uses context you already have | Convenience; personalisation |

**Onboarding (gk).** Arc's first run was long and theatrical — import from your old browser, pick a colour for your first Space, learn the sidebar — and some users found it slow. Dia's first run is closer to a normal browser plus a chat panel.

**UI look.** Vertical tabs in a hideable sidebar, a coloured frame showing the current Space (gradient themes), minimal chrome. Dia: conventional tab strip with a chat side panel.

**Tech stack (gk).** Chromium-based; Arc's UI was written in Swift (and Swift on Windows via a custom toolchain).

**What to steal.** **Colour per context** — **S** in any app with profiles: store a colour per profile, tint the frame or tray icon, flash the colour on switch.

**What to avoid.** An onboarding so long it delays the first useful action; moving a loved product to maintenance mode without a migration path (Arc users were upset — gk).

---

## Zen Browser (new)

**What it is.** A free, open-source, privacy-focused browser with workspaces, compact mode, split view and "mods" (v, zen-browser.app). It is built on Firefox (gk — the homepage does not say).

**Who uses it.** Former Arc users who wanted vertical tabs and Spaces on Windows/Linux after Arc slowed down; Firefox fans who want a calmer UI.

**Business model & price (2026-11).** Free and open source; optional donations (v). Beta and "Twilight" nightly channels are offered (v).

**Core loop.** *Trigger:* too many tabs / switching tasks → *Action:* switch workspace or open Glance → *Reward:* a calm, uncluttered window → *Investment:* workspaces, pinned tabs, installed mods.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Workspaces** to group tabs by project (v) | Same benefit as Arc Spaces | Context separation |
| **Compact Mode** hides the tab bar (v) | Content gets the whole screen | Calm / reduced cognitive load |
| **Glance** for quick tab previews (v) | Peek without losing your place | Low-cost exploration |
| **Split View** (v) | Two tabs side by side | Convenience |
| **Zen Mods** (v) | Community themes and tweaks | Identity; IKEA effect |

**Onboarding (gk).** Import from another browser, choose a layout (vertical/horizontal tabs), pick a theme colour.

**UI look (gk).** Rounded content card floating in a tinted frame, vertical sidebar, accent gradients chosen by the user — visually close to Arc.

**What to steal.** When a beloved product stalls, **an open-source "spiritual successor" can win its users** — the same play is open in gaming utilities when a tool goes subscription-only.

**What to avoid.** A small team chasing Firefox upstream updates — plan maintenance before features (inference).

---

## Things 3 (Apple platforms)

**What it is.** A beautiful, calm personal to-do app with a one-time price per platform.

**Who uses it.** Individuals on Apple devices who want calm over complexity, including many ADHD users who cite its low visual noise (v, App Store reviews).

**Business model & price (2026-11).** One-time per platform, no subscription, free sync. **Mac: $34.99 on the US Mac App Store during a 30%-off Black Friday sale (23–30 Nov 2026), so the regular price is about $49.99 (v).** iPad $19.99 and iPhone $9.99 (incl. Watch) are from review sites (3p). Cultured Code sets the USD price and lets Apple convert. Mac free trial (length not stated).

**Core loop.** *Trigger:* morning planning or an evening review → *Action:* open Today, tick items → *Reward:* satisfying check animation and haptic, a progress pie filling → *Investment:* areas, projects, recurring tasks.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Today** + **This Evening** split | Matches how real days work | Implementation intentions |
| **Magic Plus** — drag to insert a to-do exactly where you want, or make a heading | A single control that teaches itself | Delight; discoverability |
| **Type Travel** (Mac) — start typing anywhere to search | Speed without a shortcut | Recognition over recall |
| **Jump Start** natural-date popover ("Sat") | Speed of capture | Reduced effort |
| Progress pies, custom animations, haptics | Finishing feels good | Goal-gradient effect; Zeigarnik |

**Onboarding (gk).** A pre-filled "Meet Things" project whose to-dos teach the app by doing — each tip is a task you tick off.

**UI look.** White, airy, rounded; blue accent (`#1B7CF5`-ish — gk, **unverified**); to-dos expand into a clean white page with details tucked behind icons; custom-built animations; Slim Mode for focus. System font (SF Pro).

**Tech stack (gk).** Native Swift/Objective-C with a custom sync service (Things Cloud).

**What users say (Mac App Store, mostly 2017–2023).** Praise for calm density, the Upcoming view, Siri integration. Complaints: Areas vs Projects is confusing, headings feel half-finished, "overpriced", slow update cadence, wish for multi-column Today.

**What to steal.** **Magic Plus drag-to-insert** — **M** (draggable FAB; on drop compute the insertion index from cursor Y; show a 2 px insertion line). **Type Travel** — **S** (any printable keypress in the main window focuses search with that character). **Onboarding as a pre-filled project of tips.**

**What to avoid.** A slow update cadence makes even a beloved paid app feel abandoned; ship a visible changelog.

---

## Todoist

**What it is.** A cross-platform to-do list with fast natural-language Quick Add and light gamification.

**Who uses it.** People on mixed platforms (Windows + Android + iPhone), small teams.

**Business model & price (2026-11, todoist.com/pricing — v).**

| Plan | Monthly billing | Yearly billing |
|---|---|---|
| Beginner | free | free |
| Pro | $7/month | $5/month ($60/year) |
| Business | $10/user/month | $8/user/month ($96/year) |

Free limits: 5 personal projects, 3 filter views, 1 week of reporting history, 5 MB uploads, 1 connected calendar, 10 AI capture sessions/month, board and list layouts only, no deadlines/custom reminders/durations/automations.

**Core loop.** *Trigger:* "I must remember that" → *Action:* Quick Add with `tomorrow 5pm` and a project tag → *Reward:* parsed instantly, Karma ticks up, streak continues → *Investment:* projects, filters, recurring tasks, history.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Karma** points (bonus for reminders, labels, recurring dates) | Teaches power features by rewarding them | Operant conditioning; competence |
| Daily/weekly goals and **streaks** | Habit | Loss aversion |
| 8 Karma levels, Beginner → Enlightened | Progression | Endowed progress; identity |
| Colour-coded productivity graphs | Personal stats you want to check | Self-monitoring |
| Quick Add + AI capture ("Ramble") | Capture speed | Reduced effort |

**Onboarding (gk).** Pick use (personal/work/education), pick a template, land in Inbox with a few sample tasks.

**UI look.** Left sidebar of projects with coloured dots, red brand accent (`#E44332` — gk, **unverified**), list/board/calendar layouts; clean sans (system font).

**Tech stack (gk).** Native apps per platform plus a web app; Electron desktop.

**What to steal.** Natural-language dates — **S** with a library (Chrono for JS, Microsoft.Recognizers.Text for .NET); highlight the parsed token inline so users trust it. Karma-style points — **S**: an append-only `events` table and a points rule per event type. **Reward the behaviours that make users stick**, not raw usage. **Free-tier limits are quantity and history, never the core action.**

**What to avoid.** Points for opening the app; streaks with no forgiveness (add a freeze — see [[Consumer and Cool App Teardowns]]).

---

## Superhuman

**What it is.** A premium, keyboard-driven email client that sells "the fastest email experience" — now a suite with Grammarly, Docs and the Go assistant.

**Who uses it.** Founders, executives, salespeople and investors who live in email.

**Business model & price (2026-11, superhuman.com/plans/mail — v).** Starter $25 and Business $33 per member/month billed annually (Mail + Grammarly + Docs + Go); Enterprise custom. Monthly rates are not shown; third-party trackers and an old help page disagree (e.g. $40/month), so treat monthly as **unverified**.

**Core loop.** *Trigger:* inbox anxiety → *Action:* keyboard triage (E to archive — gk) → *Reward:* the Inbox Zero image (gk) → *Investment:* shortcuts in muscle memory, split rules, snippets.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Speed — sub-50 ms response targets, keystroke pipelining | The number-one benefit named by its most loyal users (First Round) | Doherty threshold; flow |
| Split Inbox — important mail surfaced automatically | Lower anxiety, quicker to zero | Reduced cognitive load |
| AI (Go assistant, Auto Labels, Auto Archive, Auto Drafts, Daily Briefs) | Fewer manual tasks | Convenience |
| Command palette / shortcut-first UI (gk) | Mastery feels good | Competence; identity as a "power user" |
| Inbox Zero reward (gk) | Closure | Zeigarnik relief; peak-end rule |

**Onboarding (gk, widely reported).** Historically a **1:1 onboarding call** that set up shortcuts and Split Inbox — white-glove onboarding that justified the price and taught the workflow live. The plans page now sells group and VIP "productivity coaching" (v).

**UI look (gk).** Minimal, dark-or-light, large type, very little chrome; purple accents; Inbox Zero landscapes that rotate.

**Tech stack (gk).** Web technologies (Electron desktop) with an aggressive local cache.

**What to steal.** A latency budget — **M**, mostly discipline: keep the UI thread free, render from a local SQLite cache, sync in the background, measure input-to-paint with a debug overlay. The **product-market-fit survey**: "How would you feel if you could no longer use this?" — aim for 40%+ "very disappointed", double down on what they love (First Round — v). An **Inbox-Zero-style "done" reward**.

**What to avoid.** Hiding monthly prices; it fills comparison sites with wrong numbers.

---

## Patterns across this group

| Pattern | Who does it | Note with build spec |
|---|---|---|
| Global hotkey + palette + actions on Ctrl/Cmd+K | Raycast, Command Palette, Linear, Superhuman, Obsidian | [[UI Patterns That Keep Users]] |
| Users build their own tools | Alfred Workflows, Command Palette bookmarks, Notion databases | [[Feature Ideas Bank]] §1, §5 |
| Plugin/extension economy | Raycast, Flow, Obsidian, Command Palette, Zen Mods | [[Plugin and Extension Architectures]] |
| Onboarding ends in real work | Linear, Things, Raycast | [[Onboarding Patterns That Work]] |
| Free app + paid cloud | Obsidian, Raycast Pro sync | [[Paywalls and Upgrade Prompts in Desktop Apps]] |
| Theme generation | Linear | [[Design Systems and Tokens]] |

## Worked example

### Steal-and-adapt: applying 3 hooks from this note to a clipboard-history tray tool and a Discord bot

**Hook 1 — Raycast/Command Palette global hotkey + actions panel → clipboard-history Quick Search.**
- Hotkey `Ctrl+Shift+Space` (rebindable; onboarding makes the user press it once). Opens a borderless topmost WPF window, 680 px wide, search field 56 px tall with 18 px text, results rows 44 px (type icon 24 px, first line of the clip, source app and age in muted text, right-aligned shortcut hint). Max 8 rows visible; window height animates in 167 ms.
- Behaviour: opens in <100 ms because the last 500 text clips (and image thumbnails) stay in memory; older items load from SQLite as you scroll.
- Keys: `Enter` paste into the previous window · `Ctrl+C` copy only · `Ctrl+P` pin · `Ctrl+Shift+V` paste as plain text · `Ctrl+K` actions panel (Edit, Open link, Save image as, Delete) · `Esc` closes. Footer action bar shows the current action and toast ("Pasted as plain text") like Raycast's bottom bar.
- Privacy: never store items flagged with the `ExcludeClipboardContentFromMonitorProcessing` format (password managers set it) and let users exclude apps; see [[Secure Clipboard and Auto-Clear]].

**Hook 2 — Raycast "gate limits, not features" → Discord bot free/premium split.**
- Free: every feature exists, with limits — 3 custom commands, 2 scheduled announcements, a 7-day moderation log. Premium (per server): unlimited commands and announcements, a 365-day log, plus template import and a web dashboard for more than one admin.
- The limit appears only when reached: the 4th command slot on the dashboard is a dashed placeholder "Unlock unlimited commands — Premium for this server".

**Hook 3 — Linear's three-variable theme generation → both apps' theming.**
- Theme = `{base, accent, contrast}`; the app derives ~20 tokens (surface 1–3, text primary/secondary, border, focus, danger…) in OKLCH so any accent stays readable. Defaults: dark base `#16181D`, accent `#7C5CFF` (clipboard tool) or `#2F7D5B` (bot dashboard), contrast 30–100 slider.
- Settings → Appearance shows three controls and a live preview card; "Follow system" toggle maps base to light/dark. Token spec in [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].

## Pitfalls
- **Rebuilding file search.** Use Everything's SDK or Windows Search first; an MFT indexer needs admin rights or a service.
- **A web UI in a launcher without measuring memory.** Raycast's shared UI costs ~350–450 MB in beta; preload hidden and measure.
- **Default hotkeys that games use.** Alt+Z, Win+G, Shift+Tab and F8 are taken by overlays — test and warn.
- **Core features in third-party plugins.** Obsidian users' top complaint; ship the most-installed plugin features yourself.
- **Tour-heavy onboarding.** Arc's long first run was criticised; Linear's seven fast screens were praised.
- **Hidden pricing.** Superhuman's missing monthly price leaves wrong numbers online.
- **AI tiers nobody understands.** Name credits plainly and show what one credit buys.

## FAQ

**Should I build a launcher or a plugin for an existing one?** For a solo dev, a plugin first: a PowerToys Command Palette extension, Flow Launcher plugin or Raycast extension reaches users who already have the hotkey habit. See [[Raycast and PowerToys Command Palette Extensions]].

**What's the minimum viable command palette?** A global hotkey, a fuzzy matcher over an in-memory list, Enter for the default action and Ctrl+K for more actions, all rendering within 100 ms. Effort M in C#/WPF.

**How do I make file search fast on Windows?** Use Everything's SDK/IPC or the Windows Search index instead of writing an indexer; an MFT reader needs admin rights or a service.

**How should a productivity tool split free and paid?** Gate limits (history length, number of items, sync) and keep every core action free — Raycast, Todoist and Linear all do this.

**Is a web UI acceptable for a launcher?** It can be (Raycast 2.0), but measure memory and launch time; preload the window hidden. For a small C# tool, native WPF/WinUI is lighter.

**How do these apps onboard?** Short flows that end in real work: pick and test the hotkey, then run the first command. See [[Onboarding Patterns That Work]].

**Which shortcut conventions should I follow?** Ctrl/Cmd+K for actions or the palette, Esc to close, Enter for the default, arrow keys to move, Ctrl+1–9 for quick picks; avoid game-overlay keys.

**Do any of these patterns apply to Roblox games?** The hotkey-to-action idea maps to keybind menus and quick slots; the "gate limits" idea maps to inventory caps sold via game passes. See [[Game Menus Inventory Shop and Onboarding]].

## Unverified / changes fast
- Alfred Powerpack prices (~£34 / £59) — not fetched.
- Dia Pro $20/month — not re-checked.
- Notion prices were fetched earlier the same day but in GBP only; template marketplace fee (~10%) is third-party.
- Brand hexes for Raycast, Obsidian, Linear, Things and Todoist are general knowledge.
- Superhuman monthly pricing; Things iPad/iPhone prices.
- Raycast Windows memory numbers are beta figures and may have improved.
- PowerToys module list and licence are general knowledge; module set changes most releases.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — PowerToys, Flow Launcher and other Windows launchers/tray tools.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — editors and palettes (VS Code, Zed) for command-palette design.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — Obsidian, VS Code and launcher architectures.
- [[Algorithms for App Developers - Search, Text and Diff]] — fuzzy matching and ranking for palettes.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — command palette, menus and toasts.
- Flow Launcher source: https://github.com/Flow-Launcher/Flow.Launcher
- PowerToys Command Palette docs: https://learn.microsoft.com/en-us/windows/powertoys/command-palette/overview
- Everything SDK: https://www.voidtools.com/support/everything/sdk/

## Sources
- https://www.raycast.com/ and https://www.raycast.com/pricing — plans, credits, clipboard limit (checked 2026-11)
- https://www.raycast.com/pro — Pro features (2026-11)
- https://raycast.com/blog/raycast-for-windows — Windows launch, acrylic (2026-11)
- https://raycast.com/blog/a-fresh-look-and-feel — UI changes (2026-11)
- https://www.raycast.com/blog/a-technical-deep-dive-into-the-new-raycast — stack and memory (2026-11)
- https://raycast.com/changelog/windows and https://www.raycast.com/changelog/macos/0-66 — 2.0 date, Interface Size (2026-11)
- https://manual.raycast.com/windows/getting-started — onboarding (2026-11)
- https://dev.to/leonwong282/the-beginners-guide-to-raycast-replace-spotlight-in-15-minutes-83g — walkthrough (2026-11)
- https://www.producthunt.com/products/raycast and https://www.g2.com/products/raycast/reviews — reviews (2026-11)
- https://www.neowin.net/news/heres-your-first-look-at-raycast-for-windows-now-in-beta/ — Windows beta (2026-11)
- https://www.notion.com/pricing and https://www.notion.com/help/selling-on-marketplace — plans, marketplace (2026-11)
- https://payhip.com/blog/how-to-sell-notion-templates/ — template fees (3p, 2026-11)
- https://techcrunch.com/2025/08/20/finally-notion-now-works-without-an-internet-connection/ — offline mode
- https://www.androidauthority.com/notion-offline-mode-vs-obsidian-3590238 — offline critique
- https://www.capterra.com/p/186596/Notion/reviews — speed complaints (2026-11)
- https://obsidian.md/pricing — Sync, Publish, Catalyst (2026-11)
- https://www.capterra.com/p/236468/Obsidian/reviews/ and https://dev.to/onsen/obsidian-review-2026-honest-opinion-after-3-years-1pif — reviews
- https://linear.app/pricing — plans (2026-11)
- https://linear.app/now/how-we-redesigned-the-linear-ui — LCH themes, Inter Display
- https://www.candu.ai/blog/linear-onboarding-teardown and https://uxdesign.cc/the-onboarding-linear-built-without-any-ab-testing-b035572ced72 — onboarding
- https://www.howtogeek.com/888738/ways-arc-transforms-your-web-browser-experience/, https://www.slashgear.com/1634601/best-arc-browser-features/, https://blakecrosley.com/guides/design/arc — Arc features
- https://techcrunch.com/2025/06/11/the-browser-company-launches-its-ai-first-browser-dia-in-beta, https://www.techrepublic.com/article/news-arc-dia-the-browser-company/, https://www.diabrowser.com/updates — Dia
- https://zen-browser.app/ — Zen features, free/open source (checked 2026-11-27)
- https://culturedcode.com/things/, https://culturedcode.com/things/pricing/, https://culturedcode.com/things/features/ — Things
- https://apps.apple.com/us/app/things-3/id904280696?mt=12 — sale price, reviews (2026-11)
- https://www.techradar.com/reviews/things-3 — device prices (3p)
- https://www.todoist.com/karma and https://www.todoist.com/pricing — Karma, plans (2026-11)
- https://superhuman.com/ and https://superhuman.com/plans/mail — plans (2026-11)
- https://review.firstround.com/how-superhuman-built-an-engine-to-find-product-market-fit/ — PMF survey
- https://www.flowlauncher.com/ — Flow Launcher (2026-11)
- https://learn.microsoft.com/en-us/windows/powertoys/command-palette/overview — Command Palette (2026-11)
- https://www.voidtools.com/ and https://www.voidtools.com/faq/ — Everything numbers (2026-11)

## Related
- [[App Teardowns MOC]]
- [[AI App Teardowns]] — Cursor, ChatGPT, Claude, Copilot, Perplexity
- [[Raycast and PowerToys Command Palette Extensions]]
- [[Feature Ideas Bank]] · [[UI Patterns That Keep Users]] · [[Onboarding Patterns That Work]]
- [[Paywalls and Upgrade Prompts in Desktop Apps]] · [[Free vs Pro Feature Splits]]
- [[Plugin and Extension Architectures]] · [[Design Systems and Tokens]] · [[Laws of UX]]
- [[Tray Startup Single Instance and Hotkeys]]
- [[Browser Extension Teardowns]] · [[Developer Platform and SaaS Teardowns]]
