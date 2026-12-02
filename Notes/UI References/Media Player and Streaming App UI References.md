---
created: 2026-12-01
updated: 2026-11-30
tags: [ui-reference, media-player, music, video, streaming, podcast, now-playing, jellyfin, subsonic]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "34 music, video and podcast player references with images and written specs (Feishin, Supersonic, Navidrome, Tauon, Nuclear, Harmonoid, Spotube, Namida, Finamp, Musify, Findroid, Streamyfin, Fladder, Stremio, Jellyfin Desktop, IINA, AntennaPod, LibreTube), covering library grids, album pages, now-playing, lyrics, queues, player bars, video detail pages and plugin stores, with hex palettes and React/Tailwind, SwiftUI, Compose and Roblox rebuild hints."
use-when: ["designing a music, podcast, audiobook or video player app", "building a persistent player bar, mini-player or full-screen now-playing view", "laying out a media library grid, album/artist page or episode list", "designing a 'continue watching' home screen or a video details page", "adding lyrics, queue or related tabs to a player", "building an in-game radio, jukebox or boombox UI"]
stack: [html, css, tailwind, react, swiftui, kotlin, compose, flutter, luau, roblox]
level: intermediate
verified: 2026-12-01
---

# Media Player and Streaming App UI References

Screens from open-source music, video and podcast players, each with a written spec. Media apps share one hard problem: **the content is the colour**. Album art and posters are loud, unpredictable and different on every screen, so the chrome around them must be quiet, the type must survive on top of any image, and the playback controls must stay in one place no matter where the user browses. These references show how real apps solve that. Part of [[UI References MOC]].

> [!summary] TL;DR
> - **Three-zone desktop layout is the standard:** left sidebar (library + playlists), centre content (grid or list), **full-width player bar pinned to the bottom** (track info left, transport centre, volume/queue/lyrics right). Feishin, Supersonic, Navidrome, Tauon, Nuclear and Harmonoid all use it.
> - **Mobile uses a mini-player docked above the bottom tab bar** (Namida, Harmonoid iOS, Finamp, AntennaPod, Musify); tapping it expands to a full-screen now-playing sheet.
> - **Neutral chrome, art-driven colour:** dark greys `#0C0C0C`–`#23272A` (desktop), one accent for "now playing" and the progress fill. Several apps derive a tint from the current artwork (Feishin full-screen, Supersonic now-playing, Finamp "adaptive theme").
> - **Album/detail page = hero header** (big art left, type label "ALBUM", huge title, meta line, Play / Next / Last buttons), then a numbered track table. Video equivalent: backdrop image, logo or title, meta chips, a wide **Resume** button with progress baked into it (Fladder, Findroid).
> - **Lyrics are typography:** current line bold and full-white, past/future lines dimmed to 40–60 %, centred or left-aligned big type (Feishin, Nuclear).
> - **Video "continue watching" rails** always show a thin progress bar on the thumbnail and an episode code (S1:E5).

## Use this note when
- You are designing a music, podcast, audiobook, radio or video player, or the playback part of a bigger app (a course app, a meditation app, a Discord music bot dashboard).
- You need a reference for a player bar, mini-player, now-playing screen, lyrics view, queue, library grid or video details page.
- You are building an in-game radio, jukebox or boombox UI in Roblox or another engine.
- Read instead: [[Game Launcher, Library and Mod Manager UI References]] for game libraries and couch (10-foot) mode; [[Sleek Mobile App UI References]] and [[Mobile App UI References]] for general mobile patterns; [[Desktop and Tray App UI References]] for tray mini-players; [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]] for the bot side of music playback; [[Audio and Sound Design on Roblox]] for the Roblox audio engine.

All images below are from the projects' own GitHub READMEs, store-listing metadata in the repo, or the official project site, and were checked to load on 2026-12-01. Hex values were measured from each image (dominant colours, 6-colour quantise); accents read by eye are marked "(est.)". Album art and film posters belong to their owners; the specs describe the app chrome only.

## Desktop music players (sidebar + grid + player bar)

