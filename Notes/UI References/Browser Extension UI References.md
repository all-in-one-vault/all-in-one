---
created: 2026-12-01
updated: 2026-11-30
tags: [ui-reference, browser-extension, popup, side-panel, chrome, firefox, devtools]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "42 browser-extension UI references with images and written specs: toolbar popups (uBlock Origin, Dark Reader, Bitwarden, AdGuard, NoScript, ClearURLs), sidebars and tab managers, in-page injected UI (Grammarly, LanguageTool, SponsorBlock, Return YouTube Dislike, Immersive Translate), new-tab pages, options pages, DevTools panels and store listing images, with popup size limits and Tailwind/WXT rebuild hints."
use-when: ["designing a Chrome, Edge or Firefox extension popup, side panel or options page", "injecting UI into web pages without breaking them", "designing a new-tab page or DevTools panel", "making store screenshots and promo tiles for the Chrome Web Store or Firefox Add-ons"]
stack: [webextensions, chrome-mv3, firefox, react, tailwind, wxt, plasmo]
level: intermediate
verified: 2026-12-01
---

# Browser Extension UI References

Extensions have five UI surfaces, each with its own size limits and rules: the **toolbar popup**, the **side panel / sidebar**, **UI injected into pages** (content scripts), **full pages** (options, new tab, onboarding) and **DevTools panels**. This note collects images of well-known extensions for each surface, with written specs. How to build and ship extensions is in [[Browser Extensions Build Guide]] and [[Template - Chrome MV3 Extension]]; autofill-specific risks in [[Browser Extension Autofill and Pitfalls]]; testing in [[Browser Extension End-to-End Testing]]. Part of [[UI References MOC]].

> [!summary] TL;DR
> - **Popup = a tiny app, max 800×600 px** (Chrome docs: between 25×25 and 800×600; Firefox also caps at 800×600). Good popups are **320–400 px wide**, show **status first** (on/off, count, current site), then 3–6 actions, then a "More/Settings" link.
> - **Big on/off control for the current site** is the dominant pattern (uBlock Origin power button, AdGuard toggle, Dark Reader On/Off), with the hostname printed under it.
> - **Side panels** (Chrome 114+ `sidePanel` API, Firefox `sidebar_action`) suit long-lived tools: tab trees, notes, AI chat, reading lists.
> - **Injected UI must look like it belongs to the extension, not the page:** isolated with Shadow DOM, a consistent brand mark, small footprint, dismissible (Grammarly card, LanguageTool card, SponsorBlock segment bar).
> - **Options pages follow settings-page rules** (left nav, sections, toggles with descriptions) — AdGuard, Violentmonkey, New Tab Override.
> - **Store visuals:** Chrome Web Store screenshots 1280×800 (or 640×400), small promo tile 440×280 (required), marquee 1400×560 (optional) — the promo-style screenshots below show what top listings do.

## Use this note when
- You are designing any part of a browser extension's UI or its store listing.
- You need popup sizes, layout ideas for a side panel, or a pattern for UI injected into third-party pages.
- Read instead: [[Browser Extensions Build Guide]] (architecture, permissions, review); [[Template - Chrome MV3 Extension]] (starter code); [[Plugin and Extension Architectures]] (designing your own extension system); [[Raycast and PowerToys Command Palette Extensions]] and [[Template - VS Code Extension]] for other kinds of "extension".

Images come from Firefox Add-ons (AMO) listing previews and project GitHub READMEs, confirmed to download on 2026-12-01. AMO daily-user counts were read from the AMO API the same day and change daily. Hex values: measured dominant colours; accents estimated ("est.").

## Toolbar popups

