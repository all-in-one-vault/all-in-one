---
created: 2026-12-01
updated: 2026-11-30
tags: [ui-reference, gaming, launcher, game-library, mod-manager, emulator, controller-ui]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "41 game launcher, library and mod manager references with images and written specs (Heroic, Bottles, r2modman, GDLauncher, X Minecraft Launcher, itch app, GameHub, Faugus, Rare, Cartridges, Ludusavi, Limo, Watt Toolkit, Pegasus, RetroArch, RetroDECK/ES-DE, OpenGamepadUI, DuckStation, Collapse), covering cover grids, game detail pages, download queues, mod lists, save-backup tools and controller-first 10-foot UIs, with WPF/WinUI, Tauri/React and Godot rebuild hints."
use-when: ["designing a game launcher, game library or storefront client", "building a mod manager, modpack browser or save-backup tool", "designing a controller-first or TV (10-foot) game UI", "laying out a game detail page with play button, playtime and achievements", "designing download/install queues for large files"]
stack: [wpf, winui, electron, tauri, react, tailwind, qt, gtk, godot]
level: intermediate
verified: 2026-12-01
---

# Game Launcher, Library and Mod Manager UI References

Images of open-source game launchers, library managers, mod managers, emulator front-ends and controller-first shells, each with a written spec. These are the screens a **gaming utility** needs: a cover-art library, a game page with a big Play button, a download queue, a mod list with toggles, settings per game, and a "couch mode" for controllers. The vault's build guides for this kind of app are [[Steam Tools Build Guide]], [[Game-Adjacent Tools Build Guide]] and [[Launchers, Capture and Integrations]]; teardowns of commercial launchers are in [[Gaming and Social App Teardowns]]. Part of [[UI References MOC]].

> [!summary] TL;DR
> - **Library = cover grid of portrait capsules (2:3, e.g. 600×900)** with title under or on hover, status badge (installed / update / store icon) and a play button on hover; a list view is the power-user alternative (Rare, DuckStation, GameHub).
> - **Game page = hero art + one primary action (Play / Install / Update) + facts** (playtime, size, last played, achievements, store) + secondary actions in a ⋯ menu (Verify, Move, Uninstall).
> - **Downloads = a dedicated page with a live speed graph, current item, queue and completed list** (Heroic); show size, ETA, pause/resume per item.
> - **Mod managers = dense list with enable toggles, version, author, and a detail drawer** (r2modman, GDLauncher, Limo); browse tabs for Installed vs Online.
> - **Controller-first (10-foot) UIs** use horizontal carousels, very large focus states (scale 1.05–1.1 + bright outline), button glyph hints in a footer bar ("A Accept · B Back"), and readable text at 3 m (RetroDECK, OpenGamepadUI, DuckStation Big Picture, RetroArch XMB).
> - Dark neutral surfaces (`#1C1E25`–`#24292B`) with **one bright accent** (teal, cyan, green or purple) let cover art carry the colour.

## Use this note when
- You are designing a launcher, a library app, a mod manager, a save backup tool, an emulator front-end, or a "big picture" controller mode.
- You need a reference for a specific screen: library grid, game details, downloads, mod browser, per-game settings, account switcher.
- Read instead: [[Game Menus Shops and Inventory References]] (in-game menus and stores); [[Desktop and Tray App UI References]] (Steam, NVIDIA App, Razer Synapse written specs); [[Sleek Desktop App UI References]] (Fluent/macOS polish); [[Game Input and Readability]] (controller focus rules and text sizes for TV).

Images are from each project's GitHub README or its official asset host, confirmed to download on 2026-12-01. Cover art in screenshots belongs to the respective game publishers; it is shown only as context. Hex values: measured dominant colours; accents estimated ("est.").

## Desktop launchers: library, game page, downloads

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-01-heroic-games-launcher-library-with-recently-played.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/Heroic-Games-Launcher/HeroicGamesLauncher/assets/26871415/70c9e0f2-3fa8-4e56-9bb0-0e5f8713c968 -->

> [!example]- Spec: Heroic — library
> **What:** Heroic Games Launcher (Electron, open source; Epic, GOG and Amazon libraries) library view.
> **Layout:** Left sidebar ~170 px: logo, Library (selected), Stores; Settings, Downloads, Wine Manager, Manage Accounts, Accessibility; Documentation, Discord, Patreon, Ko-fi, Quit; version at the bottom. Top bar: search ("Search for Games"), category select "All Categories", cyan "FILTERS" button. "Played Recently" row of large cards, then "All Games 500" with "ADD GAME" chip and view icons (grid/list/refresh); portrait covers ~120×170 px each with a bottom bar of icons (settings sliders, play ▶ in a green circle, store badge top-right).
> **Palette:** `#212123` / `#070A0B` surfaces (measured), `#0BD58F`-ish green (est.) play buttons, `#30C5F2`-ish cyan (est.) primary buttons and selection, `#9BB8AE` muted text.
> **Type:** Sans 13–14 px; section headings 15–16 px semibold.
> **Components:** Sidebar nav, search + filters, cover grid with action strip, store badges, count chips.
> **Why it works:** Art does the work; actions are small icons on each card so the grid stays clean.
> **Rebuild:** CSS grid `grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-4`, covers `aspect-[2/3] object-cover rounded-md`; WPF: `ItemsControl` + `WrapPanel` with `VirtualizingWrapPanel` for 500+ items.