*(Screenshot `media-player-and-streaming-app-ui-references-01-feishin-album-detail-page-with-sidebar-playlists-a.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/jeffvli/feishin/HEAD/media/preview_album_detail.png -->

> [!example]- Spec: Feishin — album detail
> **What:** Feishin (Electron, self-hosted Navidrome/Jellyfin client) showing one album.
> **Layout:** Left sidebar ~260 px: search field, back/forward arrows, "My Library" group (Home, Tracks, Albums, Artists, Settings), "Playlists" group with + and view toggles, each playlist row = 36 px square cover + name + "♫ 20 · ⏱ 1h 4m" meta; server switcher pinned at the sidebar bottom ("Navidrome Demo · Music Library"). Content: 160 px cover left, then type label "ALBUM", 44 px bold title, meta line "9 tracks · 30m 41s · 5077 plays", artist, then three pill buttons Play / Next / Last. Star rating, heart and ⋯ on the right. Below: filter field and a numbered track table (#, Title, duration, heart) with genre chips and external links in a right column. Bottom player bar ~72 px across the full width.
> **Palette:** `#0C0C0C` app background, `#141414` sidebar/active surfaces, `#090909` title bar, `#454343` borders/dim text, white text, blue `#3B82F6` (est.) for the playing track title and filled heart, amber `#F5B301` (est.) rating stars.
> **Type:** Poppins-style geometric sans; title 40–44 px bold, body 13 px, uppercase 11 px labels ("ALBUM", "GENRE").
> **Components:** Outline pill buttons with icon + label, star rating, playlist rows with duration meta, numbered track table, transport cluster (stop, shuffle, prev, play, next, repeat, queue), progress bar with elapsed/total, right cluster (rating, "AUTO DJ", lyrics, heart, queue, volume).
> **Why it works:** Everything that changes (art, title) is in the hero; everything stable (navigation, transport) is pinned. The currently playing row is shown only by colour, so the table stays calm.
> **Rebuild:** CSS grid `grid-template: "side main" 1fr "bar bar" 72px / 260px 1fr; height: 100dvh`. Hero: `flex gap-6 items-end`, title `text-5xl font-bold tracking-tight`. Buttons: `rounded-full border border-white/15 px-4 h-9`.

Source: [GitHub: jeffvli/feishin](https://github.com/jeffvli/feishin)

*(Screenshot `media-player-and-streaming-app-ui-references-02-feishin-full-screen-player-with-blurred-art-tinted.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/jeffvli/feishin/HEAD/media/preview_full_screen_player.png -->

> [!example]- Spec: Feishin — full-screen player with lyrics
> **What:** The expanded now-playing view with synced lyrics.
> **Layout:** Two columns over a full-bleed gradient. Left: square cover ~330 px, then title (bold, 20 px), album, artist (small caps), format chips "FLAC · 2024". Right: a rounded panel ~60 % width with tabs UP NEXT / RELATED / LYRICS / VISUALIZER (active tab underlined), lyrics centred inside. Three small icon buttons top-left (collapse, settings, options). Player bar unchanged at the bottom.
> **Palette:** Background gradient from the artwork: `#55617D` → `#222530` → `#101114`; panel `#1A1D27` at ~80 % opacity; current lyric line `#FFFFFF` bold, others `#77839E` (measured) at lower weight.
> **Type:** Lyrics 22–24 px semibold, centred; current line full white.
> **Components:** Tabbed side panel, synced lyrics with "Provided by …" credit line (dimmer), format chips.
> **Why it works:** The art-derived gradient makes each song feel different while all text stays on a predictable dark panel, so contrast never depends on the cover.
> **Rebuild:** Extract 2–3 colours from the cover (e.g. `node-vibrant`, Android `Palette`, or a 1×1 downscale), set `--bg-from/--bg-to`, then `background: linear-gradient(180deg, var(--bg-from), var(--bg-to))`. Panel `bg-black/40 backdrop-blur rounded-xl`. Lyrics: `aria-current="true"` on the active line; animate `opacity` and `scale(1.02)` over 200 ms.

Source: [GitHub: jeffvli/feishin](https://github.com/jeffvli/feishin)

*(Screenshot `media-player-and-streaming-app-ui-references-03-feishin-album-artist-page-with-blurred-banner-abou.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/jeffvli/feishin/HEAD/media/preview_album_artist_detail.png -->

> [!example]- Spec: Feishin — artist page
> **What:** Album artist page with bio and discography.
> **Layout:** Same hero as the album page (type label "ALBUM ARTIST", 44 px name, "3 albums · 9 tracks"), with a blurred, darkened band-photo backdrop behind the hero. Then a row of text links (VIEW DISCOGRAPHY, VIEW ALL TRACKS, ARTIST RADIO), "External links", an "About" heading with a clamped bio and a chevron to expand, then "Album 3" section with search, sort ("Release Date") and 3 album cards (cover + count badge).
> **Palette:** `#0C0C0C` base, `#262222` backdrop tint (measured from the blurred photo), `#615958` dim text, white headings, blue count badge `#3B82F6` (est.).
> **Type:** Section heading 24 px bold; bio 13 px regular, 4-line clamp.
> **Components:** Blurred hero backdrop, clamp-and-expand bio, section header with count pill, album cards with selected outline.
> **Why it works:** The blurred photo gives the page identity without hurting legibility; the bio is clamped so the discography stays above the fold.
> **Rebuild:** Hero backdrop: `<img class="absolute inset-0 object-cover blur-2xl opacity-40 scale-110">` + `bg-gradient-to-b from-transparent to-[#0C0C0C]`. Bio: `line-clamp-4` with a "Show more" button toggling it.

Source: [GitHub: jeffvli/feishin](https://github.com/jeffvli/feishin)

*(Screenshot `media-player-and-streaming-app-ui-references-04-feishin-smart-playlist-query-editor-with-rules-and.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/jeffvli/feishin/HEAD/media/preview_smart_playlist.png -->

> [!example]- Spec: Feishin — smart playlist editor
> **What:** A rules-based playlist builder above the results.
> **Layout:** Playlist hero (type "PLAYLIST", title "My List"). Toolbar row (sort, search, refresh, ⋯ left; collapse, grid/list, settings right). Collapsible "Query Editor" card: "Match all" select, rule row (field "Album Artist" · operator "Contains" · value), Sort + Order selects, Limit field, and Preview / Save As / Save And Replace actions top-right (the destructive one in red). Results table below with cover thumbnails, Title/Artist stacked, Album, Genre, Year, heart. Large now-playing art fills the sidebar bottom.
> **Palette:** `#0C0C0C` base, `#0F0C0B`/`#464444` field fills and borders, white text, red `#EF4444` (est.) for "Save And Replace", blue playing indicator.
> **Type:** 13 px fields, 11 px uppercase column heads.
> **Components:** Rule builder (field/operator/value selects + add row), preview action, collapsible card, table with album thumbnails.
> **Why it works:** The rules and the result are on one screen, so users see the effect of each rule immediately; the destructive save is coloured differently from the safe one.
> **Rebuild:** Rule row as `grid grid-cols-[160px_140px_1fr_auto] gap-2`. Store rules as JSON (`{field, op, value}`); debounce preview by 300 ms.

Source: [GitHub: jeffvli/feishin](https://github.com/jeffvli/feishin)

*(Screenshot `media-player-and-streaming-app-ui-references-05-supersonic-light-album-grid-with-an-album-filter-p.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/supersonic-app/supersonic/main/res/screenshots/AlbumsView.png -->

> [!example]- Spec: Supersonic — album grid with filters (light)
> **What:** Supersonic (Go + Fyne, Subsonic/Jellyfin client) album grid in light mode with the filter popover open.
> **Layout:** Top toolbar: home/back/forward/refresh left, a centred row of icon tabs (headphones, favourites, explore, artists, genres, playlists, tracks, radio), search and settings right. Page title "Albums" + sort select ("Random"). Grid of 5 columns, square covers ~135 px with title (blue, bold, ellipsis) and artist (blue, regular) below. Filter popover anchored to a funnel button: "Year from [2000] to [ ]", Is favourite / Is not favourite checkboxes, Genres "(27 selected)" with filter field, All / None buttons and a scrolling checklist. Player bar at the bottom on a light grey band.
> **Palette:** `#FAF7FA` window, `#E6E5E8` player bar and toolbar, `#FEFEFE` popover, blue `#3550D8` (est.) links and active tab, `#0A0404` text.
> **Type:** System sans (Fyne default), 13–14 px; album titles bold.
> **Components:** Icon-tab toolbar, sort select, filter popover with range inputs and tri-state genre list, grid cards.
> **Why it works:** Filters live in a popover rather than a permanent sidebar, so the grid keeps 5 columns; the "(27 selected)" count tells users what the filter is doing.
> **Rebuild:** Grid `grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 24px 16px`. Popover: Radix `Popover` with a `max-h-80 overflow-auto` checklist.

Source: [GitHub: supersonic-app/supersonic](https://github.com/supersonic-app/supersonic)

*(Screenshot `media-player-and-streaming-app-ui-references-06-supersonic-now-playing-view-with-large-art-and-pla.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/supersonic-app/supersonic/main/res/screenshots/NowPlayingView.png -->

> [!example]- Spec: Supersonic — now playing + queue
> **What:** The now-playing page: art on the left, queue on the right, art-tinted background.
> **Layout:** Background gradient from the cover (teal-grey top → near-black bottom). Left: cover ~330 px, title, artist, album (blue link), heart + 3-of-5 star rating. Right: rounded dark panel with tabs Play Queue / Lyrics / Related; queue rows = index, 40 px thumb, title + artist, duration; current row marked with a blue ▶ instead of its index. Status line above the bar: "Paused (15/16) 1:03/3:29 · MP3 44.1 kHz, 320 kbps | Total time: 67:23".
> **Palette:** `#313E46` → `#23272A` → `#060606` gradient (measured), `#A3A98D` art-derived tint, blue `#3B82F6` (est.) active tab underline and links, white text.
> **Type:** 14 px titles, 12 px meta.
> **Components:** Tabbed queue panel, rating stars, technical status line (codec, bitrate) for audiophiles.
> **Why it works:** The technical line serves power users without cluttering the main view; the ▶ replacing the index number is a strong, cheap "current item" marker.
> **Rebuild:** Queue row `grid grid-cols-[28px_40px_1fr_auto] items-center gap-3`; current row shows `<PlayIcon/>` in column 1 and `aria-current="true"`.

Source: [GitHub: supersonic-app/supersonic](https://github.com/supersonic-app/supersonic)

*(Screenshot `media-player-and-streaming-app-ui-references-07-supersonic-artist-page-with-bio-play-discography-b.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/supersonic-app/supersonic/main/res/screenshots/ArtistView.png -->

> [!example]- Spec: Supersonic — artist page with track table (dark)
> **What:** Artist header card plus a "Top Tracks" table.
> **Layout:** Header card: photo 150 px, name 22 px, bio paragraph, "Similar Artists:" link, buttons (heart, Play Discography, Play Artist Radio, ⋯). Tabs "Discography | Top Tracks". Table columns: #, Title / Artist (stacked, artist in blue), Album (blue link), Time, Year, Fav. (heart), Plays, Bitrate. Selected row highlighted in navy with a ▶.
> **Palette:** `#0F0F0F` window, `#181C22` header card, `#1D242F` table header, navy `#1E3A6E` (est.) selected row, blue `#4C8BF5` (est.) links.
> **Type:** 14 px rows, bold column headers.
> **Components:** Data table with numeric columns right-aligned, heart toggle per row, segmented tabs.
> **Why it works:** Numbers (Time, Year, Plays, Bitrate) are right-aligned and tabular, so the eye can scan columns; links are the only blue thing.
> **Rebuild:** `font-variant-numeric: tabular-nums` on numeric cells; `text-right` for Time/Plays; row height 52 px with 40 px thumbs.

Source: [GitHub: supersonic-app/supersonic](https://github.com/supersonic-app/supersonic)

*(Screenshot `media-player-and-streaming-app-ui-references-08-navidrome-web-ui-album-grid-with-play-queue-panel-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/navidrome/navidrome/master/.github/screenshots/ss-desktop-player.png -->

> [!example]- Spec: Navidrome — web album grid with queue
> **What:** Navidrome's web UI (React-Admin + Material UI) showing random albums and an open play queue.
> **Layout:** Blue app bar "Navidrome - Albums - Random" with refresh and user menu. Left nav (Albums: All, Random, Starred, Recently Added, Recently Played, Most Played; Library: Artists, Songs, Playlists), active item bold. Content: search field, "ADD FILTER" and grid/list toggles, 6-column cover grid. Play queue panel overlaid bottom-right (title "Play Queue / 11", rows with artist and ✕). Player bar: cover, title, progress line with green knob, transport, star, volume, queue count.
> **Palette:** `#303131` content, `#020202` player bar, blue `#4285F4` (est.) app bar, green `#1DB954`-like (est.) progress and current queue row, `#CCCFD3` text.
> **Type:** Roboto 14 px (Material).
> **Components:** Material app bar, nested nav lists with icons, overlaid queue drawer, react-jinke-music-player style bar.
> **Why it works:** Standard Material patterns make a self-hosted server feel familiar; the queue overlays rather than reflows the grid.
> **Rebuild:** MUI `Drawer variant="permanent"` + `ImageList cols={6}`; queue as a `Paper` fixed bottom-right `w-[420px] max-h-[60vh]`.

Source: [GitHub: navidrome/navidrome](https://github.com/navidrome/navidrome)

*(Screenshot `media-player-and-streaming-app-ui-references-09-navidrome-mobile-web-player-overlay-with-circular-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/navidrome/navidrome/master/.github/screenshots/ss-mobile-player.png -->

> [!example]- Spec: Navidrome — mobile web full player
> **What:** The same web app on a phone with the full-screen player open over the grid.
> **Layout:** Dark scrim over the album grid; title "perenne - Juan RIOS" in lilac at the top with ✕; artist name between em-dashes; a large **circular** cover (~70 % width); progress bar with green knob and times; big transport (prev, play in white circle, next); secondary row (queue, star, add-to-queue).
> **Palette:** Scrim `#111111` at ~85 %, `#202428` surfaces, white controls, green `#4CAF50` (est.) progress.
> **Type:** 18 px title, 13 px times.
> **Components:** Circular art (vinyl metaphor), overlay player, secondary action row.
> **Why it works:** A web app gets a native-feeling player by overlaying rather than navigating, so closing it returns to the exact scroll position.
> **Rebuild:** `position: fixed; inset: 0; background: rgb(0 0 0 / .85)`; art `rounded-full aspect-square w-[70vw]`; trap focus inside while open.

Source: [GitHub: navidrome/navidrome](https://github.com/navidrome/navidrome)

*(Screenshot `media-player-and-streaming-app-ui-references-10-tauon-music-box-with-art-and-metadata-panel-colour.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://tauonmusicbox.rocks/_astro/main-screen.C2kzKk6w_Zwao8B.webp -->

> [!example]- Spec: Tauon — three-pane classic player
> **What:** Tauon (Python/SDL desktop player) in its default dark purple theme.
> **Layout:** Tabs at the top ("Default", "Music" playlists + "+"), a mini spectrum visualiser top-right. Left pane: cover, then a two-column metadata table (Title, Artist, Album, Album Artist, Date, Track, Duration, Codec, Bitrate, Sample rate, Comment). Centre: playlist grouped by album with grey group headers ("Alex G – Headlights (2025)"), rows "artist title … duration". Right: large art/visual area. Bottom bar: small art, title, heart, transport, progress, time in yellow, shuffle/repeat, volume, menu.
> **Palette:** `#30282F` panels, `#1F1725` playlist, artist names in lilac `#A87DC6` (measured), titles in cyan `#7FD8E8` (est.), playing time yellow `#D8D860` (est.), group headers `#8A8090` (est.).
> **Type:** Noto Sans 13–14 px; metadata labels bold.
> **Components:** Album-grouped playlist, metadata inspector, playlist tabs, mini visualiser.
> **Why it works:** Old-school "foobar2000" density for people with big local libraries: every tag visible, no navigation needed.
> **Rebuild:** Use two text colours per row (artist vs title) instead of two columns; group headers as `position: sticky` rows.

Source: [Tauon Music Box: official site](https://tauonmusicbox.rocks/)

*(Screenshot `media-player-and-streaming-app-ui-references-11-nuclear-neo-brutalist-pink-album-page-with-track-t.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/nukeop/nuclear/HEAD/packages/docs/.gitbook/assets/album.png -->

> [!example]- Spec: Nuclear — neo-brutalist album page
> **What:** Nuclear (Electron, plugin-based player) album page in its pink neo-brutalist theme.
> **Layout:** Top bar: logo, back/forward square buttons, wide search field, QR and theme toggle. Left nav (Dashboard, Favorite albums, Favorite tracks, Favorite artists, Playlists, History, Sources; Preferences at the bottom). Centre: a pink card hero with a black 2 px outline, cover, title 40 px black, "by The Velvet Circuit", three chips (GENRE, YEAR, TRACKS). Play and + square buttons, then a bordered table (heart, Artist, Title, Duration). Right: queue of cards with thumb, title, artist, duration; current one filled pink. Thin pink progress strip above the player bar.
> **Palette:** `#FFFFFF` base, `#F0E6E8`/`#FBDADF` pink surfaces, `#BC7C87` (measured) deeper pink, black `#000000` outlines and text, hot pink `#F0507A` (est.) heart and active play.
> **Type:** Heavy grotesque (Space Grotesk / Archivo style) for titles, 13 px body.
> **Components:** 2 px black borders with offset shadows, square icon buttons, chip labels with tiny caps suffix ("GENRE"), card queue.
> **Why it works:** A strong, consistent visual language (outline + flat pink) makes the app memorable while staying readable; the queue as cards doubles as a mini-library.
> **Rebuild:** `border-2 border-black shadow-[3px_3px_0_#000] rounded-md bg-pink-100`; buttons the same with `active:translate-x-[3px] active:translate-y-[3px] active:shadow-none`.

Source: [GitHub: nukeop/nuclear](https://github.com/nukeop/nuclear)

*(Screenshot `media-player-and-streaming-app-ui-references-12-nuclear-lyrics-view-with-big-bold-lines-and-curren.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/nukeop/nuclear/HEAD/packages/docs/.gitbook/assets/lyrics.png -->

> [!example]- Spec: Nuclear — lyrics view
> **What:** Full-pane synced lyrics.
> **Layout:** Toolbar: "Stanza" select, A−/A+ size buttons, "Auto-scroll" toggle, a −/0.0 s/+ offset stepper. Lyrics fill the centre, left-aligned, 26–28 px bold. Current line black with a pink highlighter underline; past lines faded grey, future lines mid-grey. Queue stays on the right.
> **Palette:** `#FFFFFF` background, `#000000` current line, `#BFBBBC`/`#968386` (measured) faded lines, pink `#F5A3B5` (est.) highlight.
> **Type:** Heavy grotesque 26–28 px, tight leading.
> **Components:** Font-size buttons, auto-scroll toggle, timing offset stepper (fixes badly synced lyrics), highlighter mark.
> **Why it works:** User controls for size and sync offset solve the two real complaints about lyrics (too small, out of time).
> **Rebuild:** Lines as `<p>` with `transition-colors`; offset stored per track; `scrollIntoView({block: "center", behavior: reducedMotion ? "auto" : "smooth"})`.

Source: [GitHub: nukeop/nuclear](https://github.com/nukeop/nuclear)

*(Screenshot `media-player-and-streaming-app-ui-references-13-nuclear-settings-plugin-store-with-filter-chips-an.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/nukeop/nuclear/HEAD/packages/docs/.gitbook/assets/plugin-store.png -->

> [!example]- Spec: Nuclear — plugin store in settings
> **What:** Settings modal on the Plugins page, Store tab.
> **Layout:** Modal with a left settings nav (SETTINGS: Appearance, General, History, Integrations, Playback, Plugins, Updates; APP: Key Shortcuts, Plugins, Themes, Logs, What's New; social icons and version "v1.49.1 (d6bf0072c)" at the bottom). Right: "Plugins" title, Installed / Store segmented tabs, search field, category chips (All, Streaming, Metadata, Lyrics, Scrobbling, Dashboard, Playlists, Discovery, Other), plugin cards (name, "by author", version pill black, category pills cyan, one-line description, Install or disabled "Installed" button).
> **Palette:** `#FBDADF` modal pink, `#FFFFFF` cards, `#000000` outlines, cyan `#7FE3E3` (est.) category pills, pink `#F06A8A` (est.) Install button.
> **Type:** 18 px bold plugin names, 13 px descriptions.
> **Components:** Category chip filter, version pill, installed state as disabled button (keeps the layout stable).
> **Why it works:** Installed state uses the same button slot, so the list doesn't jump; version and categories are visible before install.
> **Rebuild:** Card `flex justify-between items-center border-2 border-black rounded-md p-3`; button `disabled:opacity-50`. See [[Browser Extension UI References]] for more store-card patterns.

Source: [GitHub: nukeop/nuclear](https://github.com/nukeop/nuclear)

*(Screenshot `media-player-and-streaming-app-ui-references-14-harmonoid-macos-dark-album-grid-with-top-text-tabs.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/harmonoid/harmonoid/screenshots/macos/dark-2/0.webp -->

> [!example]- Spec: Harmonoid — desktop album grid
> **What:** Harmonoid (Flutter) on macOS, dark theme, albums tab.
> **Layout:** No sidebar: big uppercase text tabs across the top (ALBUMS, TRACKS, ARTISTS, FOLDERS, PLAYLISTS; active in white, rest grey), search field and three icons right. Action row "▶ Play all · ⤮ Shuffle" (accent) and "Sort by: A to Z ▾ · Order: Ascending ▾". 8-column grid of square covers with a dark caption strip (title bold, "Artist · Year"). Floating purple refresh FAB bottom-right. Player bar: cover, title, "MP3 · 31 kb/s · 44.1 kHz · Stereo", circular play button, progress with times, queue/lyrics/volume icons.
> **Palette:** `#000000` / `#171516` backgrounds, `#373435` caption strips and bar, accent violet `#8B7CF6` (est.) for Play all, sort values and FAB, `#9F9485` dim text.
> **Type:** Inter-like 13 px; tabs 18 px medium uppercase.
> **Components:** Text tabs, sort/order dropdown links, caption-strip cards, FAB, technical format line.
> **Why it works:** Top tabs free the full width for the grid; the caption strip guarantees text contrast regardless of cover colour.
> **Rebuild:** Card = cover + `bg-neutral-800 px-2 py-1.5` caption; `truncate` on title. Flutter: `GridView.builder` with `SliverGridDelegateWithMaxCrossAxisExtent(maxCrossAxisExtent: 180)`.

Source: [GitHub: harmonoid/harmonoid](https://github.com/harmonoid/harmonoid)

## Mobile music and podcast players

*(Screenshot `media-player-and-streaming-app-ui-references-15-harmonoid-ios-light-album-grid-with-search-bar-min.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/harmonoid/harmonoid/screenshots/ios/light-3/0.webp -->

> [!example]- Spec: Harmonoid — iOS light albums
> **What:** The same app on iPhone, light theme.
> **Layout:** Rounded search bar at the top with list-view and ⋯ icons. "100 Albums" count left, "↑ A to Z" sort right. 2-column grid of large covers with a light caption block (title 22 px semibold, "Artist · Year"). Small refresh FAB. Mini-player docked above the tab bar: cover, title + artist, pause; a thin progress line on its top edge. Tab bar: Albums (active pill), Tracks, Artists, Folders, Playlists.
> **Palette:** `#E8EBF4` page, `#FBFAFF` cards, `#43403E` text, `#95A5AA` secondary, active-tab pill `#DCE3F5` (est.).
> **Type:** SF-like 22 px album titles (large for a grid), 14 px meta.
> **Components:** Material 3 navigation bar with pill indicator, mini-player with progress hairline, count + sort header.
> **Why it works:** The progress hairline on the mini-player gives "something is playing" feedback without taking space.
> **Rebuild:** SwiftUI: `.safeAreaInset(edge: .bottom) { MiniPlayer() }` above the `TabView`; Compose: `Scaffold(bottomBar = { Column { MiniPlayer(); NavigationBar { … } } })`.

Source: [GitHub: harmonoid/harmonoid](https://github.com/harmonoid/harmonoid)

*(Screenshot `media-player-and-streaming-app-ui-references-16-spotube-desktop-browse-screen-split-light-and-dark.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/KRTirtho/spotube/HEAD/assets/feature-graphics/readme-hero.png -->

> [!example]- Spec: Spotube — desktop browse (light/dark split)
> **What:** Spotube (Flutter, plugin-based music client) marketing graphic showing light and dark themes in one window.
> **Layout:** Sidebar: logo, Home (filled blue active), Search, Library group (Playlists, Albums, Artists), On Device (Local Tracks, Downloads), Connect (Devices, Group Jam), Support and Settings at the bottom, now-playing chip (cover, title, artist, heart). Content: "Browse" heading, a 3D cover-flow carousel, category chips (All active, Music, Made For You, New Releases…), "Made For …" row of square cards with corner badges ("Daily Mix") and play buttons.
> **Palette:** Light `#F7F9FC`/`#FFFFFF`, dark `#04060F`/`#0A0D14`, active blue `#1E5BD8` (est.), `#A4AAAE` dim text.
> **Type:** 13–14 px sans; section headings 18 px bold.
> **Components:** Grouped sidebar with section labels and collapse chevrons, chip filter row, cover-flow, mix cards with overlay badges.
> **Why it works:** Grouping the sidebar by **source** (Library, On Device, Connect) matches how users think about where music lives.
> **Rebuild:** Sidebar groups as `<details open>` with `<summary>` labels in 11 px uppercase; chips `rounded-md px-3 h-8 data-[active]:bg-blue-600`.

Source: [GitHub: KRTirtho/spotube](https://github.com/KRTirtho/spotube)

*(Screenshot `media-player-and-streaming-app-ui-references-17-spotube-mobile-feature-graphic-with-five-phone-scr.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/KRTirtho/spotube/HEAD/assets/feature-graphics/readme-mobile.png -->

> [!example]- Spec: Spotube — mobile store graphics
> **What:** Five phone screens with headlines ("Bring your own music service", "Lyrics that keep time", "Everything you saved, one tab", "Your phone is the remote", "A room code is all it takes").
> **Layout:** Each panel: 2-line bold white headline, 1-line grey sub, phone below. Screens: dark home with mood rows; now playing with big red art, slider and synced lyrics sheet under it; light library list with segmented chips (Playlists, Albums, Artists, Local Tracks); devices list with toggles; Group Jam with Create/Join segmented control and a room code.
> **Palette:** Background `#050816` navy, panels `#1B182A`, headline `#FFFFFF`, sub `#BDC3CC`.
> **Type:** Headlines 22–26 px bold, centred.
> **Components:** Store-screenshot template (headline + device), segmented controls, list rows with trailing play buttons.
> **Why it works:** Each screenshot sells one benefit in under 6 words; useful as a template for your own store page.
> **Rebuild:** See [[Store Listing and Screenshots for a Gaming Utility]] and [[App Store Optimisation]] for sizes; build frames in Figma at 1290×2796 (iPhone 6.9") and 1080×1920+ (Play).

Source: [GitHub: KRTirtho/spotube](https://github.com/KRTirtho/spotube)

*(Screenshot `media-player-and-streaming-app-ui-references-18-namida-dark-phones-drawer-navigation-now-playing-w.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/namidaco/namida-assets/main/screenshots/readme/collection_dark_1.webp -->

> [!example]- Spec: Namida — dark drawer, waveform player, equaliser
> **What:** Namida (Flutter, local + YouTube player): three dark screens.
> **Layout:** (1) Drawer: profile chip, list of nav buttons as rounded tiles (Home active with a warm tint, Albums, Tracks, Artists, Genres, Playlists, Smart Playlists, Folders, YouTube, Queues, Favourites, History, Most Played), theme segmented control (auto/light/dark) and Sleep timer. (2) Now playing: "3/7 · Prism Hearts" header, square art with rounded corners, title + artist, heart, **waveform seek bar** (bars instead of a line), times, big rounded pause button flanked by prev/next, bottom row (audio output, lyrics, queue). (3) "Configure (Beta)": speed, volume, loudness sliders with reset icons, 10-band equaliser graph with numbered nodes, preset chips (Custom, Flat, Bass Boost, Treble Boost, Rock), Save as preset / Templates / Import / Export.
> **Palette:** `#2C292C` surfaces, `#040913` backdrop, `#3A383E` tiles, salmon `#E8A0A0` (est.) accents for sliders and EQ nodes, `#8795A9` dim text.
> **Type:** 13–14 px bold labels; titles 16 px bold.
> **Components:** Waveform scrubber, EQ curve editor with draggable nodes, preset chips, reset-to-default icons per slider.
> **Why it works:** The waveform shows *where* the loud parts are, making seeking meaningful; each slider has its own reset, so experimenting is safe.
> **Rebuild:** Precompute ~100 amplitude buckets per track (e.g. `ffmpeg` or `just_waveform`); draw as rounded bars, played part in accent. EQ: map 10 bands to x positions on a log scale.

Source: [GitHub: namidaco/namida](https://github.com/namidaco/namida)

*(Screenshot `media-player-and-streaming-app-ui-references-19-namida-light-theme-home-genres-grid-and-playlists-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/namidaco/namida-assets/main/screenshots/readme/collection_light_1.webp -->

> [!example]- Spec: Namida — light home, genres, playlists
> **What:** Three light-theme screens.
> **Layout:** (1) Home: "Namida" title, Mixes carousel (rounded cards with a play count badge), Recent Listens row with "22 minutes"-style badges, Top Recents with day-range chips (1 Day, 3 Days, 6 Days…). (2) Genres: 2-column grid where each genre tile is a 2×2 mosaic of covers + name + "4 Tracks · 16min". (3) Playlists: "7 Playlists" header, sort "Date Modified", action buttons (Add, import, edit, filter), stat tiles (History 9,925; Most Played 205; Favourites 35; Queues 24), tag chips (gym, mood, night, party, seasons), playlist rows with mosaic covers. Mini-player docked above the 7-icon bottom bar; active tab has a pill + label.
> **Palette:** `#DADADE`/`#C8C9DB` greys with a lavender tint, `#F1F4F6` cards, `#776F81` text-2, mini-player tinted from the current art.
> **Type:** 13 px semibold; numbers bold.
> **Components:** Mosaic covers for collections, range chips, stat tiles with counts, tag chips.
> **Why it works:** Mosaics turn text-only collections (genres, playlists) into recognisable visuals for free.
> **Rebuild:** Mosaic = `grid grid-cols-2 grid-rows-2 aspect-square overflow-hidden rounded-xl` of the first four covers; fall back to one cover if fewer than four.

Source: [GitHub: namidaco/namida](https://github.com/namidaco/namida)

*(Screenshot `media-player-and-streaming-app-ui-references-20-namida-settings-list-tinted-from-album-art-with-la.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/namidaco/namida-assets/main/screenshots/readme/settings/settings.webp -->

> [!example]- Spec: Namida — settings hub
> **What:** Settings root screen tinted with a mauve derived from the current cover.
> **Layout:** Header (back, "Settings", two icons). Top: four action tiles in a 2+1+1 grid (Add Folder with "Local, (Open) Subsonic, Jellyfin…", Listening party, plus icon-only tiles). Then a list: Theme, Indexer, Playback, Customizations, YouTube, Extras, Backup & Restore, Advanced ("don't touch"), About; each row = outline icon, bold title, one-line description, chevron. Floating "Search" pill. Mini-player and bottom bar persist.
> **Palette:** `#BDACB1`/`#C8B8BD` mauve tint, `#F1EBEC` light surfaces, `#AF9BA2` deeper accent, `#3C3437` (est.) text.
> **Type:** 15 px bold titles, 12 px descriptions.
> **Components:** Settings rows with descriptions, settings search, tile shortcuts for the most-used actions.
> **Why it works:** A one-line description under every category answers "where is X?" before the user taps; settings search catches the rest.
> **Rebuild:** See [[App Layout Patterns - Dashboards, Settings and Tray Popups]] for the settings page spec; tint with `color-mix(in oklch, var(--art) 25%, white)`.

Source: [GitHub: namidaco/namida](https://github.com/namidaco/namida)

*(Screenshot `media-player-and-streaming-app-ui-references-21-finamp-store-graphic-with-player-light-and-dark-ho.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/jmshrv/finamp/HEAD/images/GitHub_Screenshots_1.png -->

> [!example]- Spec: Finamp — player, adaptive theme, downloads
> **What:** Finamp (Flutter, Jellyfin music client) store graphic: "Stream your music from your server", "Light & dark mode with adaptive theme", "Or download it for offline playback".
> **Layout:** (1) Player tinted red from the "VANITAS" cover: "Playing From Favorite Tracks" header, art, title, artist chip, album, "Lossless · Direct Playing", progress, transport, bottom row (Output, Queue, Lyrics). (2) Three home screens (dark, light, dark orange-tinted) with top tabs (Home, Albums, Artists, Playlists, Tracks), action chips (Shuffle Tracks, Random Favorite, Previous Queue, Surprise Me) and rows of album cards. (3) Downloads: "3511 downloads · 84 tracks, 3427 images", status counts (3511 complete, 0 failed, 0 enqueued, 0 running) in colour, sections (Special downloads, Library, Artists, Albums) with size and sync/delete icons.
> **Palette:** `#FFFFFF` frame, `#412124` deep red from the cover, `#CDC4C6` greys; status colours blue (complete), red (failed), green (running) (est.).
> **Type:** 13–15 px; big numbers 20 px bold.
> **Components:** "Playing from" context header, action chips, download status summary, per-item sync/delete.
> **Why it works:** The downloads screen shows **counts by state** first, which is what users check when offline sync goes wrong.
> **Rebuild:** Download state machine (queued → running → complete/failed) with a summary header; see [[Offline-first and Sync]].

Source: [GitHub: jmshrv/finamp](https://github.com/jmshrv/finamp)

*(Screenshot `media-player-and-streaming-app-ui-references-22-musify-dark-home-with-suggested-playlist-cards-and.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/gokadzev/Musify/master/fastlane/metadata/android/en-US/images/phoneScreenshots/01.jpg -->

> [!example]- Spec: Musify — Material You home
> **What:** Musify (Flutter, Android) home screen.
> **Layout:** Centred wordmark "Musify." in soft blue. "Suggested playlists" carousel of tall cards with "Album"/"Playlist" pill badges top-right. "Recommended for you" header with a round play-all button. A grouped list card (rounded container) of rows: 48 px thumb, title, artist, ⋮. Navigation bar: Home (pill), Search, Library, Settings.
> **Palette:** `#191C20` background, `#111318` surface, `#222129` list card, blue `#A8C7FA` (est.) wordmark and pill, `#5F6871` secondary text.
> **Type:** Roboto 15 px titles, 13 px artist.
> **Components:** Material 3 navigation bar, carousel cards with badges, grouped list.
> **Why it works:** A grouped list container (one rounded card holding all rows) is calmer than separate cards per row.
> **Rebuild:** Compose: `Card(shape = RoundedCornerShape(20.dp)) { Column { items.forEach { ListItem(…) } } }` with `MaterialTheme(colorScheme = dynamicDarkColorScheme(ctx))`.

Source: [GitHub: gokadzev/Musify](https://github.com/gokadzev/Musify)

*(Screenshot `media-player-and-streaming-app-ui-references-23-antennapod-home-with-continue-listening-cards-new-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/AntennaPod/StoreMetadata/main/listings/en-US/graphics/phone-screenshots/00.png -->

> [!example]- Spec: AntennaPod — podcast home
> **What:** AntennaPod (Android podcast app) home, inside a store graphic ("Customize AntennaPod to suit your needs").
> **Layout:** App bar "Home" with search and ⋮. Sections with right-aligned links: "Continue listening" (Queue »): cards with cover, a round play or download button overlaid bottom-right, title, date; "See what's new (3)" (Inbox »): episode rows with cover, date + type icon, title, duration, a round download button; "Get surprised" (Episodes »). Mini-player above the bottom nav (Home, Queue, Inbox with red badge 3, Subscriptions, More).
> **Palette:** `#FAFCFE` page, `#C0E6FB` light blue frame, blue `#1A73E8` (est.) links and buttons, `#636670` secondary text, red badge `#D93025` (est.).
> **Type:** Roboto; 16 px episode titles, 13 px dates.
> **Components:** Section headers with "see all" links, inline download/play buttons, count badge on Inbox, mini-player.
> **Why it works:** Podcasts are a to-do list: the home screen is built around "continue", "new" and "inbox", not around browsing.
> **Rebuild:** Each section = header row `flex justify-between` + horizontally scrolling `LazyRow` or list; badge via `BadgedBox`.

Source: [GitHub: AntennaPod/AntennaPod](https://github.com/AntennaPod/AntennaPod)

## Video streaming and media-server clients

*(Screenshot `media-player-and-streaming-app-ui-references-24-findroid-home-split-light-and-dark-with-hero-banne.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/jarnedemeulemeester/findroid/HEAD/fastlane/metadata/android/en-US/images/phoneScreenshots/1_en-US.png -->

> [!example]- Spec: Findroid — Jellyfin home
> **What:** Findroid (Kotlin/Compose Jellyfin client) home; the image is split diagonally into light and dark themes.
> **Layout:** Top: server pill (logo + "Stable Demo"), circular search and profile buttons. Hero banner (rounded 16 dp) with genres line and title over a bottom gradient. "Continue Watching" row of 16:9 cards with a progress line at the bottom of the image and "S1:E5 - Sea Change" under the title. "Latest Movies" row of 2:3 posters with an → link. Bottom nav: Home (pill), My media, Downloads.
> **Palette:** Light `#F9FAFE`, dark `#0E1014`/`#222529`, posters provide colour; accent pill `#D8E2FF` (est.).
> **Type:** Roboto 16 px section titles, 14 px card titles.
> **Components:** Server switcher pill, hero banner, progress-on-thumbnail cards, poster rows.
> **Why it works:** Two card shapes signal two meanings: 16:9 = in progress (resume), 2:3 = catalogue (browse).
> **Rebuild:** Compose `LazyRow` per section; progress `LinearProgressIndicator(progress = { pos / dur }, modifier = Modifier.align(Alignment.BottomCenter).height(3.dp))` inside the image `Box`.

Source: [GitHub: jarnedemeulemeester/findroid](https://github.com/jarnedemeulemeester/findroid)

*(Screenshot `media-player-and-streaming-app-ui-references-25-findroid-movie-detail-with-backdrop-codec-chips-re.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/jarnedemeulemeester/findroid/HEAD/fastlane/metadata/android/en-US/images/phoneScreenshots/3_en-US.png -->

> [!example]- Spec: Findroid — movie details
> **What:** Movie detail page.
> **Layout:** Backdrop image fading into the dark background; back and home round buttons top-left. Title 28 px, meta line "1942 · 104 mins · NR · ★ 6.3", chips for media info (HD, H.264, SDR, AAC, 2.0). Full-width pill button "▷ 50 mins left" in light blue with a round restart button beside it; secondary round buttons (trailer, watched ✓, favourite ♡). Overview paragraph (clamped), Genres/Director/Writers lines, "Cast & Crew" row of portrait cards with name + role.
> **Palette:** `#111318` background, `#292A36` chips, light blue `#A8C7FA` (est.) primary button with dark text, `#818693` secondary text.
> **Type:** 28 px title, 14 px body.
> **Components:** Technical info chips, resume button with remaining time as its label, round icon buttons, cast rail.
> **Why it works:** The primary button's label is the most useful fact ("50 mins left"), not a generic "Play".
> **Rebuild:** `Button(onClick) { Icon(PlayArrow); Text(if (progress > 0) "${remaining} left" else "Play") }`; `FilledTonalIconButton` for restart.

Source: [GitHub: jarnedemeulemeester/findroid](https://github.com/jarnedemeulemeester/findroid)

*(Screenshot `media-player-and-streaming-app-ui-references-26-streamyfin-ios-home-with-glass-top-buttons-feature.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/streamyfin/streamyfin/HEAD/assets/images/screenshots/01-home.png -->

> [!example]- Spec: Streamyfin — iOS home with glass controls
> **What:** Streamyfin (React Native/Expo Jellyfin client) home on iPhone.
> **Layout:** Floating glass buttons top-left (download) and top-right (cast, settings) over a featured carousel: large poster card with a "✦ RECENTLY ADDED" glass pill, then an inner glass card with small poster, title logo, synopsis (2 lines) and chips (★ 8.1, 2024, FSK-12); page dots below. "Continue watching" and "Next up" rows of 16:9 cards with episode label ("Folge 180", "S20:E6 - …") and a purple progress line plus a purple dot (unwatched marker). Floating glass tab bar (Home, Favorites, Library) with a separate round search button.
> **Palette:** `#000000`/`#010202` background, `#18181A` cards, `#353434` glass fills, purple `#9B5CF6` (est.) accent for progress, dots and active tab.
> **Type:** SF Pro 20 px bold section titles, 15 px body.
> **Components:** iOS 26-style floating tab bar with detached search, glass pills, carousel with page dots, unwatched dots.
> **Why it works:** Glass controls float above content so the poster stays edge-to-edge; the search button is separated, matching the iOS 26 tab-bar pattern.
> **Rebuild:** SwiftUI iOS 26: `TabView { Tab(...) ; Tab(role: .search) {...} }` gives the detached search automatically; older iOS: `.background(.ultraThinMaterial, in: Capsule())`. See [[Sleek Mobile App UI References]] for Liquid Glass specs.

Source: [GitHub: streamyfin/streamyfin](https://github.com/streamyfin/streamyfin)

*(Screenshot `media-player-and-streaming-app-ui-references-27-fladder-tablet-dashboard-with-large-hero-cards-and.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/DonutWare/Fladder/develop/assets/marketing/screenshots/Tablet/Dashboard.png -->

> [!example]- Spec: Fladder — tablet dashboard
> **What:** Fladder (Flutter Jellyfin client) on a tablet.
> **Layout:** Slim left rail (menu, Home active with a cyan bar, library, favourites, cloud/sync; avatar "TA" at the bottom). Two large 16:9 hero cards side by side with title + subtitle bottom-left and a play badge bottom-right. "Recently added in Blender ›" row of posters (title + year), favourite heart badge, progress bar on partly watched posters. Floating search button bottom-right.
> **Palette:** `#071F2E` deep teal, `#34303C` and `#1B4D5B` blurred background blobs from art, cyan `#5CD6E0` (est.) active marker and progress, white text.
> **Type:** 20 px bold hero titles, 14 px poster captions, 12 px years.
> **Components:** Navigation rail, hero cards, poster rows, heart badges, progress bars.
> **Why it works:** On tablets the rail saves vertical space and the two heroes show "what to resume" at a glance.
> **Rebuild:** Flutter `NavigationRail` + `CustomScrollView` with `SliverToBoxAdapter` rows; background = blurred current hero image at 30 % opacity.

Source: [GitHub: DonutWare/Fladder](https://github.com/DonutWare/Fladder)

*(Screenshot `media-player-and-streaming-app-ui-references-28-fladder-details-page-with-big-title-art-chips-resu.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/DonutWare/Fladder/develop/assets/marketing/screenshots/Tablet/Details.png -->

> [!example]- Spec: Fladder — details with progress-filled resume button
> **What:** Detail page for an episode/short.
> **Layout:** Full-bleed key art; title logo centred; top-right glass cluster (download, grid, avatar, home). Bottom-left: series title, "10m 29s · ★ 3.90", genre chips, a wide **resume button whose background fills left-to-right with watch progress** ("Resume FIGHT!! Spirit of the Sword ▶"), a restart button, heart (filled red), watched ✓, ⋯. "Overview" heading and text, and a chevron to expand.
> **Palette:** Art-derived dark green `#1E3846`/`#0C1D2C` scrim, salmon `#F7A8A0` (est.) progress fill, dark red `#8B1E1E` (est.) remaining part and heart, white text.
> **Type:** 13 px bold button label, 18 px Overview heading.
> **Components:** Progress-as-button-fill, icon button row, genre chips.
> **Why it works:** The resume button *is* the progress bar, so the page needs no separate indicator.
> **Rebuild:** `background: linear-gradient(90deg, var(--fill) var(--p), var(--rest) var(--p))` with `--p: 62%`; keep text contrast ≥ 4.5:1 on both colours (test both halves).

Source: [GitHub: DonutWare/Fladder](https://github.com/DonutWare/Fladder)

*(Screenshot `media-player-and-streaming-app-ui-references-29-fladder-mobile-video-player-with-ends-at-time-dire.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/DonutWare/Fladder/develop/assets/marketing/screenshots/Mobile/Player.png -->

> [!example]- Spec: Fladder — mobile video player controls
> **What:** Portrait video player with controls visible.
> **Layout:** Top: minimise ↓ left, title logo, close ✕ right. Video letterboxed in the middle. Bottom: "ends at 7:13 PM" (bold), chips "Direct" and "SDR HD" right; a two-tone scrubber (played cyan, buffered teal, rest dark); elapsed "05:43" left and remaining "−04:46" right; controls: ⋯, previous chapter, −10 s, large rounded-square pause, +30 s, next chapter.
> **Palette:** `#000000` background, `#13202D` controls tint, cyan `#3FC8E0` (est.) played, `#2B6A78` (est.) buffered.
> **Type:** 16 px bold "ends at", 13 px times.
> **Components:** "Ends at" clock time, playback-method chip (Direct vs Transcode), buffered segment, asymmetric skip (−10/+30).
> **Why it works:** "Ends at 7:13 PM" answers the real question ("can I finish this before…?"); the Direct/Transcode chip explains quality issues.
> **Rebuild:** `endsAt = now + (duration - position) / playbackRate`; format with the user's locale (`Intl.DateTimeFormat(undefined, {timeStyle: "short"})`).

Source: [GitHub: DonutWare/Fladder](https://github.com/DonutWare/Fladder)

*(Screenshot `media-player-and-streaming-app-ui-references-30-jellyfin-desktop-video-player-with-top-title-bar-a.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/jellyfin/jellyfin-media-player/HEAD/screenshots/video_player.png -->

> [!example]- Spec: Jellyfin Desktop — video player overlay
> **What:** Jellyfin Desktop (Qt/mpv) playing a video with the overlay visible.
> **Layout:** Top gradient strip: back arrow, title "Big Buck Bunny (2008)", right: SyncPlay (group) and cast icons. Bottom gradient: scrubber with elapsed "1:17" left and remaining "−8:38" right; controls row: rewind, pause, fast-forward left; favourite, subtitles (CC), volume icon + slider, settings gear, fullscreen right.
> **Palette:** Video content; overlays are black gradients (`rgba(0,0,0,.6)` → transparent) (est.), blue `#00A4DC` (est., Jellyfin brand) for the scrubber fill and volume.
> **Type:** 18 px title, 14 px times.
> **Components:** Top and bottom gradient scrims, scrubber, volume slider, CC toggle.
> **Why it works:** Controls sit on gradients rather than boxes, so the picture is never cropped by a bar.
> **Rebuild:** `.overlay-bottom { background: linear-gradient(to top, rgb(0 0 0 / .7), transparent); }`; hide after 3 s of no pointer movement, show on any key or move; never hide while a menu is open or the pointer is over the controls.

Source: [GitHub: jellyfin/jellyfin-media-player](https://github.com/jellyfin/jellyfin-media-player)

*(Screenshot `media-player-and-streaming-app-ui-references-31-stremio-series-detail-page-with-backdrop-cast-chip.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/858a6946-d34a-4490-90c2-368b8714d501 -->

> [!example]- Spec: Stremio — series detail with episode list
> **What:** Stremio web/desktop detail page for a series.
> **Layout:** Full-bleed darkened backdrop. Left column: title logo, meta row "49 min · 2008–2013 · 9.5 IMDb", labelled groups GENRES, CAST (pill chips), SUMMARY paragraph. Bottom-left: round icon buttons (Trailer, add to library, watched, like, heart, share). Right: a darker panel ~28 % width with "‹ Prev · Season 1 ▾ · Next ›", "search videos" field, episode rows (16:9 thumb, "1. Pilot", air date).
> **Palette:** `#14141C`/`#23232D` panel, `#474646` backdrop scrim, white text, IMDb yellow chip `#F5C518`.
> **Type:** 13 px uppercase group labels with letter-spacing, 15 px body.
> **Components:** Season switcher with prev/next, episode search, chip groups, icon action row.
> **Why it works:** Episode navigation lives in a fixed side panel, so users can scan the whole season while the show's identity stays visible.
> **Rebuild:** `grid grid-cols-[1fr_380px]`, panel `bg-black/60 backdrop-blur-md overflow-y-auto`. Season select = `<select>` styled as text with chevrons.

Source: [GitHub: Stremio/stremio-web](https://github.com/Stremio/stremio-web)

*(Screenshot `media-player-and-streaming-app-ui-references-32-stremio-home-with-icon-rail-and-rows-of-movie-and-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/b3597fcc-ee53-4c4c-82be-457844135230 -->

> [!example]- Spec: Stremio — discover home
> **What:** Stremio home with featured rows.
> **Layout:** Icon-only left rail (logo, Home active, Discover, Library, Calendar, Add-ons, Settings). Centred search "Search or paste link" top, fullscreen and avatar top-right. Rows: "Featured - Movie", "Featured - Series", "Movies For You - Movie", each with "See All ›" right and 8 posters (2:3, rounded 6 px) with titles under them.
> **Palette:** `#161229`/`#0D0D18`/`#121024` deep indigo backgrounds (measured), violet `#7B5BF5` (est.) logo and active icon, `#A19F9B` titles.
> **Type:** 18 px bold row headings, 13 px poster titles centred.
> **Components:** Icon rail, search with "paste link" affordance, poster rows with "See All".
> **Why it works:** Deep indigo instead of pure black keeps posters vivid without halation; the search box accepts links, a power-user shortcut that costs no UI.
> **Rebuild:** Rail `w-16 flex flex-col items-center gap-6`; rows `grid grid-flow-col auto-cols-[minmax(140px,1fr)] overflow-x-auto snap-x`.

Source: [GitHub: Stremio/stremio-web](https://github.com/Stremio/stremio-web)

*(Screenshot `media-player-and-streaming-app-ui-references-33-iina-plugin-installer-sheet-with-github-url-field-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://iina.io/img/blog/150-release/plugin-store.png -->

> [!example]- Spec: IINA — plugin installer sheet (macOS)
> **What:** IINA (macOS video player) plugin installer sheet over the Plugins preferences pane.
> **Layout:** Sheet: "Input a Github URL [owner/repo] [Install]" row at the top, "Or select from available plugins" below. Left list: Official Plugins (✓ Online Media, Userscript, Online Subtitles) and Community Plugins (AirPlay, Anime4K selected, Auto Skip, Bilingual Audio, Bookmarks, CineMode). Right card: plugin name, bundle id in monospace, description, GitHub link, blue Install button, divider, repo card (avatar, repo name, owner, description, stars/forks/issues/language, "Updated on …"). "Done" bottom-right.
> **Palette:** `#1E1E21` sheet, `#262628` card, `#000000` window behind, macOS blue `#0A84FF` buttons and focus ring, `#3F504F` (measured) selected row tint.
> **Type:** SF Pro 13 px; plugin name 17 px bold; bundle id SF Mono.
> **Components:** URL install field, grouped source list, detail card with repo stats.
> **Why it works:** Official vs community grouping sets trust expectations; repo stats give a quick quality signal before install.
> **Rebuild:** SwiftUI `.sheet { HStack { List(selection:) {...}; DetailCard() } }`; `Section("Official Plugins")` headers.

Source: [IINA: 1.5.0 release blog](https://iina.io/)

*(Screenshot `media-player-and-streaming-app-ui-references-34-libretube-dark-home-with-featured-video-card-on-a-.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/libre-tube/LibreTube/HEAD/fastlane/metadata/android/en-US/images/phoneScreenshots/Screenshot_1.jpg -->

> [!example]- Spec: LibreTube — video feed home
> **What:** LibreTube (Android, privacy-focused video client) home in a tilted store frame ("A Dedicated Home Tab").
> **Layout:** Two-tone wordmark "Libre" white + "Tube" pink. "Featured" section: large 16:9 thumbnail with duration chip bottom-right, channel avatar, title (2 lines, bold), "channel · views · age". "Continue watching" section below.
> **Palette:** `#1C1111` dark surface (warm, measured), pink `#FE7493` brand/frame, `#D5A4A8` text-2.
> **Type:** Roboto 16 px bold titles, 13 px meta.
> **Components:** Duration chip, avatar + two-line title, section headers.
> **Why it works:** A warm, slightly red-tinted dark surface ties the brand colour into the whole app rather than only the logo.
> **Rebuild:** Generate the dark scheme from the brand seed (`dynamicColor = false`, `darkColorScheme(surface = Color(0xFF1C1111))`).

Source: [GitHub: libre-tube/LibreTube](https://github.com/libre-tube/LibreTube)

## Patterns across these references

| Pattern | Seen in | Rule to copy |
|---|---|---|
| Pinned full-width player bar | Feishin, Supersonic, Navidrome, Tauon, Nuclear, Harmonoid | 64–80 px tall; left = art + title + artist (links), centre = transport + scrubber, right = volume, queue, lyrics, output |
| Mini-player above tab bar | Harmonoid iOS, Namida, Finamp, AntennaPod | 56–64 px; art, title, one primary action (play/pause), progress hairline; tap → full player |
| Hero header for collections | Feishin, Supersonic, Nuclear | Art + type label + huge title + meta + 2–3 actions; table below |
| Art-derived colour | Feishin, Supersonic, Finamp, Namida, Fladder | Extract from art, use for background gradient or tint; text always on a neutral panel or scrim |
| Caption strip under covers | Harmonoid, Navidrome | Text never sits directly on art in grids |
| Progress on thumbnails | Findroid, Streamyfin, Fladder | 2–4 px bar at the bottom edge of 16:9 cards; unwatched dot for new items |
| Resume = primary button | Findroid ("50 mins left"), Fladder (fill) | Label with remaining time; restart as a secondary icon |
| Lyrics as large type | Feishin, Nuclear, Spotube | Current line bold 100 %, others 40–60 %; auto-scroll with an off switch; size and offset controls |
| Technical line for power users | Supersonic, Harmonoid, Finamp, Fladder | Codec/bitrate/"Direct" chip in a status line, not in the main title area |
| Queue as tab or side panel | Feishin, Supersonic, Navidrome, Nuclear | Current row marked with ▶ and accent colour, drag handle, remove ✕ |

## What great looks like (acceptance checklist)
- [ ] Player controls never move between screens (pinned bar or mini-player) and never cover the last list row (add bottom padding equal to the bar height).
- [ ] Play/pause is the largest control and toggles with Space (desktop) and the media keys; the OS media session shows title, artist and art (Media Session API, `MPNowPlayingInfoCenter`, `MediaSession`).
- [ ] The scrubber shows elapsed and remaining time, supports keyboard (←/→ 5 s, Home/End) and has an accessible name and `aria-valuetext` like "1 minute 17 seconds of 9 minutes 55 seconds".
- [ ] All text over artwork sits on a scrim, caption strip or panel with ≥ 4.5:1 contrast, tested on a white cover and a black cover.
- [ ] The currently playing item is marked in lists by icon + colour (not colour alone) and `aria-current`.
- [ ] Video overlays auto-hide after ~3 s of inactivity but never while focused, paused with a menu open, or while a screen reader is active.
- [ ] Lyrics auto-scroll can be turned off and respects reduced motion.
- [ ] Empty library, offline and "server unreachable" states are designed (see [[Illustration and Empty-State Art Direction]]).
- [ ] Downloads show state counts (queued, running, done, failed) and per-item retry.
- [ ] Remote images are lazy-loaded at the displayed size with a neutral placeholder colour (or a blurhash) to avoid layout shift.

## Common AI mistakes

| Mistake | Why it's wrong | Fix |
|---|---|---|
| Putting the player bar inside each page component | It remounts and audio stops on navigation | Keep the `<audio>`/player in the app shell; pages only read state |
| White text directly on album art | Unreadable on light covers | Caption strip, bottom gradient scrim, or panel |
| Using the art colour for body text or buttons without checking contrast | Random covers produce 1.5:1 buttons | Use art colour only for backgrounds; compute contrast and fall back to the theme accent |
| A scrubber built from a `<div>` with only mouse events | No keyboard or screen-reader support | `<input type="range">` styled, or a `role="slider"` with arrow-key handling |
| Showing remaining time only | Users need both | Elapsed left, remaining or total right (tap to toggle) |
| Autoplaying video with sound on page load | Blocked by browsers, annoys users | Autoplay muted previews only; play with sound on user action |
| Hiding the video overlay while the pointer is over controls | Controls vanish while being used | Pause the hide timer on hover/focus |
| Square covers forced into 16:9 tiles | Crops faces and text | Keep source aspect: 1:1 music, 2:3 posters, 16:9 episodes/thumbnails |
| No "now playing" indicator in lists | Users can't find the current track | ▶ icon in the index column + accent title + `aria-current` |
| Lyrics that smooth-scroll for users with reduced motion | Motion sickness | `prefers-reduced-motion: reduce` → jump, no scale animation |

## Worked example — a podcast web app's player bar and episode list (React + Tailwind v4)

**Goal:** a podcast web app (example: "Tidepool", a hobby podcast directory) needs a pinned player bar that survives navigation, an episode list with "continue" progress, and accessible controls. Pattern sources: Feishin/Supersonic (bar zones), AntennaPod (episode rows), Findroid (remaining-time label).

**Layout:** `grid-template-rows: 1fr 72px` on the shell; the bar spans the width; mobile (< 640 px) collapses the right zone and shows a mini-player.

**Tokens:** bg `#0C0C0E`, surface `#16161A`, border `#26262C`, text `#F4F4F5`, text-2 `#A1A1AA`, accent `#7C9CFF` (contrast on `#0C0C0E` ≈ 7.6:1, computed), progress track `#2A2A31`.

Not run — check before use.

```tsx
// PlayerProvider.tsx — one <audio> element for the whole app
import { createContext, useContext, useEffect, useRef, useState } from "react";

type Episode = { id: string; title: string; show: string; art: string; src: string; duration: number };
type PlayerState = {
  current?: Episode; playing: boolean; position: number;
  play: (ep: Episode, from?: number) => void; toggle: () => void; seek: (s: number) => void;
};
const Ctx = createContext<PlayerState | null>(null);
export const usePlayer = () => useContext(Ctx)!;

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [current, setCurrent] = useState<Episode>();
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);

  const play = (ep: Episode, from = 0) => {
    setCurrent(ep);
    queueMicrotask(() => {
      const a = audio.current!;
      if (a.src !== ep.src) a.src = ep.src;
      a.currentTime = from;
      a.play().catch(() => setPlaying(false)); // autoplay policy: needs a user gesture
    });
  };
  const toggle = () => { const a = audio.current!; a.paused ? a.play() : a.pause(); };
  const seek = (s: number) => { audio.current!.currentTime = s; };

  // OS media controls (lock screen, media keys)
  useEffect(() => {
    if (!current || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title, artist: current.show, artwork: [{ src: current.art, sizes: "512x512" }],
    });
    navigator.mediaSession.setActionHandler("play", () => audio.current?.play());
    navigator.mediaSession.setActionHandler("pause", () => audio.current?.pause());
    navigator.mediaSession.setActionHandler("seekbackward", () => seek(Math.max(0, position - 10)));
    navigator.mediaSession.setActionHandler("seekforward", () => seek(position + 30));
  }, [current, position]);

  return (
    <Ctx.Provider value={{ current, playing, position, play, toggle, seek }}>
      {children}
      <audio ref={audio} preload="metadata"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)} />
    </Ctx.Provider>
  );
}
```

```tsx
// PlayerBar.tsx — pinned bar: info | transport + scrubber | extras
import { usePlayer } from "./PlayerProvider";

const fmt = (s: number) => {
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, "0")}`;
};
const spoken = (s: number) => `${Math.floor(s / 60)} minutes ${Math.floor(s % 60)} seconds`;

export function PlayerBar() {
  const { current, playing, position, toggle, seek } = usePlayer();
  if (!current) return null;
  const remaining = current.duration - position;
  return (
    <footer className="col-span-full grid h-[72px] grid-cols-[1fr_minmax(0,2fr)_1fr] items-center gap-4 border-t border-[#26262C] bg-[#16161A] px-4 max-sm:grid-cols-[1fr_auto]">
      <div className="flex min-w-0 items-center gap-3">
        <img src={current.art} alt="" className="size-12 rounded-md object-cover" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#F4F4F5]">{current.title}</p>
          <p className="truncate text-xs text-[#A1A1AA]">{current.show}</p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-1 max-sm:hidden">
        <div className="flex items-center gap-4">
          <button aria-label="Back 10 seconds" onClick={() => seek(Math.max(0, position - 10))} className="text-[#A1A1AA] hover:text-white">−10</button>
          <button aria-label={playing ? "Pause" : "Play"} onClick={toggle}
            className="grid size-10 place-items-center rounded-full bg-[#F4F4F5] text-[#0C0C0E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C9CFF]">
            {playing ? "❚❚" : "▶"}
          </button>
          <button aria-label="Forward 30 seconds" onClick={() => seek(position + 30)} className="text-[#A1A1AA] hover:text-white">+30</button>
        </div>
        <div className="flex w-full items-center gap-2 text-xs tabular-nums text-[#A1A1AA]">
          <span>{fmt(position)}</span>
          <input type="range" min={0} max={current.duration} step={1} value={position}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Seek" aria-valuetext={`${spoken(position)} of ${spoken(current.duration)}`}
            className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-[#2A2A31] accent-[#7C9CFF]" />
          <span>−{fmt(remaining)}</span>
        </div>
      </div>

      <div className="flex justify-end">
        <button aria-label={playing ? "Pause" : "Play"} onClick={toggle} className="hidden size-10 rounded-full bg-[#F4F4F5] text-[#0C0C0E] max-sm:grid max-sm:place-items-center">
          {playing ? "❚❚" : "▶"}
        </button>
      </div>
    </footer>
  );
}
```

```tsx
// EpisodeRow.tsx — AntennaPod-style row with resume label
import { usePlayer } from "./PlayerProvider";
export function EpisodeRow({ ep, savedPosition = 0 }: { ep: any; savedPosition?: number }) {
  const { current, playing, play } = usePlayer();
  const isCurrent = current?.id === ep.id;
  const left = Math.round((ep.duration - savedPosition) / 60);
  return (
    <li aria-current={isCurrent ? "true" : undefined}
      className="grid grid-cols-[56px_1fr_auto] items-center gap-3 rounded-lg px-2 py-2 hover:bg-white/5">
      <div className="relative">
        <img src={ep.art} alt="" className="size-14 rounded-md object-cover" loading="lazy" />
        {savedPosition > 0 && (
          <div className="absolute inset-x-1 bottom-1 h-1 rounded-full bg-black/60">
            <div className="h-full rounded-full bg-[#7C9CFF]" style={{ width: `${(savedPosition / ep.duration) * 100}%` }} />
          </div>
        )}
      </div>
      <div className="min-w-0">
        <p className={`truncate text-sm font-semibold ${isCurrent ? "text-[#7C9CFF]" : "text-[#F4F4F5]"}`}>{ep.title}</p>
        <p className="text-xs text-[#A1A1AA]">{ep.show} · {Math.round(ep.duration / 60)} min</p>
      </div>
      <button onClick={() => play(ep, savedPosition)}
        className="rounded-full border border-[#26262C] px-3 py-1.5 text-xs font-medium text-[#F4F4F5] hover:bg-white/10">
        {isCurrent && playing ? "Playing" : savedPosition > 0 ? `${left} min left` : "Play"}
      </button>
    </li>
  );
}
```

Shell: `<PlayerProvider><div className="grid h-dvh grid-rows-[1fr_72px]"><main className="overflow-y-auto pb-4">…</main><PlayerBar/></div></PlayerProvider>`. Save `position` to `localStorage` every 5 s and on `pagehide` so "min left" survives reloads (wrap in try/catch).

## Second worked example — a Roblox in-game radio (boombox) panel (Luau)

**Goal:** a Roblox hangout game lets players open a radio panel with a station list and a compact now-playing card. Pattern sources: Navidrome mobile overlay (compact card), Feishin (current item by colour + icon), AntennaPod (list rows). Audio must use sounds the experience is allowed to play (Roblox audio privacy rules: use your own uploads or Roblox-licensed tracks; see [[Audio and Sound Design on Roblox]] and [[Sound Effects and Music Sources and Licences]]).

**Layout:** a 360×420 px panel (scaled with `UIScale` for phones) anchored bottom-right; top: now-playing card (station name, track label, play/pause, volume buttons); below: a `ScrollingFrame` of station rows (icon, name, genre) with the current row in accent + "▶".

**Tokens:** panel `#121218` at 0.08 transparency, row `#1C1C24`, accent `#7C9CFF`, text `#F4F4F5`, text-2 `#A1A1AA`, corner 12 px, stroke `#2A2A33` 1 px.

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/RadioPanel.client.lua
local Players = game:GetService("Players")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")

type Station = { name: string, genre: string, soundId: string }
local STATIONS: { Station } = {
	{ name = "Lo-fi Lounge", genre = "Chill", soundId = "rbxassetid://0" }, -- replace with your own audio IDs
	{ name = "Arcade FM", genre = "Chiptune", soundId = "rbxassetid://0" },
	{ name = "Night Drive", genre = "Synthwave", soundId = "rbxassetid://0" },
}

local ACCENT = Color3.fromHex("7C9CFF")
local TEXT = Color3.fromHex("F4F4F5")
local TEXT2 = Color3.fromHex("A1A1AA")
local ROW = Color3.fromHex("1C1C24")

local player = Players.LocalPlayer
local gui = Instance.new("ScreenGui")
gui.Name = "Radio"; gui.ResetOnSpawn = false; gui.IgnoreGuiInset = false
gui.Parent = player:WaitForChild("PlayerGui")

local panel = Instance.new("Frame")
panel.AnchorPoint = Vector2.new(1, 1); panel.Position = UDim2.new(1, -16, 1, -16)
panel.Size = UDim2.fromOffset(360, 420); panel.BackgroundColor3 = Color3.fromHex("121218")
panel.BackgroundTransparency = 0.08; panel.Parent = gui
Instance.new("UICorner", panel).CornerRadius = UDim.new(0, 12)
local stroke = Instance.new("UIStroke", panel); stroke.Color = Color3.fromHex("2A2A33"); stroke.Thickness = 1
local pad = Instance.new("UIPadding", panel)
for _, p in { "PaddingTop", "PaddingBottom", "PaddingLeft", "PaddingRight" } do (pad :: any)[p] = UDim.new(0, 12) end
local scale = Instance.new("UIScale", panel)
local function rescale() local cam = workspace.CurrentCamera; scale.Scale = math.clamp(cam.ViewportSize.Y / 900, 0.7, 1) end
workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(rescale); rescale()

local function label(parent: Instance, text: string, size: number, color: Color3, font: Enum.Font): TextLabel
	local l = Instance.new("TextLabel")
	l.BackgroundTransparency = 1; l.Text = text; l.TextSize = size; l.TextColor3 = color; l.Font = font
	l.TextXAlignment = Enum.TextXAlignment.Left; l.TextTruncate = Enum.TextTruncate.AtEnd
	l.Size = UDim2.new(1, 0, 0, size + 4); l.Parent = parent
	return l
end

-- Now-playing card
local card = Instance.new("Frame"); card.Size = UDim2.new(1, 0, 0, 84); card.BackgroundColor3 = ROW; card.Parent = panel
Instance.new("UICorner", card).CornerRadius = UDim.new(0, 10)
local cardPad = Instance.new("UIPadding", card); cardPad.PaddingLeft = UDim.new(0, 12); cardPad.PaddingTop = UDim.new(0, 10)
local nowTitle = label(card, "Pick a station", 18, TEXT, Enum.Font.GothamBold)
local nowSub = label(card, "Radio off", 14, TEXT2, Enum.Font.Gotham); nowSub.Position = UDim2.fromOffset(0, 24)
nowTitle.Size = UDim2.new(1, -64, 0, 22); nowSub.Size = UDim2.new(1, -64, 0, 18)

local playBtn = Instance.new("TextButton")
playBtn.AnchorPoint = Vector2.new(1, 0.5); playBtn.Position = UDim2.new(1, -12, 0.5, -5)
playBtn.Size = UDim2.fromOffset(44, 44); playBtn.BackgroundColor3 = TEXT; playBtn.Text = "▶"
playBtn.TextColor3 = Color3.fromHex("121218"); playBtn.TextSize = 18; playBtn.Font = Enum.Font.GothamBold
playBtn.Parent = card; Instance.new("UICorner", playBtn).CornerRadius = UDim.new(1, 0)

-- Station list
local list = Instance.new("ScrollingFrame")
list.Position = UDim2.fromOffset(0, 96); list.Size = UDim2.new(1, 0, 1, -96)
list.BackgroundTransparency = 1; list.ScrollBarThickness = 4; list.AutomaticCanvasSize = Enum.AutomaticSize.Y
list.CanvasSize = UDim2.new(); list.Parent = panel
local layout = Instance.new("UIListLayout", list); layout.Padding = UDim.new(0, 6)

local sound = Instance.new("Sound"); sound.Looped = true; sound.Volume = 0.5; sound.Parent = SoundService
local currentIndex: number? = nil
local rows: { TextButton } = {}

local function refresh()
	for i, row in rows do
		local isCurrent = i == currentIndex
		local name = row:FindFirstChild("Name") :: TextLabel
		name.TextColor3 = if isCurrent then ACCENT else TEXT
		name.Text = (if isCurrent then "▶  " else "") .. STATIONS[i].name
	end
	playBtn.Text = if sound.IsPlaying then "❚❚" else "▶"
end

local function choose(i: number)
	currentIndex = i
	sound.SoundId = STATIONS[i].soundId
	sound:Play()
	nowTitle.Text = STATIONS[i].name; nowSub.Text = STATIONS[i].genre
	refresh()
end

for i, st in STATIONS do
	local row = Instance.new("TextButton")
	row.Size = UDim2.new(1, -6, 0, 52); row.BackgroundColor3 = ROW; row.AutoButtonColor = true; row.Text = ""
	row.Parent = list; Instance.new("UICorner", row).CornerRadius = UDim.new(0, 8)
	local rp = Instance.new("UIPadding", row); rp.PaddingLeft = UDim.new(0, 12); rp.PaddingTop = UDim.new(0, 8)
	local n = label(row, st.name, 16, TEXT, Enum.Font.GothamBold); n.Name = "Name"
	local g = label(row, st.genre, 13, TEXT2, Enum.Font.Gotham); g.Position = UDim2.fromOffset(0, 20)
	row.Activated:Connect(function() choose(i) end)
	rows[i] = row
end

playBtn.Activated:Connect(function()
	if not currentIndex then choose(1) return end
	if sound.IsPlaying then sound:Pause() else sound:Resume() end
	refresh()
	TweenService:Create(playBtn, TweenInfo.new(0.12), { Size = UDim2.fromOffset(40, 40) }):Play()
	task.delay(0.12, function() TweenService:Create(playBtn, TweenInfo.new(0.12), { Size = UDim2.fromOffset(44, 44) }):Play() end)
end)
refresh()
```

Notes: keep the radio local (a `Sound` in `SoundService` plays only for this client); if players should hear the same station, replicate the station index through a server-validated `RemoteEvent` (see [[Roblox UI References]] for frame styles and the remotes rules in the Roblox notes). Respect the in-game music volume setting and offer a mute.

## FAQ

**Bottom player bar or right sidebar player?** Bottom bar for desktop and web (it scales to any width and never competes with content columns); a right "now playing" sidebar only as an optional extra (Spotify, Nuclear queue).

**Should the background change colour with the album art?** On full-screen now-playing views, yes — it is the signature of modern players (Feishin, Supersonic, Finamp). In library views, no: keep a stable neutral background so grids do not flicker while scrolling.

**How big should play/pause be?** Desktop bar: 36–40 px circle; mobile full player: 64–72 px; mini-player: 44 px hit area minimum (48 dp Android).

**Elapsed and remaining, or elapsed and total?** Elapsed left and remaining (with a minus sign) right is the most common for video (Jellyfin, Fladder); music players often show total. Let a tap toggle.

**How do I show "currently playing" in a long list?** Replace the index with an animated equaliser or ▶ icon, colour the title with the accent, set `aria-current="true"`, and offer "scroll to current" in the queue.

**What aspect ratios should tiles use?** 1:1 for music, 2:3 for film/series posters, 16:9 for episodes and continue-watching, 1:1 for podcasts (show art standard).

**How do I make lyrics accessible?** Render all lines as real text (not canvas), keep the current line in a polite live region only if the user asks for it (announcing every line is noisy), and allow larger text.

**What about TV / 10-foot UI?** Use the focus-ring and row patterns in [[Game Launcher, Library and Mod Manager UI References]] and [[Game Input and Readability]]: bigger type (28–32 px at 1080p), D-pad focus order, no hover-only controls.

## Pitfalls
- **Audio stops on route change** because the player lives in a page; keep one media element at the app root.
- **Media keys and lock-screen controls missing:** wire the Media Session API (web), `MPRemoteCommandCenter` (iOS) or `MediaSession` / Media3 (Android).
- **Layout shift from covers loading:** reserve the aspect ratio (`aspect-square`, `aspect-[2/3]`) and use a placeholder colour.
- **Huge images in grids:** request thumbnails sized to the tile (Jellyfin and Subsonic APIs accept size parameters); never load originals in a grid.
- **Scrubber jumps while dragging** because `timeupdate` overwrites the value: hold a local "dragging" value until release.
- **Progress bars that lie:** buffered vs played must look different (Fladder's two-tone bar).
- **Overlay controls that need hover** do not work on touch or TV; show them on tap or focus.
- **Text on art without a scrim** fails contrast on light covers; test with a white and a black image.
- **Licensing:** a UI clone is fine; streaming copyrighted audio is not. Use licensed sources, the user's own library, or royalty-free tracks ([[Sound Effects and Music Sources and Licences]]).

## Unverified / changes fast
- Exact accent hex values marked "(est.)" were read by eye from screenshots; brand values (Jellyfin blue `#00A4DC`) are from memory, **unverified** against current brand guides.
- Streamyfin's floating tab bar is assumed to use the iOS 26 tab-bar search role; the implementation in the app may differ (**unverified**).
- Project activity changes: some of these clients are maintained by small teams; check the repo's last release before treating one as a living reference (checked only that images load, 2026-12-01).
- Roblox audio permissions and the rules on which audio assets an experience may play change over time; check the Creator Hub audio docs before shipping.

## Real-world references
- [[Reference Repos - Mobile Apps]] and [[Reference Repos - Websites and Web Apps]] — more open-source apps to study.
- [[Creator and Streaming Tool Teardowns]] — creator and streaming tools from the product side.
- [[Algorithms for Images, Audio and Media]] — colour extraction, waveforms and thumbnails.
- Media Session API on MDN; Apple Human Interface Guidelines "Playing audio" and "Playing video"; Material Design 3 media guidance.

## Sources
- GitHub READMEs and repo screenshots: jeffvli/feishin, supersonic-app/supersonic, navidrome/navidrome, nukeop/nuclear, harmonoid/harmonoid, KRTirtho/spotube, namidaco/namida (namida-assets), jmshrv/finamp, gokadzev/Musify, AntennaPod/AntennaPod (StoreMetadata), jarnedemeulemeester/findroid, streamyfin/streamyfin, DonutWare/Fladder, jellyfin/jellyfin-media-player, Stremio/stremio-web, libre-tube/LibreTube — images confirmed to load and colours measured, 2026-12-01.
- [Tauon Music Box site](https://tauonmusicbox.rocks/) — main-screen image, 2026-12-01.
- [IINA site](https://iina.io/) — 1.5.0 plugin store image, 2026-12-01.
- MDN, "Media Session API" — `navigator.mediaSession.metadata` and `setActionHandler` (API long-stable; not re-checked 2026-12-01).

## Related
- [[UI References MOC]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[UI Inspiration Galleries]]
- [[Sleek Mobile App UI References]] · [[Mobile App UI References]] · [[Sleek Desktop App UI References]] · [[Desktop and Tray App UI References]]
- [[Game Launcher, Library and Mod Manager UI References]] · [[Roblox UI References]]
- [[Visual Design Fundamentals]] · [[Motion and Micro-interactions]] · [[Accessibility Checklist]] · [[Component State Matrix]]
- [[Audio and Sound Design on Roblox]] · [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]] · [[Sound Effects and Music Sources and Licences]]