*(Screenshot `browser-extension-ui-references-01-ublock-origin-popup-over-a-news-site-with-power-bu.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/238/238546.png?modified=1622132421 -->

> [!example]- Spec: uBlock Origin — popup (default mode)
> **What:** uBlock Origin's popup on a news site (AMO caption: "The popup panel: default mode"). ~11.6 M daily users on AMO (2026-12-01).
> **Layout:** ~260 px wide. Huge blue power button centred at the top; hostname under it; stats lines ("Blocked on this page 23 (29%)", "Domains connected 7 out of 25", "Blocked since install 1,235 M (53%)"); a row of 4 tool icons (element zapper ⚡, element picker eyedropper, logger, settings sliders); footer "More ⌄ / ⌃ Less" to expand.
> **Palette:** `#FFFFFF` panel, `#1A73E8`-ish blue power icon (est.), `#62686A` text (measured), grey page behind (dimmed in screenshot).
> **Type:** System sans 12–14 px; numbers bold.
> **Components:** Power toggle per site, live counters, icon tool row, progressive disclosure ("More").
> **Why it works:** One giant control answers "is it on for this site?"; numbers prove it's working; advanced users expand.
> **Rebuild:** Popup `w-[300px] p-4 text-center`; power button `size-20 rounded-full` toggling a per-host rule in `chrome.storage`; reload tab on change.

Source: [Firefox Add-ons: uBlock Origin](https://addons.mozilla.org/en-US/firefox/addon/ublock-origin/)

*(Screenshot `browser-extension-ui-references-02-ublock-origin-expanded-popup-with-per-domain-allow.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://user-images.githubusercontent.com/585534/232531439-a8f81cc3-6622-45c4-8b32-7348cecf6e98.png -->

> [!example]- Spec: uBlock Origin — expanded (advanced) popup
> **What:** The same popup expanded, showing the dynamic filtering matrix.
> **Layout:** Two columns: left a list of rule rows (all, images, 3rd-party, inline scripts, 1st-party scripts, 3rd-party scripts, 3rd-party frames, then each domain: wired.com, amazon-adsystem.com, cnevids.com…) with cells that colour red (block) or green/grey (allow) and "++"/"−" counts; right the normal popup (power, stats, tools).
> **Palette:** `#E2E2E5` / `#F0F0F2` greys (measured), `#E00000` (est.) block cells, `#AB97A7` mixed state.
> **Type:** 11–12 px.
> **Components:** Rule matrix with three states per cell, counts.
> **Why it works:** Advanced UI stays out of the way until asked for, but is extremely dense when opened.
> **Rebuild:** CSS grid rows with clickable half-cells (top half = block, bottom = allow) — or simpler: a segmented control per domain.

Source: [GitHub: gorhill/uBlock](https://github.com/gorhill/uBlock)

*(Screenshot `browser-extension-ui-references-03-dark-reader-popup-over-twitch-with-on-off-toggle-a.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/201/201069.png?modified=1638883247 -->

> [!example]- Spec: Dark Reader — popup
> **What:** Dark Reader's popup over Twitch (AMO caption: "Dark Reader night theme mode").
> **Layout:** ~300 px dark panel: big "DARK READER" wordmark; row "Toggle www.twitch.tv" with On/Off segmented control and shortcut hint (Alt+Shift+A); tabs Filter / Site list / More; Mode segmented (Dark | Light); four sliders with − / + arrows and values (Brightness, Contrast, Grayscale, Sepia); footer link "Some things should not be inverted?" and Donate + "Open developer tools".
> **Palette:** `#222326` / `#2E3137` panel (measured), `#E96C4C`-ish orange (est.) wordmark accents, `#3A7BD5` (est.) active segment, `#808987` labels.
> **Type:** 12–13 px; wordmark bold caps.
> **Components:** Per-site toggle with hostname, segmented modes, sliders with step buttons, keyboard shortcut hint.
> **Why it works:** The current site is named in the toggle; sliders have both drag and ± buttons for precision in a small space.
> **Rebuild:** `<input type="range">` with `-`/`+` buttons; persist per-site settings keyed by `new URL(tab.url).hostname`.

Source: [Firefox Add-ons: Dark Reader](https://addons.mozilla.org/en-US/firefox/addon/darkreader/)

*(Screenshot `browser-extension-ui-references-04-bitwarden-popup-listing-autofill-suggestions-and-f.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/455/455650.png?modified=1795137398 -->

> [!example]- Spec: Bitwarden — vault popup (store image)
> **What:** Store screenshot: the Bitwarden popup beside the headline "Securely store your logins, passkeys, cards, and more!"
> **Layout:** Popup ~380 px: header (logo, pop-out icon, avatar), "All items ▾" vault filter with count, search with filter icon; "Autofill suggestions" section (Amazon); "Favorites" (Amazon, Facebook, Instagram, Netflix), each row: site icon, name with star, username, copy and ⋯ buttons; blue floating "+" button bottom-right.
> **Palette:** `#1D305D` / `#10377E` navy backdrop (measured), `#FFFFFF` popup, `#175DDC` (est.) Bitwarden blue, `#E9EBEE` row hover.
> **Type:** Inter-like 14 px names, 12 px usernames.
> **Components:** Context section (suggestions for the current site) above the full list, row quick actions, FAB.
> **Why it works:** The first section is always about the current tab; everything else is secondary.
> **Rebuild:** Query `chrome.tabs.query({active:true,currentWindow:true})`, match items by domain, render as the first section.

Source: [Firefox Add-ons: Bitwarden](https://addons.mozilla.org/en-US/firefox/addon/bitwarden-password-manager/)

*(Screenshot `browser-extension-ui-references-05-adguard-popup-with-blocked-count-big-protection-to.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/326/326813.png?modified=1752761272 -->

> [!example]- Spec: AdGuard — popup (store image)
> **What:** Store image: "Top-rated ad blocker" beside the AdGuard popup.
> **Layout:** Dark popup ~340 px: logo + refresh/pause/settings icons; hostname "adguard.com"; "Blocked: 71" large; "Total blocked: 986,796"; a big pill toggle with a check (protection on); link "How to enhance protection"; tabs Actions / Statistics; action rows with icons (Block ads manually, Open filtering log, Report an issue).
> **Palette:** `#202020` popup, `#67B279` (est.) AdGuard green toggle, `#E6F3FC` / `#BDD8A0` illustrated backdrop (measured).
> **Type:** 14 px; count 22–24 px bold.
> **Components:** Toggle with icon inside, tabbed popup, action list.
> **Why it works:** Same anatomy as uBlock (site → count → toggle → actions) with friendlier visuals.
> **Rebuild:** Toggle `h-9 w-16 rounded-full` with knob containing a check icon; tabs as a two-button segmented control.

Source: [Firefox Add-ons: AdGuard AdBlocker](https://addons.mozilla.org/en-US/firefox/addon/adguard-adblocker/)

*(Screenshot `browser-extension-ui-references-06-noscript-popup-with-per-domain-trust-level-buttons.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/267/267408.png?modified=1710779945 -->

> [!example]- Spec: NoScript — trust matrix popup
> **What:** NoScript's popup on a news site, setting trust per domain.
> **Layout:** Top toolbar of large red/grey icons (close, reload, options, global toggles). List of domains (cnn.com, amazon-adsystem.com, …) each with a row of preset buttons (DEFAULT, TRUSTED, UNTRUSTED, CUSTOM) and a lock icon; the selected preset is highlighted (red for untrusted). CUSTOM expands capability checkboxes (script, object, media, frame, font, webgl, fetch, ping, noscript, unrestricted CSS, LAN, other).
> **Palette:** `#212026` panel (measured), `#C8102E` (est.) red untrusted, `#1E88E5` (est.) trusted, `#DCDDDE` text.
> **Type:** 11–12 px.
> **Components:** Per-row preset segmented buttons, expandable custom capabilities.
> **Why it works:** Presets cover 95 % of decisions; custom is a click away for experts.
> **Rebuild:** Each domain row: `role="radiogroup"` of 4 compact buttons; expand row when CUSTOM is chosen.

Source: [Firefox Add-ons: NoScript Security Suite](https://addons.mozilla.org/en-US/firefox/addon/noscript/)

*(Screenshot `browser-extension-ui-references-07-cookie-autodelete-popup-with-auto-clean-toggle-cle.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/189/189656.png?modified=1622132671 -->

> [!example]- Spec: Cookie AutoDelete — popup
> **What:** Popup over Google search (AMO caption: "Popup").
> **Layout:** Top row of colourful pill buttons (green "Auto-clean enabled", orange "Clean", "Clean, include open tabs", blue "Settings"); current domain line with "Greylist" / "Whitelist" buttons for `google.com` and `*.google.com`; orange "Clear cookies for this domain"; a table "Matched Domain Expression | List Type" with edit/delete actions.
> **Palette:** `#FFFFFF`, `#5CB85C` / `#F0AD4E` / `#5BC0DE` Bootstrap-style pills (est.), `#ACACA8` borders (measured).
> **Type:** 12 px.
> **Components:** Pill action buttons, list-type buttons, rules table.
> **Why it works:** Every action is one click and labelled with its scope (this domain, wildcard).
> **Rebuild:** Prefer fewer colours than this (one primary + neutral); keep scope labels explicit.

Source: [Firefox Add-ons: Cookie AutoDelete](https://addons.mozilla.org/en-US/firefox/addon/cookie-autodelete/)

*(Screenshot `browser-extension-ui-references-08-clearurls-tall-narrow-popup-with-config-toggles-st.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/231/231733.png?modified=1640781132 -->

> [!example]- Spec: ClearURLs — narrow popup
> **What:** ClearURLs popup (AMO caption: "Popup interface").
> **Layout:** ~200 px wide, tall: header with logo and version chip; wrench + gear icons; "Configs" with four green switches (Filter, Logging, Badges, Statistics); "Statistics" with a progress bar and numbers (Elements, Blocked, Percentage); red "Reset"; "Rules-Status" with a blue "up to date" chip; "Log" button.
> **Palette:** `#FBFAFA` / `#FFFFFF`, `#738174` grey-green (measured), `#84C225` (est.) switches, `#DC3545` reset.
> **Type:** 12–13 px.
> **Components:** Switch list, stats block, status chip.
> **Why it works:** Status ("up to date") and counters reassure that a background tool is alive.
> **Rebuild:** `w-[220px]`; switches `role="switch" aria-checked`; status chip from the last update timestamp.

Source: [Firefox Add-ons: ClearURLs](https://addons.mozilla.org/en-US/firefox/addon/clearurls/)

*(Screenshot `browser-extension-ui-references-09-wappalyzer-popup-listing-detected-technologies-wit.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/125/125386.png?modified=1622132463 -->

> [!example]- Spec: Wappalyzer — detection list
> **What:** Wappalyzer's expanded panel (AMO caption: "Expanded panel").
> **Layout:** ~240 px list under the toolbar icon: each item = 16 px tech logo, bold name with version ("Drupal 7", "jQuery 1.8.2", "PHP 5.3.2"), category in grey below (CMS, JavaScript Framework, Web Server…).
> **Palette:** `#FFFFFF` (measured 84 %), `#333333` names, `#A9ABAC` categories.
> **Type:** 13 px bold names, 12 px categories.
> **Components:** Two-line list items with logos.
> **Why it works:** Nothing but the answer to "what is this site built with?".
> **Rebuild:** `ul.divide-y` with `img.size-4` + two text lines.

Source: [Firefox Add-ons: Wappalyzer](https://addons.mozilla.org/en-US/firefox/addon/wappalyzer/)

*(Screenshot `browser-extension-ui-references-10-colorzilla-menu-with-pick-colour-picker-history-an.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/182/182531.png?modified=1622132233 -->

> [!example]- Spec: ColorZilla — menu popup
> **What:** ColorZilla's main menu (AMO caption: "Main ColorZilla Menu").
> **Layout:** Menu-style popup ~190 px: items with 16 px icons — Pick Color From Page, Color Picker, Picked Color History, (divider) Webpage Color Analyzer, Palette Browser, CSS Gradient Generator, (divider) Help, Options.
> **Palette:** `#FFFFFF`, `#F3EDDD` hover (measured), multicolour icons.
> **Type:** 13 px.
> **Components:** Menu list with grouped dividers.
> **Why it works:** For multi-tool extensions a native-looking menu is the fastest launcher.
> **Rebuild:** `role="menu"` with `menuitem`s; arrow-key navigation; each opens a tool page or starts a mode.

Source: [Firefox Add-ons: ColorZilla](https://addons.mozilla.org/en-US/firefox/addon/colorzilla/)

*(Screenshot `browser-extension-ui-references-11-window-resizer-popup-with-custom-size-fields-and-d.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/277/277883.png?modified=1674653498 -->

> [!example]- Spec: Window Resizer — annotated popup
> **What:** Store image annotating each control of a small utility popup.
> **Layout:** Popup with "Custom Resize" (width × height inputs + SET), "Device Types" (add device name, width × height, ADD), and three round device buttons (Desktop selected in blue, Tablet, Phone). Red arrows and labels explain each control.
> **Palette:** `#FFFFFF`, `#E9E9E9` inputs (measured), `#1A56DB` (est.) selected device, red annotations.
> **Type:** 12–13 px.
> **Components:** Paired number inputs, preset buttons.
> **Why it works:** The annotated screenshot doubles as documentation in the store listing.
> **Rebuild:** For store images, annotate with arrows and 2–4-word labels; keep the real UI unscaled.

Source: [Firefox Add-ons: Window Resizer](https://addons.mozilla.org/en-US/firefox/addon/window-resizer/)

*(Screenshot `browser-extension-ui-references-12-tomato-clock-popup-with-countdown-and-tomato-short.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/194/194335.png?modified=1622132321 -->

> [!example]- Spec: Tomato Clock — timer popup
> **What:** A Pomodoro timer popup (AMO caption: "Start your Tomatoes from the extension panel").
> **Layout:** ~110 px wide: time "23:50" bold, buttons stacked: red "Tomato", "Short Break", "Long Break", orange "Reset", a stats icon.
> **Palette:** `#F9F9FA` (measured), `#D9534F` (est.) Tomato, `#F0AD4E` (est.) Reset.
> **Type:** 18 px time, 11–12 px buttons.
> **Components:** Countdown, preset buttons; toolbar badge shows remaining minutes.
> **Why it works:** The badge on the toolbar icon carries the state when the popup is closed.
> **Rebuild:** `chrome.action.setBadgeText({ text: "23" })` + `setBadgeBackgroundColor`; timer in `chrome.alarms` (service workers sleep).

Source: [Firefox Add-ons: Tomato Clock](https://addons.mozilla.org/en-US/firefox/addon/tomato-clock/)

*(Screenshot `browser-extension-ui-references-13-linkding-add-bookmark-popup-with-url-tags-title-de.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/305/305288.png?modified=1726315950 -->

> [!example]- Spec: linkding — save-bookmark form popup
> **What:** Popup for saving the current page to a self-hosted bookmark manager.
> **Layout:** ~400 px: "Add bookmark" title + "Options" link; fields URL (prefilled), Tags, Title (prefilled), Description (prefilled, with "Edit notes" link); checkboxes "Mark as unread", "Share"; purple "Save" button right-aligned.
> **Palette:** `#FFFFFF`, `#EEEFF1` field borders, `#A7AAC5` (measured), `#5856D6`-ish (est.) Save.
> **Type:** 14 px labels, 14 px inputs.
> **Components:** Prefilled form from tab metadata.
> **Why it works:** Prefilled from the tab, so saving is one click; editing is possible but optional.
> **Rebuild:** Read `tab.title`, `tab.url`, and `<meta name="description">` via `chrome.scripting.executeScript`; focus Tags first.

Source: [Firefox Add-ons: linkding extension](https://addons.mozilla.org/en-US/firefox/addon/linkding-extension/)

*(Screenshot `browser-extension-ui-references-14-tab-session-manager-popup-listing-saved-sessions-w.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/sienori/Tab-Session-Manager/master/other/promotion/screenshots/popup.png -->

> [!example]- Spec: Tab Session Manager — two-pane popup
> **What:** A larger popup (~450 × 320) with a master–detail layout.
> **Layout:** Left: search, filter ("All [7]") and sort ("Newest") selects, list of sessions (Favorite highlighted in teal, Books, YouTube, Google with "Auto Save - Regularly" tag), each with window/tab counts and date; bottom "Save current session" input + Save. Right: selected session title, tags with "+ Add tag", Open / Delete actions, tree of windows → tabs with favicons.
> **Palette:** `#FFFFFF` / `#FAFAFB`, `#ECEDEF` dividers, `#B2C1C1` (measured), `#5BC0BE`-ish teal (est.) selection.
> **Type:** 12–13 px.
> **Components:** Master–detail in a popup, tags, tree.
> **Why it works:** Uses the popup's maximum size wisely; still opens instantly.
> **Rebuild:** `w-[640px] h-[480px] grid grid-cols-[240px_1fr]`; keep under 800×600.

Source: [GitHub: sienori/Tab-Session-Manager](https://github.com/sienori/Tab-Session-Manager)

## Sidebars and side panels

*(Screenshot `browser-extension-ui-references-15-firefox-multi-account-containers-popup-listing-per.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/266/266157.png?modified=1643906676 -->

> [!example]- Spec: Multi-Account Containers — popup menu
> **What:** Mozilla's container extension popup (Italian locale).
> **Layout:** ~300 px menu: header with title and info icon; actions with chevrons (open new tab in…, reopen site in…, sort tabs by container, always open site in…); "Containers" list (Personal blue, Work orange, Banking green dots); Mozilla VPN promo card with a blue button; "Manage containers" footer.
> **Palette:** `#FFFFFF` popup over dimmed `#707072` page (measured), container colours blue `#37ADFF`, orange `#FF9F00`, green `#51CD00` (Firefox container palette, est.).
> **Type:** 13 px.
> **Components:** Menu rows with chevrons, coloured identity dots, promo card.
> **Why it works:** Each container's colour is reused in the tab strip, so identity carries across UI.
> **Rebuild:** Coloured 10 px dots + label; same colour applied to page/tab indicators.

Source: [Firefox Add-ons: Firefox Multi-Account Containers](https://addons.mozilla.org/en-US/firefox/addon/multi-account-containers/)

*(Screenshot `browser-extension-ui-references-16-tree-style-tab-sidebar-showing-nested-tabs-beside-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/275/275014.png?modified=1668096516 -->

> [!example]- Spec: Tree Style Tab — sidebar
> **What:** Tree Style Tab in the Firefox sidebar (AMO caption: "Overview").
> **Layout:** Sidebar ~200 px: header "Tree Style Tab ▾" with close; toolbar icons; tab rows with favicon, title, close × and twisty arrows for children; nested tabs indented ~16 px; "+" new tab at the bottom. Page content on the right.
> **Palette:** `#FCFCFE` / `#F0F0F2` (measured), `#0060DF` (est.) Firefox selection.
> **Type:** 13 px system.
> **Components:** Tree with twisties, per-row close, indentation.
> **Why it works:** Vertical tabs show long titles and parent/child relations that horizontal tabs cannot.
> **Rebuild:** Firefox `sidebar_action` page; Chrome `side_panel.default_path`; tree with `role="tree"`/`treeitem` and `aria-expanded`.

Source: [Firefox Add-ons: Tree Style Tab](https://addons.mozilla.org/en-US/firefox/addon/tree-style-tab/)

*(Screenshot `browser-extension-ui-references-17-sidebery-sidebar-with-panels-tab-groups-and-a-grou.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/287/287945.png?modified=1695803068 -->

> [!example]- Spec: Sidebery — panels and group page
> **What:** Sidebery (AMO caption: "Sidebar and group-page").
> **Layout:** Narrow sidebar with panel icons at the top (workspaces/containers), "Workspace 1", bookmarks folders, nested tab groups with coloured highlights; main area: a "group page" showing the group's tabs as cards (title, URL, actions) with "+" to add.
> **Palette:** `#F2F2F2`, `#C7C7C7` (measured), `#E6584A` (est.) highlighted tab, container colours.
> **Type:** 12 px.
> **Components:** Panel switcher, tree, group overview page.
> **Why it works:** A group page turns a folder of tabs into a dashboard you can scan.
> **Rebuild:** Extension page `group.html?id=…` rendering cards from `chrome.tabs.query({ groupId })` (Chrome tab groups) or own model.

Source: [Firefox Add-ons: Sidebery](https://addons.mozilla.org/en-US/firefox/addon/sidebery/)

*(Screenshot `browser-extension-ui-references-18-chatgptbox-floating-chat-windows-on-a-google-searc.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/josStorer/chatGPTBox/HEAD/screenshots/preview_google_floatingwindow_conversationbranch.jpg -->

> [!example]- Spec: ChatGPTBox — answer card and floating window on search
> **What:** An AI extension adding a chat card beside Google results and a draggable floating window.
> **Layout:** Google dark results on the left; right column: an extension card with model select, icons (copy, pin, close), the answer with code blocks, and an input "Type your question here…"; a second floating window (draggable) showing a branch of the conversation.
> **Palette:** `#202125` (Google dark, measured), `#3B3D43` card borders, `#10A37F` (est.) send button.
> **Type:** 13 px matching Google's.
> **Components:** Injected sidebar card, floating draggable window, conversation branching.
> **Why it works:** The card sits in Google's empty right column, so it adds value without covering results.
> **Rebuild:** Content script mounts a Shadow DOM root (`attachShadow({mode:"open"})`) inside the right rail; drag with `pointerdown/move` and `position:fixed`. See [[AI Chat and Assistant Interface References]].

Source: [GitHub: josStorer/chatGPTBox](https://github.com/josStorer/chatGPTBox)

## In-page (injected) UI

*(Screenshot `browser-extension-ui-references-19-grammarly-suggestion-card-inside-an-email-draft-wi.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/313/313503.png?modified=1738942017 -->

> [!example]- Spec: Grammarly — inline rewrite card (store image)
> **What:** Store image "Do more with great writing": Grammarly's card over a Gmail draft.
> **Layout:** Email body; a suggestion header strip with emoji and the rewritten subject; Insert (green) and Rephrase buttons; a 2×2 set of chips: Improve it, Simplify it, Shorten it, Adjust tone; Grammarly "G" mark bottom-left.
> **Palette:** `#027E6F` teal-green background (measured), `#FFFFFF` card, `#15C39A` (est.) Grammarly green.
> **Type:** 14–16 px.
> **Components:** Inline suggestion card, quick-action chips, brand mark at field corner.
> **Why it works:** Appears next to the text being edited; one-click actions with clear verbs.
> **Rebuild:** Anchor to the editable element with Floating UI (`computePosition` with `flip`/`shift`); Shadow DOM for style isolation.

Source: [Firefox Add-ons: Grammarly](https://addons.mozilla.org/en-US/firefox/addon/grammarly-1/)

*(Screenshot `browser-extension-ui-references-20-languagetool-correction-card-in-google-docs-sugges.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/283/283303.png?modified=1685690299 -->

> [!example]- Spec: LanguageTool — correction card
> **What:** Store image "A Writing Assistant Reimagined" with an inline correction in Google Docs.
> **Layout:** Docs toolbar; sentence with "less" underlined in orange; card: "Correct ▾" header with close ×, "Grammatical error" label + info icon, explanation "Did you mean "fewer"? The noun cars is countable.", blue suggestion button "fewer".
> **Palette:** `#062957` / `#16447F` navy backdrop (measured), `#FFFFFF` card, `#2196F3` (est.) suggestion button, orange `#F5A623` (est.) underline.
> **Type:** 14–15 px.
> **Components:** Underline marker, popover card with category, explanation and one-click fix.
> **Why it works:** Category + explanation teaches; the fix is the most prominent element.
> **Rebuild:** Highlight ranges with the CSS Custom Highlight API (`CSS.highlights.set`) instead of wrapping text in spans, so the page's DOM stays untouched.

Source: [Firefox Add-ons: LanguageTool](https://addons.mozilla.org/en-US/firefox/addon/languagetool/)

*(Screenshot `browser-extension-ui-references-21-sponsorblock-popup-with-vote-and-record-sponsorshi.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/227/227749.png?modified=1622134658 -->

> [!example]- Spec: SponsorBlock — popup and contribution flow
> **What:** Store image: big red logo panel and the SponsorBlock popup.
> **Layout:** Popup: logo, "This video's sponsors are in the database! 7:56 to 8:52", "Vote On A Sponsor Time" button; "Record the times of a sponsorship" section with "So far, you've submitted 3 sponsor times.", instructions, a large red pill "Sponsorship Starts Now", "Options".
> **Palette:** `#FE0000` / `#E80505` red (measured), `#FFD8D9` pink panel, white text on red.
> **Type:** 13–16 px; headline 15 px bold.
> **Components:** Status message about the current video, contribution CTA, counters.
> **Why it works:** The popup turns users into contributors with one big button and shows their contribution count.
> **Rebuild:** Popup reads video id from the active tab via messaging; CTA toggles a content-script recording mode.

Source: [Firefox Add-ons: SponsorBlock](https://addons.mozilla.org/en-US/firefox/addon/sponsorblock/)

*(Screenshot `browser-extension-ui-references-22-return-youtube-dislike-showing-a-dislike-count-nex.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/263/263668.png?modified=1637785158 -->

> [!example]- Spec: Return YouTube Dislike — native-looking injection
> **What:** The extension restoring a dislike count inside YouTube's own action bar (AMO caption: "Dislike count returned to youtube").
> **Layout:** YouTube's row: 👍 3M | 👎 20M | SHARE | SAVE | ⋯, with a like/dislike ratio bar under the buttons; red SUBSCRIBE button.
> **Palette:** `#181818` YouTube dark (measured), `#4B4F5F` ratio bar, `#CC0000` subscribe.
> **Type:** YouTube's Roboto 14 px.
> **Components:** Injected count and ratio bar styled exactly like the host page.
> **Why it works:** The best injected UI is invisible as an addition: it extends the host's own component.
> **Rebuild:** Use the host's existing classes/variables where possible; observe DOM changes with `MutationObserver` because YouTube is a SPA.

Source: [Firefox Add-ons: Return YouTube Dislike](https://addons.mozilla.org/en-US/firefox/addon/return-youtube-dislikes/)

*(Screenshot `browser-extension-ui-references-23-video-speed-controller-overlay-showing-1-70-with-r.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/183/183768.png?modified=1622132668 -->

> [!example]- Spec: Video Speed Controller — overlay
> **What:** A small speed overlay on the top-left of any HTML5 video (AMO caption: "VideoSpeed on Youtube").
> **Layout:** Dark rounded pill "1.70" with buttons « − + » ×; key hints Z S D X V shown in the store image.
> **Palette:** `#000000` at ~70 % opacity pill, white text (est.).
> **Type:** 13 px bold number.
> **Components:** Overlay control, keyboard shortcuts.
> **Why it works:** Tiny, appears on hover, and every function has a single-key shortcut.
> **Rebuild:** Absolutely position inside the video's container; hide after 2 s of inactivity; honour `prefers-reduced-motion` for fades.

Source: [Firefox Add-ons: Video Speed Controller](https://addons.mozilla.org/en-US/firefox/addon/videospeed/)

*(Screenshot `browser-extension-ui-references-24-immersive-translate-bilingual-page-with-translated.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/416/416142.png?modified=1790738224 -->

> [!example]- Spec: Immersive Translate — bilingual page (store image)
> **What:** Store image "Bilingual reading in one click": a Japanese article with English translations interleaved under each paragraph, plus the popup.
> **Layout:** Browser window with paragraphs: original (Japanese) followed by the translation (highlighted in pink); right: popup with language pair (Japanese → English), service (OpenAI), AI Expert, toggles, pink "Translate (Alt+A)" button, small option icons; floating pill buttons at the page edge.
> **Palette:** `#5F6BE7` / `#899BE0` purple-blue backdrop (measured), `#F6F2F6` page, `#EA4C89` (est.) pink accent.
> **Type:** Page's own fonts; popup 12–13 px.
> **Components:** Paragraph-level injection, popup with language pair, floating page-edge button.
> **Why it works:** Keeps the original next to the translation, so readers can check meaning.
> **Rebuild:** Insert a sibling `<font>`/`<span>` after each block element inside a Shadow-DOM-styled wrapper; skip code and nav.

Source: [Firefox Add-ons: Immersive Translate](https://addons.mozilla.org/en-US/firefox/addon/immersive-translate/)

*(Screenshot `browser-extension-ui-references-25-firefox-relay-generating-an-email-alias-inside-a-n.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/263/263509.png?modified=1700497476 -->

> [!example]- Spec: Firefox Relay — in-field button
> **What:** Relay's icon inside an email field and its small menu (AMO caption: "Click the Relay button in email fields to generate a new alias right away").
> **Layout:** A sign-up form ("Love the web?"); the email field has a purple Relay icon at the right edge; clicking opens a small card: "Firefox Relay", "You have 3 aliases remaining", blue "Generate new random alias", link "Get unlimited aliases".
> **Palette:** `#E6E6E6` / `#F6F6F7` (measured), `#0060DF` (est.) button, `#9059FF` (est.) Relay purple icon.
> **Type:** 13 px.
> **Components:** In-field icon, anchored menu, quota display.
> **Why it works:** Appears exactly where the user needs it (an email field) and nowhere else.
> **Rebuild:** Detect `input[type=email], [autocomplete=email]`; position an icon inside the field's right padding; see [[Browser Extension Autofill and Pitfalls]] for clickjacking risks.

Source: [Firefox Add-ons: Firefox Relay](https://addons.mozilla.org/en-US/firefox/addon/private-relay/)

*(Screenshot `browser-extension-ui-references-26-octotree-code-tree-sidebar-injected-into-a-github-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/244/244749.png?modified=1635799925 -->

> [!example]- Spec: Octotree — sidebar injected into GitHub
> **What:** Octotree adding a file tree to GitHub (AMO caption: "Beautiful, fast code tree").
> **Layout:** Left injected panel ~230 px: repo and branch header, file tree with folder/file icons; GitHub page shifted right with its normal header, tabs and file view.
> **Palette:** `#FFFFFF`, `#F6F9FC` (measured), GitHub's `#0969DA` links.
> **Type:** GitHub's system font 12–14 px.
> **Components:** Injected resizable sidebar that pushes page content.
> **Why it works:** It pushes the page instead of overlaying it, so nothing is hidden.
> **Rebuild:** Add `margin-left` to the host's root container; resizable with a drag handle; collapse button remembered per site.

Source: [Firefox Add-ons: Octotree](https://addons.mozilla.org/en-US/firefox/addon/octotree/)

*(Screenshot `browser-extension-ui-references-27-wikiwand-restyled-wikipedia-article-with-contents-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/356/356964.png?modified=1773083907 -->

> [!example]- Spec: Wikiwand — full page restyle
> **What:** Wikiwand replacing Wikipedia's layout with a modern reader.
> **Layout:** Left table of contents; centre hero image with rounded corners, article title "Long Island" in a serif, subtitle, chip links, body text; a hover preview card for a linked article (image + summary); right vertical toolbar of icons (text size, search, translate, bookmark, settings, Wikipedia link, AI).
> **Palette:** `#F0F3F8` page (measured), `#FFFFFF` content, `#43372D` text, `#D3B799` image tones.
> **Type:** Serif title ~32 px, sans body 15–16 px.
> **Components:** Restyled reader, link previews, floating toolbar.
> **Why it works:** Applies reading-layout rules (measure, hierarchy) to content users already visit.
> **Rebuild:** Content script with high-specificity CSS or a full re-render of the article from the page's data; respect the user's font-size setting.

Source: [Firefox Add-ons: Wikiwand](https://addons.mozilla.org/en-US/firefox/addon/wikiwand-wikipedia-modernized/)

*(Screenshot `browser-extension-ui-references-28-libredirect-popup-with-per-service-redirect-toggle.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/324/324505.png?modified=1751140906 -->

> [!example]- Spec: LibRedirect — dark popup with per-service toggles
> **What:** LibRedirect popup over a Redlib page (AMO caption: "Redlib frontend with the Popup").
> **Layout:** Dark popup ~200 px: top actions (Switch Instance, Remove + Switch Instance, Copy Original, Redirect to original) with icons; list of services (Reddit, YouTube, TikTok, Imgur, Quora, Translate, Maps) each with a yellow/grey toggle, a reload icon and a gear; "Settings" at the bottom.
> **Palette:** `#1A191A` / `#0F0F0F` (measured), `#CCC378`-ish yellow (measured) toggles.
> **Type:** 12 px.
> **Components:** Toggle list with per-row settings.
> **Why it works:** Per-service rows with inline settings avoid a separate options trip.
> **Rebuild:** Row: icon · label · `ml-auto` switch · settings icon button.

Source: [Firefox Add-ons: LibRedirect](https://addons.mozilla.org/en-US/firefox/addon/libredirect/)

## New-tab pages

*(Screenshot `browser-extension-ui-references-29-momentum-new-tab-with-mountain-photo-large-time-gr.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/304/304808.png?modified=1725411937 -->

> [!example]- Spec: Momentum — new tab (store image)
> **What:** Store image "Daily inspirational photo & quote".
> **Layout:** Full-bleed landscape photo; top-left links (Focus, Tabs, Sounds); top-right widgets (10d Deadline, weather 12° New York); centre large time "8:23", "Good morning, Levi.", "What is your focus for today?" with an underline input; bottom quote. Right rail (outside the screen) shows feature tiles: Tasks, Notes, Ask AI, Mantras, Timers.
> **Palette:** `#304A49` / `#688792` photo tones, `#FFFFFF` text with shadow, `#CEE7E8` backdrop (measured).
> **Type:** Time ~96 px light; greeting 28–32 px.
> **Components:** Clock, greeting, focus input, widgets in corners.
> **Why it works:** Calm photo + one question per day; widgets stay in corners.
> **Rebuild:** `chrome_url_overrides.newtab`; text over photos needs a scrim (`bg-gradient-to-b from-black/30`) for contrast.

Source: [Firefox Add-ons: Momentum](https://addons.mozilla.org/en-US/firefox/addon/momentumdash/)

*(Screenshot `browser-extension-ui-references-30-bonjourr-minimalist-new-tab-with-time-date-greetin.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/389/389266.png?modified=1784209270 -->

> [!example]- Spec: Bonjourr — minimalist new tab
> **What:** Bonjourr (AMO caption: "A clean, customisable new tab page with weather, greetings, and quick links").
> **Layout:** Ocean photo; time "9:41" and date at the top centre; "Good morning, Victor" + weather sentence and icon in the middle; a row of 5 quick-link icons in rounded squares near the bottom; settings gear bottom-right.
> **Palette:** `#005968` / `#42889A` / `#004958` teal photo tones (measured), white text.
> **Type:** SF-like thin 64 px time, 20 px greeting.
> **Components:** Clock, weather sentence, link tiles, settings.
> **Why it works:** Weather as a sentence ("Mostly clear. It is currently 59°…") reads faster than a widget.
> **Rebuild:** Tiles `size-12 rounded-2xl bg-white/80 backdrop-blur`; settings in a slide-over panel.

Source: [Firefox Add-ons: Bonjourr](https://addons.mozilla.org/en-US/firefox/addon/bonjourr-startpage/)

## Options pages and managers

*(Screenshot `browser-extension-ui-references-31-adguard-extension-settings-with-left-navigation-an.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.adguard.com/public/Adguard/Common/adguard_extension_settings_white.png -->

> [!example]- Spec: AdGuard — options page
> **What:** AdGuard browser extension settings, "Filters" section.
> **Layout:** Left nav (General, Filters selected, Stealth Mode, Allowlist, User rules, Additional settings, About) with a promo card at the bottom; main: "Filters" title, filter rules count and last update date, "Check for updates" button, search with "All filters ▾"; list of categories with icon, name, status line ("Enabled: AdGuard Base filter" / "No filters enabled") and a green switch.
> **Palette:** `#FFFFFF`, `#F3F3F3` nav, `#CDD1CE` dividers (measured), `#67B279` (est.) switches.
> **Type:** 14 px names, 12 px status.
> **Components:** Settings nav, category rows with status and switch, update check.
> **Why it works:** Each row's status line says what is actually enabled inside the category.
> **Rebuild:** `options_ui.page` with `open_in_tab: true`; layout from [[App Layout Patterns - Dashboards, Settings and Tray Popups]].

Source: [GitHub: AdguardTeam/AdguardBrowserExtension](https://github.com/AdguardTeam/AdguardBrowserExtension)

*(Screenshot `browser-extension-ui-references-32-consent-o-matic-options-dialog-with-cookie-categor.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/229/229110.png?modified=1727866877 -->

> [!example]- Spec: Consent-O-Matic — preferences dialog
> **What:** Consent-O-Matic's settings opened from Edge's extension page.
> **Layout:** Modal over the Extensions page: header with logo, tabs "Your Choice" / "Site Lists" (dark blue tab bar), then category toggles with long descriptions (Information Storage and Access, Preferences and Functionality, Performance and Analytics…).
> **Palette:** `#FFFFFF` modal, `#ACACAC` dimmed page (measured), `#1A237E`-ish (est.) tab bar.
> **Type:** 12–13 px; bold category names.
> **Components:** Tabbed settings, toggles with explanatory text.
> **Why it works:** Users set preferences once; descriptions explain the consent categories in plain words.
> **Rebuild:** Toggle rows with `aria-describedby` linking to the description.

Source: [Firefox Add-ons: Consent-O-Matic](https://addons.mozilla.org/en-US/firefox/addon/consent-o-matic/)

*(Screenshot `browser-extension-ui-references-33-violentmonkey-dashboard-listing-installed-userscri.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/186/186154.png?modified=1622132699 -->

> [!example]- Spec: Violentmonkey — script manager page
> **What:** Violentmonkey's installed-scripts dashboard.
> **Layout:** Left column: monkey logo, "Violentmonkey", nav (Installed scripts, Settings, About). Main: toolbar (+, refresh, search "Search scripts…"); script cards with icon, name link, description, author and version on the right, icon actions (edit, toggle, delete, update).
> **Palette:** `#FFFFFF`, `#D8D6D6` borders (measured), `#1A73E8` (est.) links.
> **Type:** 13–14 px.
> **Components:** Card list with inline actions, search.
> **Why it works:** All management actions are on the card; no detail page needed for common tasks.
> **Rebuild:** Card `flex gap-3 rounded border p-3`, actions as `icon buttons` with `aria-label`s.

Source: [Firefox Add-ons: Violentmonkey](https://addons.mozilla.org/en-US/firefox/addon/violentmonkey/)

*(Screenshot `browser-extension-ui-references-34-auto-tab-discard-popup-menu-with-discard-options-o.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/201/201762.png?modified=1622132901 -->

> [!example]- Spec: Auto Tab Discard — action menu
> **What:** Popup menu (shown with a magnifier on the toolbar icon in the store image).
> **Layout:** Header with power icon and name; menu items: Discard this tab (forced), Discard all inactive tabs, Discard inactive tabs in current window, Discard inactive tabs in other windows, (divider) Do not discard this domain, Do not discard for now (session only) with a toggle; "Options" footer.
> **Palette:** `#FFFFFF`, `#E5E3E2` (measured), `#BC7548` desert photo backdrop.
> **Type:** 12 px.
> **Components:** Scoped action menu, exceptions section.
> **Why it works:** Actions read from narrow to broad scope, then exceptions — a logical order.
> **Rebuild:** Order menu items by scope; put exceptions after a divider.

Source: [Firefox Add-ons: Auto Tab Discard](https://addons.mozilla.org/en-US/firefox/addon/auto-tab-discard/)

*(Screenshot `browser-extension-ui-references-35-surfingkeys-help-overlay-listing-keyboard-shortcut.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://user-images.githubusercontent.com/288207/72702854-0a74a480-3b8f-11ea-9be3-69745c280c3f.png -->

> [!example]- Spec: Surfingkeys — keyboard help overlay
> **What:** Surfingkeys' `?` help overlay, injected over any page.
> **Layout:** Dark full-page overlay with headings (Help, Mouse Click, Scroll Page / Element, Tabs, Page Navigation) and columns of key chips (`<Alt-s>`, `gf`, `cf`, …) followed by descriptions.
> **Palette:** `#25272E` overlay (measured), `#556167` key chips, `#E5A05A`-ish (est.) headings, `#DCDCDC` text.
> **Type:** Monospace keys 12 px, sans descriptions.
> **Components:** Grouped shortcut sheet.
> **Why it works:** Discoverability for a keyboard-only extension; one keystroke away.
> **Rebuild:** Generate from the keymap object so help never drifts from real bindings; `<kbd>` elements.

Source: [GitHub: brookhong/Surfingkeys](https://github.com/brookhong/Surfingkeys)

## DevTools panels and developer extensions

*(Screenshot `browser-extension-ui-references-36-react-developer-tools-components-panel-showing-tre.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/223/223659.png?modified=1622132412 -->

> [!example]- Spec: React DevTools — Components panel
> **What:** React DevTools inside browser DevTools (AMO caption: "Shows the DevTools UI with an example TODO List app").
> **Layout:** DevTools tab strip with "Components" and "Profiler" added; left: component tree (App → Header → TodoTextInput selected in blue, MainSection, TodoList…), search "Search (text or /regex/)"; right: selected component name with icons, "props" (newTodo, onSave, placeholder), "hooks" (State), "rendered by" list. The inspected element is highlighted on the page with a size label.
> **Palette:** `#FFFFFF`, `#F6F6F6` (measured), `#0088FA` (est.) selection, purple prop names.
> **Type:** Monospace 11–12 px.
> **Components:** Tree + inspector split, element highlight overlay.
> **Why it works:** Matches DevTools' own visual language so it feels built-in.
> **Rebuild:** `chrome.devtools.panels.create("MyPanel", "icon.png", "panel.html")`; use DevTools-like density (11–12 px, 20 px rows) and follow the DevTools theme (`chrome.devtools.panels.themeName`).

Source: [Firefox Add-ons: React Developer Tools](https://addons.mozilla.org/en-US/firefox/addon/react-devtools/)

*(Screenshot `browser-extension-ui-references-37-redux-devtools-with-action-list-diff-tree-and-insp.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://user-images.githubusercontent.com/7957859/48663602-3aac4900-ea9b-11e8-921f-97059cbb599c.png -->

> [!example]- Spec: Redux DevTools — inspector
> **What:** Redux DevTools in a dark theme.
> **Layout:** Top tabs ACTIONS / REPORTS / SETTINGS; toolbar (record, pin, lock, RESET, REVERT, SWEEP, COMMIT) and "Autoselect instances"; left: filter + action list (@@INIT, Navigation/NAVIGATE, Navigation/BACK) with timestamps; right: tabs Action / State / Diff / Test, sub-tabs Tree / Raw, diff tree with red/green values; bottom tabs INSPECTOR / LOG MONITOR / CHART.
> **Palette:** `#2A2F3A` panels, `#444B55` borders (measured), `#040506` frame, red/green diff chips.
> **Type:** 11–12 px; uppercase tab labels.
> **Components:** Time-travel action list, diff view, monitor switcher.
> **Why it works:** Action list + diff answers "what changed and why".
> **Rebuild:** Same master–detail as React DevTools; diff with `jsondiffpatch`.

Source: [GitHub: reduxjs/redux-devtools](https://github.com/reduxjs/redux-devtools)

*(Screenshot `browser-extension-ui-references-38-lighthouse-panel-in-chrome-devtools-with-mode-devi.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://user-images.githubusercontent.com/2766281/204185043-9c49abe5-baee-4b26-b5ce-ece410661213.png -->

> [!example]- Spec: Lighthouse — DevTools panel start screen
> **What:** Lighthouse's panel before running a report.
> **Layout:** DevTools tab bar with "Lighthouse" active; header "Generate a Lighthouse report" with a blue "Analyze page load" button; three columns: Mode (Navigation (Default), Timespan, Snapshot radios + "Learn more"), Device (Mobile, Desktop), Categories (Performance, Accessibility, Best practices, SEO, Progressive Web App checkboxes); Plugins (Publisher Ads).
> **Palette:** `#FFFFFF`, `#F3F4F5` (measured), `#1A73E8` (est.) primary button and radios.
> **Type:** 12–13 px.
> **Components:** Configuration form with columns, one primary action.
> **Why it works:** A start screen with sensible defaults; one button to run.
> **Rebuild:** DevTools panels should start with the configuration and a single primary action.

Source: [GitHub: GoogleChrome/lighthouse](https://github.com/GoogleChrome/lighthouse)

## Store listing promo images

*(Screenshot `browser-extension-ui-references-39-proton-pass-store-image-with-dark-vault-ui-on-a-pu.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/284/284123.png?modified=1691503270 -->

> [!example]- Spec: Proton Pass — store screenshot style
> **What:** Store screenshot: "FREE" chip, headline "Open-source password manager · no ads | no trackers", with the popup and a detail panel layered on a purple gradient.
> **Layout:** Headline left-top (3 lines, 32–36 px); UI composite bottom-right (popup list + item detail with username, password, OTP ring, website).
> **Palette:** `#1B1340` / `#141222` (measured), `#8C64B7` purple gradient, `#6D4AFF` (est.) brand purple.
> **Type:** Light sans 32–36 px headline.
> **Components:** Badge chip, headline, real UI composite.
> **Why it works:** Real UI at readable scale + one claim; the 1280×800 frame is used fully.
> **Rebuild:** Figma frame 1280×800, UI at 100–125 %, headline ≤ 8 words.

Source: [Firefox Add-ons: Proton Pass](https://addons.mozilla.org/en-US/firefox/addon/proton-pass/)

*(Screenshot `browser-extension-ui-references-40-video-downloadhelper-store-image-showing-popup-wit.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/384/384766.png?modified=1782805662 -->

> [!example]- Spec: Video DownloadHelper — popup in store frame
> **What:** Store image "Download any video from anywhere · Simple. Efficient. Private." with a schematic browser and the popup.
> **Layout:** Popup: header with logo and settings; three video rows with coloured thumbnails (red, yellow, blue), names, format chip (MP4, 1080p), states: "Download" button, progress "Progress (20%)" with speed, and "Play" for completed; footer icons.
> **Palette:** `#F8FAFE` / `#FEFEFE` (measured), `#2563EB` (est.) download, `#22C55E` (est.) play.
> **Type:** Monospace subtitle; 12 px rows.
> **Components:** Per-item state machine (ready → downloading → done), version badge "V10".
> **Why it works:** Shows all three item states in one screenshot.
> **Rebuild:** Store screenshots should show the main states side by side, not just the empty state.

Source: [Firefox Add-ons: Video DownloadHelper](https://addons.mozilla.org/en-US/firefox/addon/video-downloadhelper/)

*(Screenshot `browser-extension-ui-references-41-kagi-search-extension-confirmation-popup-over-the-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://addons.mozilla.org/user-media/previews/full/268/268961.png?modified=1792610864 -->

> [!example]- Spec: Kagi — setup confirmation popup
> **What:** Kagi's extension popup confirming setup over the search home page.
> **Layout:** Small popup: "kagi" logo, "Search Extension", green "Found a Kagi session, The extension is ready to use!", "Advanced" link; page behind with a doodle dog, search box and yellow Search button.
> **Palette:** `#FFFFFF` (measured 88 %), `#2E8B57` (est.) success text, `#F5B700` (est.) Kagi yellow.
> **Type:** 13–14 px.
> **Components:** Post-install status popup.
> **Why it works:** After install, the popup confirms the extension works and what it found — the best first-run message.
> **Rebuild:** `chrome.runtime.onInstalled` → open an onboarding page or set a "ready" state for the popup.

Source: [Firefox Add-ons: Kagi Search for Firefox](https://addons.mozilla.org/en-US/firefox/addon/kagi-search-for-firefox/)

*(Screenshot `browser-extension-ui-references-42-chatgpt-exporter-injected-menu-with-screenshot-mar.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/pionxzh/chatgpt-exporter/HEAD/docs/readme/hero-en-light.png -->

> [!example]- Spec: ChatGPT Exporter — injected menu
> **What:** An extension adding an export menu to the ChatGPT web app's sidebar.
> **Layout:** Light ChatGPT page with "Good ideas shouldn't stay in a tab." and composer; bottom-left an injected menu card: Setting, Copy Text, Screenshot + Markdown (side by side), HTML + JSON, Export All.
> **Palette:** `#FCFCFC` (measured), `#E3E4E5` borders, black icons.
> **Type:** 13–14 px.
> **Components:** Two-column menu grid with icons.
> **Why it works:** Matches the host app's style (radius, borders) so it feels native; grid fits more formats in less height.
> **Rebuild:** Mount into the host's sidebar via `MutationObserver`; use host CSS variables where available, fall back to own tokens in Shadow DOM.

Source: [GitHub: pionxzh/chatgpt-exporter](https://github.com/pionxzh/chatgpt-exporter)

## Patterns across these references

| Surface | Size / constraint | Pattern |
|---|---|---|
| Toolbar popup | 25×25 to 800×600 px; closes on blur; reopens from scratch | Status (site + on/off + count) → 3–6 actions → More/Settings; open in < 100 ms; save state in `chrome.storage` |
| Toolbar badge | ~4 characters visible | Count or short state ("ON", "23"); colour = state |
| Side panel / sidebar | Chrome 114+ (`sidePanel`), Firefox `sidebar_action` | Persistent tools: tab trees, notes, chat; user-resizable width |
| Injected UI | Any page, hostile CSS | Shadow DOM, small footprint, anchored to the relevant element, dismissible, brand mark |
| Context menu | `contextMenus` API | Verb + object ("Save link to linkding") |
| Options page | Full tab | Settings nav + rows with descriptions; import/export settings |
| New tab | `chrome_url_overrides.newtab` | Clock/greeting/search + quick links; fast first paint; no heavy JS |
| DevTools panel | Inside DevTools, themed | Dense (11–12 px), tree + inspector, start screen with one primary action |
| Store images | CWS screenshots 1280×800 or 640×400 (≥ 1, ≤ 5); small promo tile 440×280; marquee 1400×560 | Real UI at 100 %, short headline, states side by side |

## What great looks like (acceptance checklist)
- [ ] Popup opens in < 100 ms with cached state; never blank while loading.
- [ ] Popup's first line answers "is it working on this site?"; current hostname shown.
- [ ] Popup width 320–400 px (or a deliberate larger two-pane ≤ 800×600); respects dark mode (`prefers-color-scheme`).
- [ ] Injected UI isolated in Shadow DOM, keyboard reachable, dismissible, and removed cleanly when the extension is disabled.
- [ ] No injected UI on sensitive pages unless the user acts (banking, password fields) — see [[Browser Extension Autofill and Pitfalls]].
- [ ] Options page has search or clear sections, import/export, reset to defaults.
- [ ] Keyboard shortcuts declared in `commands` and shown in the UI.
- [ ] Store screenshots show real UI, main states, and a one-line benefit; no fake ratings or awards you don't hold.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Building the popup like a full web app with routing and a 2 s load | Popup is ephemeral: render from cached storage instantly, fetch in background |
| Injecting global CSS that restyles the host page | Shadow DOM or CSS Modules with a unique prefix; never style `body`, `button` globally |
| Fixed-size popup taller than 600 px | Design within 800×600; scroll inner lists, not the whole popup |
| Timers in the popup script | Popup dies on close; use `chrome.alarms` + service worker, show state via badge |
| One giant settings page with no structure | Left nav sections, rows with descriptions (AdGuard pattern) |
| Store screenshots that are just a logo | Real UI at 1280×800 with a short headline |
| Ignoring dark mode | Popups and side panels must follow `prefers-color-scheme` |

## Worked example — popup + side panel for a reading-time browser extension

**Brief:** an example extension "ReadLater+" that estimates reading time, saves articles, and shows a reading queue in the side panel. References: uBlock (status-first popup), linkding (prefilled save form), Tree Style Tab (side panel list), Tomato Clock (badge).

**Popup (360 × ~420 px):**
1. Header: logo 20 px · "ReadLater+" · settings icon.
2. Status card: page title (2 lines max), hostname, "7 min read · 1,640 words".
3. Primary button "Save to queue" (or "Saved ✓ · Remove" if already saved).
4. Secondary: "Open queue in side panel".
5. Footer: queue count "12 in queue · 1 h 24 m".

**Side panel:** search, filter chips (All / Unread / Done), list rows (favicon, title, host, minutes, progress bar), drag to reorder, swipe/× to remove with Undo toast.

**Badge:** minutes for the current page ("7m") when the page looks like an article; blank otherwise.

Not run — check before use.

```json
// manifest.json (MV3, Chrome 116+ for sidePanel.open from a user gesture)
{
  "manifest_version": 3,
  "name": "ReadLater+",
  "version": "1.0.0",
  "action": { "default_popup": "popup.html", "default_title": "ReadLater+" },
  "side_panel": { "default_path": "sidepanel.html" },
  "background": { "service_worker": "background.js", "type": "module" },
  "permissions": ["storage", "sidePanel", "activeTab", "scripting"],
  "commands": { "_execute_action": { "suggested_key": { "default": "Alt+Shift+R" } } }
}
```

```tsx
// popup.tsx — React 19 + Tailwind v4
import { useEffect, useState } from "react";
type Page = { title: string; url: string; minutes: number; words: number };

export function Popup() {
  const [page, setPage] = useState<Page | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => { (async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url?.startsWith("http")) return;
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id },
      func: () => { const w = (document.querySelector("article")?.textContent ?? document.body.innerText).trim().split(/\s+/).length; return w; } });
    const words = Number(result) || 0;
    setPage({ title: tab.title ?? tab.url, url: tab.url, words, minutes: Math.max(1, Math.round(words / 230)) });
    const { queue = [] } = await chrome.storage.local.get("queue");
    setSaved(queue.some((q: Page) => q.url === tab.url));
  })(); }, []);

  async function toggleSave() {
    if (!page) return;
    const { queue = [] } = await chrome.storage.local.get("queue");
    const next = saved ? queue.filter((q: Page) => q.url !== page.url) : [{ ...page, addedAt: Date.now() }, ...queue];
    await chrome.storage.local.set({ queue: next }); setSaved(!saved);
  }
  async function openPanel() {
    const win = await chrome.windows.getCurrent();
    await chrome.sidePanel.open({ windowId: win.id! }); window.close();
  }

  return (
    <main className="w-[360px] bg-white p-4 text-sm text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
      <header className="mb-3 flex items-center gap-2"><img src="icon-32.png" className="size-5" alt="" /><h1 className="font-semibold">ReadLater+</h1>
        <button onClick={() => chrome.runtime.openOptionsPage()} aria-label="Settings" className="ml-auto rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800">⚙</button></header>
      {page ? (
        <section className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
          <p className="line-clamp-2 font-medium">{page.title}</p>
          <p className="mt-0.5 text-xs text-zinc-500">{new URL(page.url).hostname}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{page.minutes} min <span className="text-sm font-normal text-zinc-500">· {page.words.toLocaleString()} words</span></p>
        </section>
      ) : <p className="rounded-xl border border-dashed p-3 text-zinc-500">This page can't be read (browser or extension page).</p>}
      <button disabled={!page} onClick={toggleSave} className="mt-3 w-full rounded-lg bg-indigo-600 py-2 font-medium text-white hover:bg-indigo-500 disabled:opacity-40">
        {saved ? "Saved ✓ · Remove" : "Save to queue"}</button>
      <button onClick={openPanel} className="mt-2 w-full rounded-lg border border-zinc-200 py-2 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800">Open queue in side panel</button>
    </main>
  );
}
```

## Second worked example — a Roblox creator helper extension (injected UI)

**Brief:** an example extension that adds a "Copy asset ID" button and a compact stats chip next to item titles on a creator marketplace page. References: Return YouTube Dislike (native-looking injection), Octotree (pushes layout), Firefox Relay (anchored button).

- **Inject next to the title**, styled to match the host (same radius, font, button height); fallback tokens inside Shadow DOM.
- **Feedback:** button label flips to "Copied" for 1.5 s ([[Notifications, Toasts and Alerts - Designing a Feedback System]]).
- **Respect the host:** only run on matching URL patterns; observe SPA navigation; remove nodes on disable.

Not run — check before use.

```ts
// content.ts — runs on the marketplace item page (match pattern in manifest)
function mount() {
  const title = document.querySelector("h1");
  if (!title || title.parentElement?.querySelector("[data-rlx-chip]")) return;
  const id = location.pathname.match(/\/(\d+)(?:\/|$)/)?.[1];
  if (!id) return;
  const host = document.createElement("span");
  host.dataset.rlxChip = "";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      :host { all: initial; display: inline-flex; margin-inline-start: 8px; vertical-align: middle; }
      button { font: 600 12px/1 system-ui, sans-serif; padding: 6px 10px; border-radius: 8px;
               border: 1px solid rgb(0 0 0 / .15); background: #fff; color: #111; cursor: pointer; }
      button:focus-visible { outline: 2px solid #335FFF; outline-offset: 2px; }
      @media (prefers-color-scheme: dark) { button { background: #1f2023; color: #f2f2f2; border-color: rgb(255 255 255 / .15); } }
    </style>
    <button type="button" aria-label="Copy asset ID ${id}">Copy ID</button>`;
  const btn = root.querySelector("button")!;
  btn.addEventListener("click", async () => {
    await navigator.clipboard.writeText(id);
    btn.textContent = "Copied"; setTimeout(() => (btn.textContent = "Copy ID"), 1500);
  });
  title.insertAdjacentElement("afterend", host);
}
new MutationObserver(() => mount()).observe(document.body, { childList: true, subtree: true });
mount();
```

## FAQ

**Popup or side panel?** Popup for quick, one-shot actions tied to the current tab; side panel for anything people keep open while browsing (lists, chat, notes). Chrome lets one extension offer both.

**How wide should a popup be?** 320–400 px for most; up to ~640 × 480 for master–detail (Tab Session Manager). Never exceed 800×600.

**Can I use React/Tailwind in an extension?** Yes; frameworks like WXT and Plasmo set up Vite, HMR and per-browser builds. Keep popup bundles small for fast opening.

**Firefox and Safari?** Firefox supports MV3 with some differences (sidebars via `sidebar_action`; background scripts can be event pages). Safari web extensions are packaged through Xcode. Test UI sizes per browser; system fonts differ.

**How do I make injected UI accessible?** Real `<button>`s, focusable, labelled; don't trap focus; announce state with an `aria-live` region inside the shadow root; never block the host's keyboard shortcuts.

**What should store screenshots show?** The popup or panel at real size, in context, with one benefit line; show the key states. Don't claim badges like "Editor's Choice" or "Featured" unless the store gave them — Chrome's listing guidance says misleading status claims are not allowed.

## Pitfalls
- **Screenshots in this note are store/promo images**, often composites; actual popups may be smaller.
- **Host pages change.** Injected UI that targets class names breaks; prefer stable attributes and test regularly.
- **Dark mode in injected UI** must follow the host page, not only the OS (a dark site on a light OS).
- **Popup closes on focus loss**, including when a file picker or `alert()` opens; do heavy flows in a full tab.

## Unverified / changes fast
- Chrome popup limits (25×25 to 800×600) and `sidePanel` availability (Chrome 114+, `sidePanel.open()` from a user gesture in Chrome 116+) — Chrome docs, checked 2026-12-01; the 116+ detail is **unverified**.
- Chrome Web Store image sizes (screenshots 1280×800 or 640×400, up to 5; small promo tile 440×280; marquee 1400×560) — Chrome "Supplying images" and listing docs, checked 2026-12-01.
- AMO daily-user counts quoted (uBlock Origin ~11.6 M) change daily.
- Firefox MV3 sidebar and background differences — check MDN before relying on them.

## Real-world references
- [[Browser Extensions Build Guide]] · [[Template - Chrome MV3 Extension]] · [[Browser Extension End-to-End Testing]] · [[Browser Extension Autofill and Pitfalls]]
- [[Plugin and Extension Architectures]] — if your own app needs extensions.
- Chrome for Developers: extension UI docs (action, sidePanel, devtools, options); MDN WebExtensions: popups, sidebars, options pages.

## Sources
- Firefox Add-ons API (`addons.mozilla.org/api/v5/addons/addon/<slug>/`) for preview images, captions and daily users, checked 2026-12-01.
- GitHub READMEs of uBlock Origin, Tab Session Manager, Surfingkeys, AdGuard, ChatGPTBox, ChatGPT Exporter, Redux DevTools, Lighthouse, checked 2026-12-01.
- Chrome for Developers: `chrome.action` popup size limits; `sidePanel` API (Chrome 114+); "Creating a great listing page" and "Supplying images" (checked 2026-12-01).
- MDN: WebExtensions popups (800×600 maximum), checked 2026-12-01.

## Related
- [[UI References MOC]] · [[AI Chat and Assistant Interface References]] · [[Terminal and TUI App UI References]]
- [[Sleek SaaS and Web App UI References]] · [[Web and SaaS UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]]
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] · [[Component State Matrix]] · [[Forms and Validation UX]]