Source: [GitHub: Heroic-Games-Launcher/HeroicGamesLauncher](https://github.com/Heroic-Games-Launcher/HeroicGamesLauncher)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-02-heroic-game-page-with-key-art-description-sync-sav.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/Heroic-Games-Launcher/HeroicGamesLauncher/assets/26871415/95e199d5-24de-4a23-a8b8-657afd657390 -->

> [!example]- Spec: Heroic — game page
> **What:** Game details page for an installed game.
> **Layout:** Back arrow top-left; left half: tall key art with the store logo (Epic) bottom-left; right half: title, publisher, description paragraph, status lines with icons (Sync Saves: Enabled, Installed Information, Game Scores, How Long To Beat, System Requirements, Time Played 00:49), "Installed" label in yellow-green, a wide cyan "PLAY NOW ▶" button, link "Report a problem running this game". Top-right: settings sliders and ⋯ menu.
> **Palette:** `#070A0B` background, `#201217` art tones, `#303C3F` (measured), `#30C5F2`-ish cyan (est.) Play, `#C4E538`-ish (est.) "Installed".
> **Type:** Title 18–20 px semibold; body 13 px.
> **Components:** Hero art split, expandable info rows, single primary action, overflow menu.
> **Why it works:** One action dominates; everything else is info or tucked into ⋯.
> **Rebuild:** Two-column `grid-cols-[minmax(280px,45%)_1fr]`; Play button `h-11 w-full max-w-md`; ⋯ menu with Verify, Repair, Move, Uninstall (danger last).

Source: [GitHub: Heroic-Games-Launcher/HeroicGamesLauncher](https://github.com/Heroic-Games-Launcher/HeroicGamesLauncher)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-03-heroic-downloads-page-with-speed-graph-current-dow.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/Heroic-Games-Launcher/HeroicGamesLauncher/assets/26871415/e190ddce-b16c-40c6-a509-b1337669b65a -->

> [!example]- Spec: Heroic — downloads manager
> **What:** Downloads page with an active install and a queue.
> **Layout:** "Downloads" title; top card with a teal area graph of speed and two stats (15 MB/s Download, 9.99 MB/s Disk) plus a progress bar "5.98% [737.31MB]" and elapsed time. "Downloading" table (Game Title with thumbnail and size/platform, Started at, Type, Store, Action: yellow pause + green play). "Queued" table (Added at, Type Install, Store Amazon/GOG, yellow remove buttons). "Completed" with "Clear List" chip. Sidebar shows a mini progress for the active download.
> **Palette:** `#24292B` / `#13181A` (measured), `#2CA58D`-ish teal (est.) graph, `#F5C518`-ish (est.) pause/remove, green resume.
> **Type:** 12–13 px tables.
> **Components:** Live throughput chart, progress bar, queue tables with per-row actions, sidebar mini-progress.
> **Why it works:** Separates network speed and disk speed (the real bottleneck on installs) and keeps progress visible from any page via the sidebar.
> **Rebuild:** Chart with a small sparkline lib or canvas; WPF: `ProgressBar` + LiveCharts2 line; keep a global download store so the sidebar can subscribe.

Source: [GitHub: Heroic-Games-Launcher/HeroicGamesLauncher](https://github.com/Heroic-Games-Launcher/HeroicGamesLauncher)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-04-itch-desktop-app-collections-page-with-rows-of-gam.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://static.itch.io/images/app/collections@1x.png -->

> [!example]- Spec: itch app — collections
> **What:** The itch.io desktop app (Electron) showing curated collections.
> **Layout:** Left sidebar: itch logo, search, Explore, Library, Collections (selected), My creations; Downloads, Preferences at the bottom; a "Last played" mini card. Main: browser-like nav (back/forward/reload, URL "itch://collections/"), sort chips Title / Updated, Filter field; rows per collection ("Interesting Stuff 2651 items · Updated 13 seconds ago", "Demake Jam Picks", "Gamedev Resources") each with 4 landscape thumbnails and "View all…".
> **Palette:** `#0C0C0C` (measured), `#FA5C5C` itch red (est.) for active chips, `#7B6E73` muted.
> **Type:** Lato-like 13–14 px.
> **Components:** Collection rows, sort chips, URL bar for in-app navigation.
> **Why it works:** Landscape thumbnails (315×250 itch cover format) suit indie games that lack portrait art.
> **Rebuild:** Support both landscape and portrait art; choose card aspect per source.

Source: [GitHub: itchio/itch](https://github.com/itchio/itch)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-05-itch-app-game-page-with-banner-art-description-and.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://static.itch.io/images/app/gamepage@1x.png -->

> [!example]- Spec: itch app — game page
> **What:** A game page inside the itch app (MoonQuest).
> **Layout:** In-app browser showing the creator's page: big custom banner, description and quotes, a trailer thumbnail; right-side stacked actions (View all by…, Follow, Add To Collection, Rate this game, Related games). Bottom bar: game thumbnail, name, "A game for Windows", "Acquired 2 months ago", red "Open page" button and a settings gear.
> **Palette:** `#0C0C0C`, `#113851` / `#021B2E` page art (measured), `#DE425C`-ish (est.) action button.
> **Type:** Creator-defined page fonts; app chrome 13 px.
> **Components:** Persistent bottom "game bar" with the main action, creator-styled page.
> **Why it works:** The creator controls the page look; the app guarantees the action bar is always the same.
> **Rebuild:** Fixed bottom action bar `sticky bottom-0 h-16 flex items-center gap-3 border-t`.

Source: [GitHub: itchio/itch](https://github.com/itchio/itch)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-06-itch-app-install-dialog-with-install-location-and-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://static.itch.io/images/app/install@1x.png -->

> [!example]- Spec: itch app — install dialog
> **What:** Install dialog for a game (Shattered).
> **Layout:** Modal over a dimmed app: header "Shattered" with ×; game card (thumbnail, title, one-line description, platform icons); "Install" select (Shattered Linux 93 MiB); "To location" select (/home/…/apps, 25 GiB free); "Disk space required 251 MiB", "Disk space available 25 GiB ✓"; buttons Cancel (left, red-outline) and Install (right, red, with icon).
> **Palette:** `#0E0E0E` / `#1E1B1B` (measured), `#C73E3E`-ish (est.) Install.
> **Type:** 13 px.
> **Components:** Build/version select, location select with free space, disk check with tick.
> **Why it works:** Required vs available space with a tick removes the main install worry before clicking.
> **Rebuild:** `DriveInfo.AvailableFreeSpace` (.NET) / `fs.statfs` (Node 18.15+) to show free space per location.

Source: [GitHub: itchio/itch](https://github.com/itchio/itch)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-07-gamehub-grid-of-game-covers-with-tag-filters-sideb.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/tkashkin/GameHub/HEAD/data/screenshots/dark/grid.png?raw=true -->

> [!example]- Spec: GameHub — grid with tag filter
> **What:** GameHub (GTK, Linux), a unified library for Steam, GOG and Humble.
> **Layout:** Purple header bar with source icons, title "GameHub · 837 games", search, settings. A filter popover on the left: Sort, "Tags" with checkbox list (Favorites, Hidden, Installed, Not installed, Final Fantasy, BACKLOG, COMPLETED, FAVORITE, …). Grid of landscape covers with platform icons (Steam, Windows) in the corners and title under each.
> **Palette:** `#3B4045` / `#000000` (measured), `#7E3FA0`-ish purple (est.) header, `#868D90` text.
> **Type:** 12–13 px.
> **Components:** Tag filters (user tags + store categories), platform badges.
> **Why it works:** User-defined tags (BACKLOG, COMPLETED) turn a library into a tracker.
> **Rebuild:** Tags many-to-many; filter chips AND/OR; persist per user.

Source: [GitHub: tkashkin/GameHub](https://github.com/tkashkin/GameHub)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-08-gamehub-list-view-with-game-details-achievements-s.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/tkashkin/GameHub/HEAD/data/screenshots/dark/list.png?raw=true -->

> [!example]- Spec: GameHub — list + details
> **What:** List view with a detail pane.
> **Layout:** Left list (Favorites / Not installed groups) with small icons and status; right pane: game icon + name + "Installed", green "Run" button, platform icons and action icons (folder, browser, uninstall, settings); Playtime "266h 7m"; an "Achievements" strip of round icons (unlocked colourful, locked grey); Categories, Genres, Languages; Description.
> **Palette:** `#3B3F45` (measured), `#4CAF50`-ish (est.) Run, `#433857` purple tint.
> **Type:** 12–13 px; labels bold.
> **Components:** Master–detail, achievements strip, metadata rows.
> **Why it works:** Achievements as an icon strip show progress at a glance without a separate page.
> **Rebuild:** Locked achievements greyscale (`filter: grayscale(1) opacity(.4)`), tooltip with name and unlock date.

Source: [GitHub: tkashkin/GameHub](https://github.com/tkashkin/GameHub)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-09-faugus-launcher-grid-of-square-icons-with-names-an.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/Faugus/faugus-launcher/HEAD/screenshots/main-grid.png -->

> [!example]- Spec: Faugus Launcher — icon grid
> **What:** Faugus Launcher (GTK, Linux, runs Windows games via Proton) in icon-grid mode.
> **Layout:** 6-column grid of tiles: square icon (~64 px) centred, name below (2 lines max); selected tile highlighted with a light-blue fill. Bottom toolbar: +, settings, search field, kill/stop, play ▶, "Alphabetical" sort, "All" filter.
> **Palette:** `#3C515E` / `#21323D` (measured), `#5BB8E8`-ish (est.) selection.
> **Type:** 11–12 px.
> **Components:** Icon tiles, bottom toolbar.
> **Why it works:** Works when only icons (not covers) exist, e.g. for non-store games.
> **Rebuild:** Fall back to the executable icon (`Icon.ExtractAssociatedIcon` in .NET) when no cover is found.

Source: [GitHub: Faugus/faugus-launcher](https://github.com/Faugus/faugus-launcher)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-10-faugus-launcher-full-window-grid-of-portrait-cover.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/Faugus/faugus-launcher/HEAD/screenshots/main-covers.png -->

> [!example]- Spec: Faugus Launcher — cover grid
> **What:** Same app with portrait covers.
> **Layout:** Dense grid (10 per row at 2560 px) of 2:3 covers with small captions; selected cover with a bright outline; same bottom toolbar; a slider at the bottom-left for cover size.
> **Palette:** `#23282B` / `#14181C` (measured), `#C0CAAB` caption tones.
> **Type:** 10–11 px captions.
> **Components:** Size slider, selection outline.
> **Why it works:** A size slider satisfies both "see everything" and "big art" users.
> **Rebuild:** Bind tile width to a slider value (`--tile: 140px` CSS variable).

Source: [GitHub: Faugus/faugus-launcher](https://github.com/Faugus/faugus-launcher)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-11-faugus-launcher-carousel-mode-with-large-backgroun.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/Faugus/faugus-launcher/HEAD/screenshots/main-carrousel.png -->

> [!example]- Spec: Faugus Launcher — carousel mode
> **What:** "Carousel" view: a big background of the focused game.
> **Layout:** Full-window background art (blurred landscape); title "World of Warcraft: Forever" with genre/playtime line in the lower third; a horizontal row of covers at the bottom with the focused one enlarged and outlined; toolbar below.
> **Palette:** `#1E1E2E` / `#2C2833` (measured), `#5AD1E0`-ish (est.) title and focus outline.
> **Type:** Title 24–28 px.
> **Components:** Focus-driven background, carousel.
> **Why it works:** The same data shown as a "console" view, good for gamepad and TV.
> **Rebuild:** Crossfade background on focus change (200–300 ms), preload next/previous art.

Source: [GitHub: Faugus/faugus-launcher](https://github.com/Faugus/faugus-launcher)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-12-rare-library-list-with-game-banners-and-launch-but.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/RareDevs/Rare/HEAD/docs/assets/RareLibraryList.png -->

> [!example]- Spec: Rare — banner list library
> **What:** Rare (Qt GUI for the Legendary Epic launcher) in list mode.
> **Layout:** Top tabs Games / Downloads (0) / Store (Beta); filter "All games", sort "Newest", search, counts (31 installed, 550 total). Each row: wide banner art behind the right half, title + publisher, version, size, a warning chip "Save is not up-to-date" when relevant, and a "Launch" button on the right.
> **Palette:** `#2E2E32` / `#202227` (measured), white chips with black text for warnings, `#4C8BF5`-ish (est.) launch.
> **Type:** 11–12 px.
> **Components:** Row banners, save-sync warning chip, launch per row.
> **Why it works:** Cloud-save state is shown in the list, where it prevents mistakes before launching.
> **Rebuild:** Row height ~32 px with banner `mask-image: linear-gradient(to right, transparent, black 40%)`.

Source: [GitHub: RareDevs/Rare](https://github.com/RareDevs/Rare)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-13-rare-game-info-page-with-cover-metadata-colour-cod.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/RareDevs/Rare/HEAD/docs/assets/RareGameInfo.png -->

> [!example]- Spec: Rare — game info
> **What:** Game information page (Nobody Wants to Die).
> **Layout:** Left nav (Back, Information, Settings, Compatibility, Cloud Saves, Downloadable Content, Game/Installed/Rare metadata); cover with tag chips below (Favorite magenta, Backlog red, Completed purple, Hidden green, "+ Add tag"); metadata table (Developer, App name, Version, ProtonDB grade, Install size, Install path, Platform); action buttons in colours (Modify green, Verify olive, Repair, Move teal, Uninstall red); right: Achievements with progress "19/26", XP "795/1000", rows with icon, name, XP, description and unlock date.
> **Palette:** `#484848` / `#443D3E` (measured), colour-coded buttons (est.).
> **Type:** 11–12 px.
> **Components:** Colour-coded actions, tags, achievements with XP.
> **Why it works:** Every maintenance action is visible; Uninstall is red and last.
> **Rebuild:** Prefer neutral buttons with a red destructive one; colour every button only if each has a distinct meaning.

Source: [GitHub: RareDevs/Rare](https://github.com/RareDevs/Rare)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-14-rare-per-game-settings-with-launch-options-proton-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/RareDevs/Rare/HEAD/docs/assets/RareGameSettings.png -->

> [!example]- Spec: Rare — per-game settings
> **What:** Settings for one game (Satisfactory Early Access).
> **Layout:** Sections with headers: Launch Settings (Skip update check, Offline mode, Launch parameters, Override executable + Browse, Wrapper chips "mangohud ×" + Add wrapper, Pre-launch command), Proton Settings (Proton select, Prefix), Wine Settings (Prefix path with green status dot, Executable), DXVK Settings (Show HUD select, custom option checkboxes FPS, Frametime, Memory usage, GPU usage).
> **Palette:** `#202225` / `#25272F` (measured), `#383A44` fields.
> **Type:** 11–12 px.
> **Components:** Label-left form rows, chips for wrappers, path fields with Browse and validity dot.
> **Why it works:** The validity dot next to a path field confirms it exists without a separate error.
> **Rebuild:** Settings row grid `grid-cols-[180px_1fr_auto]`; validate paths on blur.

Source: [GitHub: RareDevs/Rare](https://github.com/RareDevs/Rare)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-15-cartridges-gnome-app-with-source-list-and-cover-gr.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/kra-mo/cartridges/HEAD/data/screenshots/1.png -->

> [!example]- Spec: Cartridges — GNOME library
> **What:** Cartridges (GTK4/libadwaita), a simple launcher that imports from Steam, Heroic, Flatpak, Lutris.
> **Layout:** Rounded window: sidebar (All Games 32, Added 7, "Imported": Steam 13 selected, Heroic 6, Flatpak 5, Lutris 1); header "Steam" with search and menu; 3-column cover grid with rounded corners and titles under covers.
> **Palette:** `#323231` / `#282625` (measured), libadwaita dark, white text.
> **Type:** Cantarell/Inter 13–14 px.
> **Components:** Source list with counts, adaptive grid.
> **Why it works:** Uses platform components (libadwaita) and is adaptive to phone widths.
> **Rebuild:** libadwaita `AdwNavigationSplitView` + `GtkFlowBox`; on web, a sidebar that collapses under 600 px.

Source: [GitHub: kra-mo/cartridges](https://github.com/kra-mo/cartridges)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-16-bottles-details-page-for-a-gaming-bottle-with-prog.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/bottlesdevs/Bottles/HEAD/docs/screenshot-dark.png -->

> [!example]- Spec: Bottles — bottle details and create dialog (dark)
> **What:** Bottles (GTK4/libadwaita), manages Wine prefixes ("bottles") for running Windows games and apps on Linux.
> **Layout:** Left window "Details": bottle name "Gaming", "Win64 · Gaming · soda-7.0-8", blue "Run Executable…" pill, Programs list (Battle.net with play and ⋯), "Add Shortcuts…" / "Install Programs…", Options rows with chevrons (Settings, Dependencies, Snapshots, Task Manager) each with a subtitle. Right window: Bottles/Library tabs, empty state (bottle icon, "Bottles", blue "Create a new Bottle…"); a "Create New Bottle" sheet with Cancel/Create, name field, Environment radio cards (Application, Gaming, Custom), Custom options (Runner, Architecture).
> **Palette:** `#242424` / `#323232` (measured), `#3584E4` GNOME blue (est.).
> **Type:** Cantarell 13–15 px.
> **Components:** Preset environments as radio cards, boxed lists with subtitles, empty state with CTA.
> **Why it works:** Presets (Gaming / Application) hide hundreds of Wine settings behind one choice.
> **Rebuild:** Radio cards `role="radiogroup"` with icon + title + subtitle; advanced options collapsed under "Custom".

Source: [GitHub: bottlesdevs/Bottles](https://github.com/bottlesdevs/Bottles)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-17-bottles-details-and-create-dialog-in-light-theme.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/bottlesdevs/Bottles/HEAD/docs/screenshot-light.png -->

> [!example]- Spec: Bottles — light theme
> **What:** The same screens in the light theme.
> **Layout:** Identical to the dark version.
> **Palette:** `#FAFAFA` / `#FEFEFE` (measured), `#CED3DA` borders, `#3584E4` (est.) accent.
> **Type:** Cantarell.
> **Components:** Same.
> **Why it works:** Shows a gaming tool needn't be dark-only; light follows the OS.
> **Rebuild:** Follow the OS theme by default (`prefers-color-scheme`, WinUI `RequestedTheme="Default"`).

Source: [GitHub: bottlesdevs/Bottles](https://github.com/bottlesdevs/Bottles)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-18-watt-toolkit-network-acceleration-list-with-servic.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/BeyondDimension/SteamTools/HEAD/res/screenshots/screenshot-windows-accelerator.webp -->

> [!example]- Spec: Watt Toolkit (SteamTools) — feature page with service list
> **What:** Watt Toolkit, a Windows/macOS/Linux Steam companion (Avalonia), on its network page (Chinese UI).
> **Layout:** Left icon rail with labels; big page header with a lightning icon and title "网络加速" (network acceleration), subtitle, actions on the right (one-click, refresh, settings, ⋯); list of services as expandable rows with checkboxes and logos (Steam, Discord, Twitch, Origin, Uplay, CDN, GitHub…).
> **Palette:** `#323232` / `#2B2B2B` (measured), Fluent dark surfaces, `#60CDFF`-ish (est.) accent icon.
> **Type:** Microsoft YaHei / Segoe 13–14 px; header 24 px.
> **Components:** Fluent page header, expander rows with checkboxes.
> **Why it works:** Fluent page header + expander list is a clean way to show many toggleable services.
> **Rebuild:** WinUI `SettingsExpander` (Community Toolkit) or `Expander` rows; Avalonia FluentAvalonia.

Source: [GitHub: BeyondDimension/SteamTools](https://github.com/BeyondDimension/SteamTools)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-19-watt-toolkit-game-library-with-covers-app-ids-and-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/BeyondDimension/SteamTools/HEAD/res/screenshots/screenshot-windows-gamelist.webp -->

> [!example]- Spec: Watt Toolkit — library with context menu
> **What:** The library page ("库存游戏") with a right-click menu.
> **Layout:** Page header with a joystick icon; a row of App ID chips above a cover grid (landscape and portrait mixed: Tank Destroyer, Team Fortress 2, Terraria, Tetrix 3D…); context menu with actions (install, edit, manage cloud saves, achievements, add to idle list, open in Steam store/community, hide).
> **Palette:** `#161A1A` / `#2C2527` (measured), red `#E53935`-ish (est.) header icon.
> **Type:** 12 px.
> **Components:** Cover grid, App ID chips, long context menu.
> **Why it works:** Power actions in a context menu keep the grid clean.
> **Rebuild:** Context menu grouped with separators; destructive "hide" last.

Source: [GitHub: BeyondDimension/SteamTools](https://github.com/BeyondDimension/SteamTools)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-20-duckstation-desktop-game-list-with-serials-playtim.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/stenzek/duckstation/md-images/main-qt.png -->

> [!example]- Spec: DuckStation — game list (desktop)
> **What:** DuckStation (PS1 emulator, Qt) main window game list.
> **Layout:** Menu bar (System, Settings, View, Tools, Debug, Help); toolbar icons, a zoom slider, filter selects (All Types, All Regions), search; table columns: Icon, Serial, Title, Year, Time Played, Last Played (sorted ▼), Region (flag), Achievements (circle + "0/112").
> **Palette:** `#1B1B1B` / `#202020` (measured), white text, flags as colour accents.
> **Type:** Segoe UI 12–13 px.
> **Components:** Sortable data table, region flags, achievement progress.
> **Why it works:** For hundreds of ROMs a table beats a grid; playtime and last played sort the useful ones to the top.
> **Rebuild:** WPF `DataGrid` with virtualization; WinUI `ItemsView`/Community Toolkit DataGrid; web TanStack Table ([[Data Tables, Filters and Dashboards in React]]).

Source: [GitHub: stenzek/duckstation](https://github.com/stenzek/duckstation)

## Mod managers and modpack browsers

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-21-r2modman-game-selection-grid-with-search-and-favou.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://r2modman-readme-assets.ebkr.dev/GameSelection.png -->

> [!example]- Spec: r2modman — game selection
> **What:** r2modman (Thunderstore mod manager, Electron/Quasar) choosing which game to manage.
> **Layout:** Blue hero header "Game selection · Which game are you managing your mods for?"; search field with list/grid toggle; tabs Game / Server; "Games 308 ▾"; grid of portrait covers (ATLYSS, How to Fish, Lethal Company, Risk of Rain 2, Valheim, 20 Minutes Till Dawn…) each with name and a star to favourite.
> **Palette:** `#1F2D3B` (measured) navy base, `#32B7F0` (measured) header blue, `#74A6CA` muted.
> **Type:** Roboto 13–14 px; header 22 px.
> **Components:** Game picker with favourites, server/client tabs.
> **Why it works:** First-run choice is visual and favourites float frequently managed games to the top.
> **Rebuild:** Persist favourites; sort favourites first then alphabetical.

Source: [GitHub: ebkr/r2modmanPlus](https://github.com/ebkr/r2modmanPlus)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-22-r2modman-installed-mods-list-with-toggles-and-a-st.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://r2modman-readme-assets.ebkr.dev/InstalledList.png -->

> [!example]- Spec: r2modman — installed mods
> **What:** Installed mods list for Risk of Rain 2.
> **Layout:** Left: game name, big blue "▶ Start modded" split button (dropdown for vanilla), nav (Installed 32, Online 4764), Other (Config editor, Settings, Help). Main: search "Search for an installed mod", Sort/Disabled selects; rows: mod icon, "Name vX.Y.Z by Author", blue toggle, drag handle, chevron to expand. Footer: profile name and "Export profile".
> **Palette:** `#1F2D3B` (measured), `#2196F3`-ish (est.) toggles and primary, white text.
> **Type:** 12–13 px.
> **Components:** Enable toggles, drag ordering, profiles, split launch button.
> **Why it works:** The primary action (launch modded) is always visible; profiles make mod sets shareable.
> **Rebuild:** Row `grid-cols-[32px_1fr_auto_auto_auto]`; split button = main button + caret menu.

Source: [GitHub: ebkr/r2modmanPlus](https://github.com/ebkr/r2modmanPlus)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-23-r2modman-online-mod-browser-with-list-pagination-a.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://r2modman-readme-assets.ebkr.dev/OnlineList.png -->

> [!example]- Spec: r2modman — online browser with detail drawer
> **What:** Browsing Thunderstore mods with a detail drawer open.
> **Layout:** List of mods (icon, name, author, pin/verified icons) with pagination (1 2 3 4 … 120); right drawer ~35 %: mod name "R2API", by author, collapsible "Package information" (Downloads, Likes, Last updated, Categories), blue "Download" and "View online", tabs README / CHANGELOG / Dependencies (31), rendered README.
> **Palette:** `#1F2D3B` / `#1C2835` (measured), `#2196F3` (est.) download.
> **Type:** 12–13 px; README headings 18–20 px.
> **Components:** Paginated list, detail drawer with tabs, dependency count.
> **Why it works:** Dependency count shown before downloading avoids surprise installs.
> **Rebuild:** Drawer `w-[38%] min-w-[360px] border-l`; render README with a sanitised Markdown renderer.

Source: [GitHub: ebkr/r2modmanPlus](https://github.com/ebkr/r2modmanPlus)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-24-gdlauncher-library-with-news-carousel-instance-gro.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.gdl.gg/github-readme/home.png -->

> [!example]- Spec: GDLauncher (Carbon) — library home
> **What:** GDLauncher Carbon (Minecraft launcher, SolidJS + Tauri-style desktop).
> **Layout:** Top nav (Library, Modpacks, Mods), blue "Add Instance", settings, account chip. Left: search and grouped instances (FORGE, FABRIC, VANILLA) with versions. Main: news carousel ("3 days until Minecraft Live") with dots and arrows; "YOUR INSTANCES" row of square tiles with loader icon and version.
> **Palette:** `#1C1E25` / `#080708` (measured), `#2B6CB0`-ish (est.) blue buttons, `#858263` art tones.
> **Type:** Ubuntu/Inter 13 px.
> **Components:** News carousel, grouped instance list, tiles.
> **Why it works:** "Instances" (separate game installs with their own mods) are the core object; grouping by loader matches how players think.
> **Rebuild:** Instances as first-class entities with icon, loader, version, play button.

Source: [GitHub: gorilla-devs/GDLauncher-Carbon](https://github.com/gorilla-devs/GDLauncher-Carbon)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-25-gdlauncher-modpack-browser-with-filters-modpack-ca.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.gdl.gg/github-readme/modpacks.png -->

> [!example]- Spec: GDLauncher — modpack browser
> **What:** Browsing modpacks with platform and category filters.
> **Layout:** Left filters: Platform (Curseforge, Modrinth radios), Game versions (checkboxes for snapshots/alpha/beta + select), Modloader (Forge, Fabric, Quilt), Categories (Sci-fi, Multiplayer, Mini game…). Main: search + "Sort by: Featured"; wide cards with banner art faded on the right, title, age, downloads, author, two-line description, tag icons, buttons "Explore" (outline) and "Download Latest" (blue).
> **Palette:** `#23252F` / `#1D1F26` (measured), `#2B6CB0` (est.).
> **Type:** 13 px; titles 15 px bold.
> **Components:** Faceted filters, rich result cards, two actions per card.
> **Why it works:** Filters mirror the questions a player asks (which loader? which version?).
> **Rebuild:** Faceted search UI per [[Search UX - Search Boxes, Results and Filters]].

Source: [GitHub: gorilla-devs/GDLauncher-Carbon](https://github.com/gorilla-devs/GDLauncher-Carbon)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-26-gdlauncher-mod-browser-for-an-instance-with-downlo.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.gdl.gg/github-readme/mods.png -->

> [!example]- Spec: GDLauncher — mods for an instance
> **What:** Adding mods to a specific instance (All the Mods 8).
> **Layout:** Left: instance radio list + filters; header "Go to installed mods" + instance name; cards for mods (JEI, Mouse Tweaks, Controlling) with "Explore" and a green "Downloaded" state or blue "Download".
> **Palette:** `#23252F` (measured), `#22C55E`-ish (est.) Downloaded state.
> **Type:** 13 px.
> **Components:** Context (target instance) always visible; per-card install state.
> **Why it works:** You always know which instance you are installing into.
> **Rebuild:** Install button states: Download → Downloading (progress) → Downloaded (green, disabled) → Update available (amber).

Source: [GitHub: gorilla-devs/GDLauncher-Carbon](https://github.com/gorilla-devs/GDLauncher-Carbon)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-27-gdlauncher-website-screenshot-with-hero-news-banne.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.gdl.gg/assets/website-home-app-screenshot.webp -->

> [!example]- Spec: GDLauncher — home with news hero
> **What:** The app home as shown on the project website.
> **Layout:** Windows title bar; top nav; a wide news hero ("The Trails & Tales Update is coming") with a dotted pager; search; "DEFAULT" shelf of modpack tiles (All the Mods, Create Above and Beyond, DawnCraft, Fabulously Optimized…).
> **Palette:** `#1D202B` / `#272430` (measured), `#CEC29E` art tones, blue buttons.
> **Type:** 13–14 px.
> **Components:** News hero, shelves.
> **Why it works:** News keeps the launcher feeling alive between game updates.
> **Rebuild:** News from an RSS/JSON feed with caching; never block launch on fetching news.

Source: [GitHub: gorilla-devs/GDLauncher](https://github.com/gorilla-devs/GDLauncher)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-28-x-minecraft-launcher-instance-page-with-mods-resou.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/Voxelum/xmcl-page/master/.vitepress/theme/assets/home.png -->

> [!example]- Spec: X Minecraft Launcher — instance dashboard
> **What:** XMCL (Electron/Vue, Vuetify) instance page.
> **Layout:** Left icon rail with instance avatars; header "Minecraft Legendary Edition 1.20.1-2.3", version chips (Minecraft 1.20.1, Forge 47.3.22, Playtime, Last played), green "▶ LAUNCH" split button; cards: Mods (231 enabled, icon stack, "MANAGE MODS"), Resource Packs (25 enabled), Shader Pack, Saves, Screenshots (empty "You don't have any screenshots"); "Current Version" list with a "REPAIR" button; CurseForge card.
> **Palette:** `#202020` / `#101010` (measured), `#4CAF50` (est.) launch, `#738570` text tones.
> **Type:** Roboto 13–14 px; title 20 px.
> **Components:** Summary cards per content type with counts, launch split button, repair.
> **Why it works:** A dashboard of counts per content type gives a quick health check of an instance.
> **Rebuild:** Bento-style card grid `grid-cols-2 lg:grid-cols-3` with a "Manage" link in each.

Source: [GitHub: Voxelum/x-minecraft-launcher](https://github.com/Voxelum/x-minecraft-launcher)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-29-limo-mod-manager-deployers-tab-with-enabled-status.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/limo-app/limo/HEAD/resources/showcase.png -->

> [!example]- Spec: Limo — load order table
> **What:** Limo (Qt, Linux) general-purpose mod manager, Deployers tab for Skyrim.
> **Layout:** Toolbar: Application select (Skyrim), Profile select, add buttons, search "search mods", Filters. Tabs App / Mods / Deployers / Backups. Deployer select + Deploy button. Table: row number, Status (green "Enabled" cell), Name (coloured by conflict state: orange/teal), ID, Tags (Plugin).
> **Palette:** `#24272A` / `#2B2F33` (measured), `#2E8B57`-ish (est.) Enabled cells, orange `#E0A040` (est.) conflict names.
> **Type:** 11–12 px.
> **Components:** Status cells, conflict colouring, explicit Deploy step.
> **Why it works:** Load order and conflicts are visible in one table; deploying is explicit, so changes are deliberate.
> **Rebuild:** Coloured status cell + text label; drag reordering with keyboard alternative (Alt+↑/↓).

Source: [GitHub: limo-app/limo](https://github.com/limo-app/limo)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-30-ludusavi-save-backup-tool-with-games-list-sizes-an.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/mtkennerly/ludusavi/HEAD/docs/demo-gui.gif -->

> [!example]- Spec: Ludusavi — save backup
> **What:** Ludusavi (Rust, iced) scanning and backing up game saves.
> **Layout:** Mode tabs (BACKUP MODE selected purple, RESTORE MODE, CUSTOM GAMES, OTHER); action row (red Cancel, Back up, Deselect all, filter, settings); summary "313 games | 2.91 GiB of 2.92 GiB" with chips; "Back up to:" path field + folder button; sort select; list of games as blue bars with size on the right, expandable into file trees with checkboxes; scan progress bar at the bottom with counts.
> **Palette:** `#FFFFFF` (measured 87 %), `#4473D8` blue bars (measured), `#D1CFDC` borders, `#E53935` (est.) Cancel, `#8E5CD9` (est.) active mode.
> **Type:** 13–14 px; summary 18 px.
> **Components:** Mode tabs, totals summary, expandable checkable tree, progress footer.
> **Why it works:** Totals first, details on demand; every file can be included/excluded.
> **Rebuild:** Tri-state checkboxes for folders (`indeterminate`), totals recomputed on change.

Source: [GitHub: mtkennerly/ludusavi](https://github.com/mtkennerly/ludusavi)

## Controller-first and 10-foot UIs

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-31-retrodeck-es-de-system-carousel-with-highlighted-d.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/RetroDECK/RetroDECK/main/res/screenshots/screen02.jpeg?raw=true -->

> [!example]- Spec: RetroDECK (ES-DE theme) — system/game carousel
> **What:** RetroDECK on Steam Deck, EmulationStation-DE front-end with a retro theme.
> **Layout:** Top bar with clock and "RETRODECK" wordmark; centre: "75 GAMES INCLUDING:" in neon blue/purple with featured art (DOOM 64); a horizontal carousel of system tiles (Amiga, DOS, Quake, Infocom…) with the focused tile enlarged and outlined in pink, year chips under tiles; footer bar with "POWER ON" and button hints (Menu, Select, Screensaver, Choose).
> **Palette:** `#151515` / `#282426` (measured), neon `#FF4FD8` (est.) focus, `#3A8BFF` (est.) text, `#F5C542` (est.) highlights.
> **Type:** Pixel/arcade display font for headings; 16–20 px at 1280×800.
> **Components:** Focus carousel, featured art, button-glyph footer.
> **Why it works:** One focused item, big and outlined; everything else smaller and dimmer; hints show controller buttons.
> **Rebuild:** Godot `ScrollContainer` + `HBoxContainer` with `focus_entered` → tween scale 1.0 → 1.12; Unity UI Toolkit with `:focus` USS.

Source: [GitHub: RetroDECK/RetroDECK](https://github.com/RetroDECK/RetroDECK)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-32-retrodeck-game-list-with-game-info-rating-box-art-.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/RetroDECK/RetroDECK/main/res/screenshots/screen03.jpeg?raw=true -->

> [!example]- Spec: RetroDECK — game detail carousel
> **What:** Game list for a system (OpenBOR) with details.
> **Layout:** Top-left description text block; centre "HE-MAN (2013)", Genre, Rating (hearts); right: video/screenshot preview; bottom: carousel of box arts with the focused one large; footer with many hints (Options, Menu, Select, Back, View Media, Favorites, System, Random).
> **Palette:** `#151515` / `#3A3744` (measured), `#3AD6FF`-ish (est.) text, `#FF4FD8` (est.) accents.
> **Type:** Pixel font, 14–18 px.
> **Components:** Metadata panel, media preview, box-art carousel, rich hint bar.
> **Why it works:** Controller users see what each button does in this context.
> **Rebuild:** Hint bar generated from the current input map, with glyphs swapped per controller ([[Game Input and Readability]]).

Source: [GitHub: RetroDECK/RetroDECK](https://github.com/RetroDECK/RetroDECK)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-33-opengamepadui-home-with-hero-art-and-a-carousel-of.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/ShadowBlip/OpenGamepadUI/main/docs/assets/screenshot01.png -->

> [!example]- Spec: OpenGamepadUI — home
> **What:** OpenGamepadUI (Godot-based, open source) — a console-style shell for handheld PCs.
> **Layout:** Top: search "What should you play?" and notification/help/settings icons. Full-width hero art of the focused game; a row of portrait cards across the lower third (first card partly off-screen to signal scrolling); footer: "Accept (A) Back (B)", clock, battery "94%", "Quick Access Menu".
> **Palette:** `#000000`, `#36394D` (measured), `#59BABB` teal (measured), Xbox-style green A / red B glyphs.
> **Type:** 14–18 px at 1280×800.
> **Components:** Hero art, card row, glyph footer, system status.
> **Why it works:** Built in Godot, so the whole shell is a game-engine UI with native gamepad focus.
> **Rebuild:** Godot `Control` focus neighbours; `grab_focus()` on the first card; theme overrides for focus `StyleBoxFlat` border 3 px.

Source: [GitHub: ShadowBlip/OpenGamepadUI](https://github.com/ShadowBlip/OpenGamepadUI)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-34-opengamepadui-in-game-overlay-menu-with-playing-no.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/ShadowBlip/OpenGamepadUI/main/docs/assets/screenshot02.png -->

> [!example]- Spec: OpenGamepadUI — in-game side menu
> **What:** The guide/side menu over a running game (Hollow Knight).
> **Layout:** Left panel ~20 % with "Playing Now" card (game logo in pink), stacked buttons HOME, LIBRARY, SETTINGS, POWER; game visible (blurred) on the right; footer hints and status.
> **Palette:** `#2B3346` / `#0E162C` (measured), `#D46BE0`-ish (est.) Playing Now card.
> **Type:** 13–14 px uppercase buttons.
> **Components:** Overlay side menu, current-game card.
> **Why it works:** The running game stays visible, reminding the player they can return instantly.
> **Rebuild:** Overlay with background blur of the last frame; `B` always closes.

Source: [GitHub: ShadowBlip/OpenGamepadUI](https://github.com/ShadowBlip/OpenGamepadUI)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-35-opengamepadui-library-with-tabs-installed-all-game.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/ShadowBlip/OpenGamepadUI/main/docs/assets/screenshot03.png -->

> [!example]- Spec: OpenGamepadUI — library grid
> **What:** Library with tabs and a large cover grid.
> **Layout:** Search, tabs INSTALLED / ALL GAMES (active, underlined) / FAVORITES / COLLECTIONS (with bumper hint), 6-column grid of rounded portrait covers; footer hints.
> **Palette:** `#2F2935` / `#0A0B11` (measured), white active tab.
> **Type:** 13–14 px uppercase tabs.
> **Components:** Bumper-switchable tabs (LB/RB), grid.
> **Why it works:** Tabs switch with shoulder buttons, matching console conventions.
> **Rebuild:** Map LB/RB to tab index; show the bumper glyphs at tab-row ends.

Source: [GitHub: ShadowBlip/OpenGamepadUI](https://github.com/ShadowBlip/OpenGamepadUI)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-36-duckstation-big-picture-carousel-with-tilted-cover.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/stenzek/duckstation/md-images/bigduck.png -->

> [!example]- Spec: DuckStation — Big Picture carousel
> **What:** DuckStation's controller-friendly "Big Picture" library in carousel mode.
> **Layout:** Top: "Library" with view tabs Grid / Carousel (active pill) / List, search, sort "Last Played". Centre: perspective carousel of covers tilting away on both sides, focused cover flat and large ("Spyro the Dragon"). Below: game icon, title, publisher · year, region and serial chips, time played and last played chips. Footer: button hints (Select Game, Resume Last Session, Settings, Change View, Launch Options, Search, Start Game, Back).
> **Palette:** `#18191E` / `#010511` (measured), `#6A7F3A` focused cover tones, white pills.
> **Type:** 16–18 px at 4K scaled.
> **Components:** 3D carousel, chip metadata, view switcher, rich hint footer.
> **Why it works:** "Resume Last Session" as a footer action makes the most common intent one button.
> **Rebuild:** CSS `perspective: 1200px; transform: rotateY(±35deg)` for side items; Godot `Control` with 3D-looking skew via shader or `Node3D` quads.

Source: [GitHub: stenzek/duckstation](https://github.com/stenzek/duckstation)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-37-retroarch-xmb-menu-with-horizontal-category-icons-.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/libretro/RetroArch/HEAD/docs/XMB-main-menu.jpg -->

> [!example]- Spec: RetroArch — XMB menu
> **What:** RetroArch's XMB driver (PlayStation 3 style cross-media bar).
> **Layout:** "Main Menu" title top-left, date/time top-right; a horizontal row of category icons (main, settings, favourites, history, images, music, video…) with the current one larger; a vertical list under it (Load Core with icon and description "Select which core to use.", Load Content, Show Desktop Menu, Online Updater, Information, Configuration File, Help, Restart, Quit); version bottom-left ("1.8.4 - No Core"); animated ribbon background.
> **Palette:** `#284A69` / `#3A677F` / `#1F304D` blue gradient (measured), white icons and text.
> **Type:** Sans 18–22 px.
> **Components:** Two-axis navigation (left/right = category, up/down = item), descriptions under the focused item.
> **Why it works:** Two axes map perfectly to a d-pad; description only for the focused item keeps it clean.
> **Rebuild:** Separate horizontal and vertical focus indices; animate the focused row's offset with easing.

Source: [GitHub: libretro/RetroArch](https://github.com/libretro/RetroArch)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-38-retroarch-rgui-low-resolution-text-menu-with-pixel.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/libretro/RetroArch/HEAD/docs/rgui-main-menu.jpg -->

> [!example]- Spec: RetroArch — RGUI
> **What:** RGUI, RetroArch's lightweight low-resolution menu for weak hardware.
> **Layout:** Framed box with "MAIN MENU" header; list of items with a `>` cursor and "…" on the right; help line at the bottom ("Select which core to use.") and clock.
> **Palette:** `#292929` / `#1F1E1D` (measured), `#F5C542`-ish (est.) text and frame.
> **Type:** 8×8-style pixel font.
> **Components:** Text list, cursor, help line.
> **Why it works:** Runs anywhere (even 320×240) and stays readable.
> **Rebuild:** A minimal fallback menu for low-end devices or when assets fail to load.

Source: [GitHub: libretro/RetroArch](https://github.com/libretro/RetroArch)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-39-retroarch-glui-material-style-list-with-icons-and-.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/libretro/RetroArch/HEAD/docs/glui-main-menu.jpg -->

> [!example]- Spec: RetroArch — GLUI (MaterialUI)
> **What:** RetroArch's touch-friendly MaterialUI driver.
> **Layout:** Title bar "Main Menu" with version and clock; list rows ~56 px with an icon, title and a description line; the selected row filled teal; right vertical tab rail (home, playlists, settings) with the active one highlighted.
> **Palette:** `#2D2D2D` / `#393A3A` (measured), `#479A89` teal selection (measured).
> **Type:** Roboto 16 px titles, 13 px descriptions.
> **Components:** Two-line list items, nav rail.
> **Why it works:** Large two-line rows are easy to hit by touch and to read on phones.
> **Rebuild:** Material list items (56–72 dp); same data model as the XMB view, different renderer.

Source: [GitHub: libretro/RetroArch](https://github.com/libretro/RetroArch)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-40-pegasus-front-end-with-system-tabs-game-grid-of-bo.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/mmatyas/pegasus-frontend/HEAD/etc/promo/screenshot_alpha10.jpg -->

> [!example]- Spec: Pegasus — themed front-end
> **What:** Pegasus Frontend (Qt/QML, themeable) default theme on the NES collection.
> **Layout:** Top: system logo ("Nintendo Entertainment System") with slanted system tabs (NES, SNES, GBA, Steam…). Left panel: game logo (Castlevania), developer, description, a screenshot. Right: grid of box arts (5 columns) with the focused one outlined blue.
> **Palette:** `#151617` / `#070912` (measured), `#E8282B` (est.) Nintendo red tabs, `#3A8BFF` (est.) focus outline.
> **Type:** Sans 12–14 px.
> **Components:** Themeable QML layout, logo + description panel, art grid.
> **Why it works:** Information panel updates with focus, so the grid stays purely visual.
> **Rebuild:** Separate data model from theme (Pegasus themes are QML); in web, CSS variables per system.

Source: [GitHub: mmatyas/pegasus-frontend](https://github.com/mmatyas/pegasus-frontend)

*(Screenshot `game-launcher-library-and-mod-manager-ui-reference-41-collapse-launcher-banner-with-anime-game-launcher-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/CollapseLauncher/.github/main/profile/NewBannerv2_Banner_color_20240615.webp -->

> [!example]- Spec: Collapse — branded launcher (banner)
> **What:** Banner for Collapse, an open-source WinUI 3 launcher for several gacha games (miHoYo/HoYoverse titles).
> **Layout:** Stacked app windows showing per-game backgrounds (character art), a news/event panel, QR card and buttons; right: rounded multicolour logo and "collapse" wordmark, "an advanced launcher for miHoYo games".
> **Palette:** `#E6A872` / `#8FB373` / `#E5D1A9` art tones (measured), `#020202` frame, white wordmark.
> **Type:** Rounded sans wordmark.
> **Components:** Per-game theming (background art changes per selected game), event panel.
> **Why it works:** Each game gets its own art and colours while controls stay identical.
> **Rebuild:** WinUI 3 with Mica + per-game background image; theme accent extracted from the art (e.g. dominant colour with sufficient contrast).

Source: [GitHub: CollapseLauncher/Collapse](https://github.com/CollapseLauncher/Collapse)

## Patterns across these references

| Screen | Pattern | Numbers |
|---|---|---|
| Library grid | Portrait covers, hover actions, store badge | Cover 2:3, min 120–160 px wide, gap 12–16 px; size slider (Faugus) |
| List view | Table for power users (DuckStation, Rare) | Row 28–36 px; sortable by last played / playtime |
| Game page | Hero art + one primary action + facts | Play button 44–48 px tall; ⋯ for maintenance; Uninstall last and red |
| Downloads | Live speed, current item, queue, history | Show network and disk speed, size, ETA; pause/resume per item; global mini-progress |
| Mod list | Toggle + version + author + drag order | Profiles, export/import, conflict colours, explicit deploy |
| Mod browser | Faceted filters + rich cards + detail drawer | Dependencies count before install |
| 10-foot | Carousel, big focus, glyph footer | Focus scale 1.05–1.12, 3–4 px outline, text ≥ 24 px at 1080p TV ([[Game Input and Readability]]) |
| Theming | Art provides colour, UI stays neutral | One accent for focus/primary; extract accent from art only if contrast passes |

## What great looks like (acceptance checklist)
- [ ] Library handles 1,000+ items smoothly (virtualised grid/list, lazy art loading, placeholder colours).
- [ ] Every game has art or a generated fallback (title on a colour from a hash of the name).
- [ ] Primary action per game is unambiguous: Install → Installing (progress) → Play → Update → Repair.
- [ ] Download page shows speed, ETA, queue order; downloads survive app restarts.
- [ ] Destructive actions (uninstall, delete saves) need confirmation and say what will be deleted.
- [ ] Controller mode: full focus navigation, visible focus, glyph hints that match the connected controller, `B` always backs out.
- [ ] Mod manager: profiles, export/import, conflict view, backup before deploy.
- [ ] Respects OS theme or has both themes; text over art has a scrim.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Loading every cover at full size at once | Thumbnails, lazy loading, virtualisation (`VirtualizingWrapPanel`, `content-visibility:auto`) |
| Coloured buttons for every action | Neutral secondary actions, one primary, red destructive |
| No state for "installing" or "update available" | Explicit state machine per game with matching button labels |
| Mouse-only UI shipped as "controller support" | Real focus navigation, focus visuals, gamepad input mapping |
| Hover-only actions on cards | Also reachable by keyboard/controller focus and context menu |
| Fixed dark theme with low-contrast grey text | Contrast-check `#8A8A8A`-style secondary text (≥ 4.5:1 on its surface) |
| Using publisher art without licence in marketing | Use your own screenshots with placeholder/own art for store pages; follow store asset rules |

## Worked example — a WPF game-profile launcher library

**Brief:** an example Windows utility that launches games with per-game performance profiles (resolution, overlay, process priority). References: Heroic (library + game page), Rare (per-game settings), DuckStation (list view), Watt Toolkit (Fluent page headers).

- **Shell:** left nav (Library, Profiles, Downloads, Settings), Mica backdrop, title bar integrated.
- **Library grid:** 2:3 covers 150×225 with a bottom gradient, game name, small profile chip ("Competitive"), Play on hover/focus.
- **Game page:** hero art left 40 %, right: title, store chip, last played, playtime, profile select, big Play button, ⋯ (Open folder, Verify, Remove from library).

Not run — check before use.

```xml
<!-- LibraryView.xaml (WPF, .NET 9, Fluent theme). Requires VirtualizingWrapPanel (NuGet: VirtualizingWrapPanel) -->
<UserControl x:Class="ProfileLauncher.LibraryView"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             xmlns:vwp="https://github.com/sbaeumlisberger/VirtualizingWrapPanel">
  <Grid Margin="24">
    <Grid.RowDefinitions><RowDefinition Height="Auto"/><RowDefinition Height="*"/></Grid.RowDefinitions>
    <DockPanel Margin="0,0,0,16">
      <TextBlock Text="Library" FontSize="28" FontWeight="SemiBold" VerticalAlignment="Center"/>
      <TextBox x:Name="Search" Width="280" Margin="16,0,0,0" DockPanel.Dock="Right" Tag="Search games"/>
      <Slider x:Name="TileSize" Minimum="120" Maximum="220" Value="150" Width="140" DockPanel.Dock="Right"
              ToolTip="Cover size" AutomationProperties.Name="Cover size"/>
    </DockPanel>
    <ListBox Grid.Row="1" ItemsSource="{Binding Games}" SelectedItem="{Binding Selected}"
             BorderThickness="0" Background="Transparent"
             VirtualizingPanel.IsVirtualizing="True" VirtualizingPanel.VirtualizationMode="Recycling"
             ScrollViewer.HorizontalScrollBarVisibility="Disabled">
      <ListBox.ItemsPanel>
        <ItemsPanelTemplate><vwp:VirtualizingWrapPanel SpacingMode="Uniform"/></ItemsPanelTemplate>
      </ListBox.ItemsPanel>
      <ListBox.ItemTemplate>
        <DataTemplate>
          <Grid Width="{Binding Value, ElementName=TileSize}" Margin="6" AutomationProperties.Name="{Binding Title}">
            <Border CornerRadius="8" ClipToBounds="True" Height="{Binding Value, ElementName=TileSize, Converter={StaticResource TwoByThree}}">
              <Grid>
                <Image Source="{Binding CoverThumb, IsAsync=True}" Stretch="UniformToFill" RenderOptions.BitmapScalingMode="HighQuality"/>
                <Border VerticalAlignment="Bottom" Height="64">
                  <Border.Background>
                    <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                      <GradientStop Color="#00000000" Offset="0"/><GradientStop Color="#CC000000" Offset="1"/>
                    </LinearGradientBrush>
                  </Border.Background>
                </Border>
                <StackPanel VerticalAlignment="Bottom" Margin="8">
                  <TextBlock Text="{Binding Title}" Foreground="White" FontWeight="SemiBold" TextTrimming="CharacterEllipsis"/>
                  <TextBlock Text="{Binding ProfileName}" Foreground="#CCFFFFFF" FontSize="11"/>
                </StackPanel>
              </Grid>
            </Border>
          </Grid>
        </DataTemplate>
      </ListBox.ItemTemplate>
    </ListBox>
  </Grid>
</UserControl>
```

Notes: `TwoByThree` is a small `IValueConverter` returning `width * 1.5`; covers are pre-scaled thumbnails (decode with `DecodePixelWidth` = tile width × DPI scale) so 1,000 games stay fast; focus visuals come from the Fluent theme (`FocusVisualStyle`) and must stay visible for keyboard and controller (XInput mapped to arrow keys).

## Second worked example — a Godot 4 couch-mode library for an indie game collection

**Brief:** a 10-foot "collection" screen inside an example indie game anthology (several mini-games). References: OpenGamepadUI (Godot shell), RetroDECK (carousel + hint footer), DuckStation Big Picture (Resume last session).

- **Layout at 1920×1080:** hero art fills the background; title 48 px; one carousel row of 300×400 cards at y≈640; footer 64 px with glyph hints.
- **Focus:** scale 1.0 → 1.1 over 0.15 s with `TRANS_BACK`/`EASE_OUT`, 4 px outline `#FFD166`, background crossfade 0.25 s.
- **Input:** left/right moves focus; `A` plays; `X` resume last; `Y` details; `B` back; LB/RB jump 5.

Not run — check before use.

```gdscript
# CollectionScreen.gd — Godot 4.x
extends Control

@export var games: Array[Dictionary] = []   # {title, cover: Texture2D, hero: Texture2D, scene: String}
@onready var row: HBoxContainer = $Carousel/Row
@onready var hero: TextureRect = $Hero
@onready var title_label: Label = $Title

const FOCUS_SCALE := Vector2(1.1, 1.1)

func _ready() -> void:
	for i in games.size():
		var card := TextureButton.new()
		card.texture_normal = games[i].cover
		card.custom_minimum_size = Vector2(300, 400)
		card.ignore_texture_size = true
		card.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_COVERED
		card.focus_mode = Control.FOCUS_ALL
		card.pivot_offset = card.custom_minimum_size / 2
		card.focus_entered.connect(_on_focus.bind(i, card))
		card.focus_exited.connect(_on_blur.bind(card))
		card.pressed.connect(_play.bind(i))
		row.add_child(card)
	if row.get_child_count() > 0:
		row.get_child(0).grab_focus()

func _on_focus(i: int, card: Control) -> void:
	create_tween().tween_property(card, "scale", FOCUS_SCALE, 0.15).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	title_label.text = games[i].title
	var t := create_tween()
	t.tween_property(hero, "modulate:a", 0.0, 0.12)
	t.tween_callback(func(): hero.texture = games[i].hero)
	t.tween_property(hero, "modulate:a", 1.0, 0.13)
	$Carousel.ensure_control_visible(card)

func _on_blur(card: Control) -> void:
	create_tween().tween_property(card, "scale", Vector2.ONE, 0.12)

func _play(i: int) -> void:
	get_tree().change_scene_to_file(games[i].scene)

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_page_down") or event.is_action_pressed("bumper_right"):
		_jump(5)
	elif event.is_action_pressed("ui_page_up") or event.is_action_pressed("bumper_left"):
		_jump(-5)

func _jump(delta: int) -> void:
	var focused := get_viewport().gui_get_focus_owner()
	var idx := clampi(focused.get_index() + delta, 0, row.get_child_count() - 1) if focused and focused.get_parent() == row else 0
	row.get_child(idx).grab_focus()
```

Draw the focus outline with a theme `StyleBoxFlat` (`border_width_* = 4`, `border_color = #FFD166`, `corner_radius_* = 12`) assigned to the button's `focus` style, and swap footer glyph textures when the last input device changes ([[Game Input and Readability]]).

## FAQ

**Portrait or landscape covers?** Portrait (2:3) for libraries (Steam's library capsule is 600×900); landscape for news, collections and indie stores (itch's cover is 315×250 ratio). Support both with per-source aspect ratios.

**Where do I get cover art legally?** From the store APIs the user is signed into, from the user's own files, or community art databases whose terms allow it (check terms and attribution). Don't bundle publisher art in your installer.

**Grid or list by default?** Grid for < 200 games and visual browsing; list with sortable columns for large collections, emulators and mod managers. Offer both and remember the choice.

**How do I support controllers in a desktop launcher?** Map XInput/SDL to focus navigation, make every action reachable by focus, show focus clearly, and add a dedicated "Big Picture" mode with larger type rather than scaling the desktop UI.

**Should the launcher stay open while the game runs?** Minimise to tray or close on launch (setting), track playtime by watching the process, and restore on exit with a summary ("Played 1 h 12 m").

**How do I show mod conflicts?** Colour + icon in the list (Limo), a conflict detail view listing overridden files, and an explicit load order editor with keyboard reordering.

## Pitfalls
- **Copyrighted cover art in your own marketing screenshots** — use your own or properly licensed art.
- **Anti-cheat and terms of service:** launchers that inject overlays or modify game files can trigger anti-cheat; check each game's rules ([[Anti-Cheat Compatibility Checklist]] and [[Overlays, FPS Counters and Anti-Cheat Safety]]).
- **Some references are Linux-first (GTK/Qt)**; when building for Windows, translate the structure into Fluent, not the GNOME visuals.
- **Context menus with 15+ items** (Watt Toolkit) become hard to scan; group and move rare items into a details page.

## Unverified / changes fast
- Steam library capsule size 600×900 is from Steamworks asset guidelines as remembered; check current Steamworks "Library assets" docs before producing art.
- VirtualizingWrapPanel package name and XML namespace — check the NuGet page for the current version.
- Some projects here are archived or slow-moving (GameHub, GDLauncher legacy, Rare's original repo); the screens remain good references.

## Real-world references
- [[Steam Tools Build Guide]] · [[Game-Adjacent Tools Build Guide]] · [[Launchers, Capture and Integrations]] · [[Gaming and Social App Teardowns]]
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — more repos to study.
- [[Game Input and Readability]] · [[Game Menus Inventory Shop and Onboarding]] · [[Game Menus Shops and Inventory References]]
- [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] — performance for big libraries.

## Sources
- Each image's GitHub repository README or official asset host (links under each image), confirmed to download on 2026-12-01.

## Related
- [[UI References MOC]] · [[Desktop and Tray App UI References]] · [[Sleek Desktop App UI References]]
- [[Sleek Game and Roblox UI References]] · [[Game HUD References]] · [[Mobile Game UI References]]
- [[Terminal and TUI App UI References]] · [[Browser Extension UI References]] · [[AI Chat and Assistant Interface References]]
