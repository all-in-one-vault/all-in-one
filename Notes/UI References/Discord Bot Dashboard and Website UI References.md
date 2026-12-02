---
created: 2026-11-30
updated: 2026-11-30
tags: [ui-reference, discord-bot, dashboard, web-ui, components-v2]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "32 reference images for Discord bot products: web dashboards (Circle, Wick, Statbot, BotGhost, Tickets), bot website banners (MEE6, top.gg, Bloxlink) and in-Discord message design (official Components V2, modals, selects, store and SKU cards), each with a spec, hex palette and Tailwind or discord.js rebuild hints."
use-when: ["building a web dashboard for a Discord bot (server picker, module toggles, settings pages)", "designing bot messages with Components V2, embeds, buttons, selects and modals", "making a bot website, premium page or top.gg listing look professional", "designing ticket, moderation, leaderboard or verification flows", "showing premium features and prices inside Discord"]
stack: [discord, discord-js, discord-py, react, nextjs, tailwind]
level: intermediate
verified: 2026-11-30
---

# Discord Bot Dashboard and Website UI References

What polished Discord bots look like on the two surfaces users see: the **web dashboard / website** and the **messages inside Discord**. Images come from the bots' own websites (Circle, Wick, Statbot, BotGhost, Tickets, MEE6, top.gg, Bloxlink, YAGPDB) and from Discord's official developer documentation (Components V2, modals, monetization, linked roles). Part of [[UI References MOC]]. For how to build the bot itself, see [[Discord Bots Build Guide]] and [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

Note: Discord's developer docs moved from `discord.com/developers/docs` to `docs.discord.com/developers` (the old URLs redirect, checked 2026-11-30).

> [!summary] TL;DR
> - **Dashboard shell = server switcher + grouped sidebar + card grid.** Sidebar groups "Core settings" and "Plugins/Modules"; each module is one card with icon, one-line description, an on/off switch or "Configure ›" footer, and a small premium badge if paid (Circle, Wick).
> - **Settings read like sentences** ("When someone is *warned* *3* times within *3 months* then *kick* them" — Circle) and always show a **live preview** of the Discord message they produce (BotGhost tickets).
> - **Palette:** near-black `#0B0F14`–`#1C1D21` or Discord's own greys (`#313338`, `#2B2D31`, `#1E1F22`), one brand accent (cyan, pink, red), Discord blurple `#5865F2` reserved for "this happens in Discord" (invite, submit, buy).
> - **Messages:** Components V2 (flag `1 << 15`) lets a message be laid out like a card: Container with accent colour, Text Display headings, Section + Thumbnail, Media Gallery, buttons ordered safe → destructive. Max 40 components per message; 5 buttons per row; 25 options per select.
> - **Private first:** answer with ephemeral messages and offer "Share result"; ask structured questions in modals (user/channel selects), never for passwords or tokens.
> - **Premium:** price and period in the button text ("Subscribe for $4.99 / Month"), consistent product cards, plain scarcity ("1 / 1 Available"). Show VAT-inclusive prices to UK/EU users and tax-exclusive prices to US users if you sell on the web.

## Use this note when
- You are designing or rebuilding a bot dashboard (Next.js/React + Tailwind is the common stack) and want proven layouts.
- You are designing the messages your bot sends: welcome, tickets, moderation logs, leaderboards, shop/premium, verification.
- You need a bot website hero or social preview that looks professional.
- Read instead: [[Discord Bot Teardowns - What the Top Bots Do Right]] for feature teardowns, [[Discord Bot Features That Make a Great Bot]] for what to build, [[Discord Bot Security, Permissions and Abuse Prevention]] for OAuth and permissions, [[Web and SaaS UI References]] for general SaaS dashboards and landing pages, [[Dashboard and Settings Screen References]] for settings page patterns, [[Template - Discord Bot]] to start the code.

## Image-free specs: screens every bot dashboard needs

These patterns are common across MEE6, Dyno, Carl-bot, Dank Memer and Ticket Tool dashboards (login-gated, so no images here). Written from the public product pages and common practice; verify details against the live sites.

> [!example]- Spec: Server picker (after Discord login)
> **What:** The first screen after OAuth: "Select a server" grid.
> **Layout:** Centred heading; grid of server cards (3–4 per row on desktop, 1 on phones): blurred server icon as card background, round icon in front, server name, and a button: "Go to dashboard" (bot already in server) or "Set up / Invite" (bot missing). Servers where the user lacks Manage Server are hidden or greyed with a tooltip.
> **Palette:** Dark surface `#1E1F22`–`#2B2D31`, primary button in brand colour, invite button in `#5865F2`.
> **Components:** Search field when > 12 servers, "Refresh list" link, skeleton cards while loading.
> **Rebuild:** Fetch `GET /users/@me/guilds` with the user's OAuth token, filter by the `MANAGE_GUILD` permission bit (`0x20`), cross-check with the guilds your bot is in; invite link = OAuth2 URL with `scope=bot applications.commands`, `permissions=<minimum>`, `guild_id=<id>&disable_guild_select=true`.

> [!example]- Spec: Leaderboard page (levels/XP)
> **What:** Public per-server leaderboard (the MEE6-style pattern).
> **Layout:** Server header (icon, name, member count); top 3 highlighted (gold/silver/bronze accent); then rows: rank number, avatar, name, a thin XP progress bar to next level, level badge on the right; role rewards listed in a side column ("Level 10 → @Regular").
> **Palette:** Dark page, `#F5B700` / `#C0C6CF` / `#CD7F32` for top 3, accent bar colour.
> **Components:** Infinite scroll or pagination of 100, "your position" sticky row when logged in.
> **Rebuild:** `tabular-nums` for ranks and XP; avatar URLs from the Discord CDN; cache the page server-side (it is public and read-heavy).

> [!example]- Spec: Premium / pricing page
> **What:** Bot premium page.
> **Layout:** 2–3 plan cards (Free, Premium, Premium+ or per-server vs per-user), monthly/yearly toggle, comparison table of limits (e.g. custom commands, ticket panels, log retention), FAQ, "Manage subscription" link for existing customers.
> **Rebuild:** See [[Pricing Models for Desktop Utilities]] and [[Subscriptions vs One-Time vs Lifetime Deals]] for pricing logic; if selling inside Discord, use Discord's SKU/store features so the card in chat matches the web page.

## Web dashboards

Logged-in dashboards shown on the bots' own sites. All share the shell: server switcher, grouped sidebar, cards.

*(Screenshot `discord-bot-dashboard-and-website-ui-references-01-circle-bot-dashboard-plugin-grid.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://circlebot.xyz/showcase/features/overview.png -->

> [!example]- Spec: Circle — server dashboard (plugin grid)
> **What:** The web dashboard of Circle (a moderation/utility bot popular with Roblox communities): server switcher, sidebar of settings and plugins, and a 3-column grid of plugin cards.
> **Layout:** Top nav centred (Features, Dashboard, Commands, Premium, Docs, Support), avatar right. Left sidebar (~240px): server picker (icon + name + up/down chevrons), "CORE SETTINGS" group (Dashboard, Manage Premium, Settings, Commands, Usage Logs), "PLUGINS" group (Auto Reply, Auto Slowmode, Auto Punish, Automod, Ban Appeal, Custom Commands, Forms, Logging, Moderation…), premium plugins marked with a small gold badge; Server ID and a "GET SUPPORT" outline button pinned at the bottom. Main: "Dashboard" H1, "Managing Greenland" + gold "Premium Server" pill, "Jump to… Ctrl+K" search right; "Plugins" section with cards (icon tile, title, 2-line description, optional gold "Premium" pill, divider, "Configure plugin ›" footer).
> **Palette:** `#0B0F14` page (est.), `#11161D` cards and sidebar, `#1E2630` borders, `#38BDF8` active item / brand cyan (est.), `#F5B544` premium gold, `#E6EDF3` text, `#8B96A3` muted.
> **Type:** Inter-like sans; H1 28px bold; card titles 14px semibold; descriptions 13px; caps group labels 11px tracked.
> **Components:** Server switcher, grouped sidebar with badges, command-palette search (Ctrl+K), plugin cards with footer link, premium pills.
> **Why it works:** Every feature is one card with the same shape, so 15+ modules stay scannable. Premium is labelled but not shouted.
> **Rebuild:** Tailwind: shell `grid grid-cols-[240px_1fr] min-h-screen bg-[#0B0F14]`; cards `rounded-xl border border-white/5 bg-[#11161D] p-4 flex flex-col`, footer `mt-auto pt-3 border-t border-white/5 text-sm flex justify-between`; grid `grid gap-3 md:grid-cols-2 xl:grid-cols-3`.

Source: [Circle website: feature showcase](https://circlebot.xyz/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-02-circle-bot-auto-punish-rule-builder.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://circlebot.xyz/showcase/features/autopunish.png -->

> [!example]- Spec: Circle — "Auto Punish" settings page (sentence rule builder)
> **What:** A plugin settings page with a mode card and rules written as sentences with inline dropdowns.
> **Layout:** H1 "Auto Punish" + one-line description; top-right "Docs ↗" outline button and red outline "Disable". A "Thresholds mode" card with a stack icon and a kebab menu. "Punishment Rules" card: checkbox "Include automatic moderations" with helper text, then rule rows. Each rule row: coloured left border (orange for kick, red for ban), sentence "When someone is [warned ▾] [3] times within [3] [months ▾] then [kick ▾] them", trash icon right, then a "Modlog Reason" text input.
> **Palette:** As the dashboard, plus `#F97316` kick accent, `#EF4444` ban accent / destructive, `#38BDF8` checkbox.
> **Type:** H1 32px bold; sentence text 15px; inputs 14px semibold.
> **Components:** Inline select + number inputs inside a sentence, coloured severity border, destructive button styled outline-only.
> **Why it works:** Rules read like English, so admins understand them without docs. Severity colour on the left edge shows the escalation ladder at a glance.
> **Rebuild:** React/Tailwind: `<div class="border-l-4 border-orange-500 rounded-lg bg-black/20 p-4 flex flex-wrap items-center gap-2">When someone is <Select/> <input type="number" class="w-14"/> times within …</div>`; store as `{ trigger: "warned", count: 3, window: { n: 3, unit: "months" }, action: "kick", reason }`.

Source: [Circle website: feature showcase](https://circlebot.xyz/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-03-wick-security-bot-dashboard-overview.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://wickbot.com/hero_placeholder.webp -->

> [!example]- Spec: Wick — security bot dashboard overview
> **What:** Wick (anti-nuke/security bot) dashboard: server overview with a security score ring and "Quick systems overview" toggle cards.
> **Layout:** Left sidebar: server name, Wizard, Overview (active, pink), Miscellaneous, Permits, Appeals; groups Auto Mod (General, Filters, Whitelist, Panic Mode), Anti Nuke (…), Server Joins (Join Gate, Join Raid, Verification). Main: magenta-to-black gradient hero, "OVERVIEW / World Of Walker" title, a details card (server name, IDs, members, type tag) with a security score ring "67%" in orange; "QUICK SYSTEMS OVERVIEW" grid of cards (Auto Mod, Anti Nuke, Join Gate, Join Raid, Verification), each with a pink left strip with an icon, description and a green "Settings" toggle.
> **Palette:** `#8E1F6E` → `#120A16` hero gradient (est.), `#E0457B` active pink, `#1A1A1F` cards, `#F97316` score ring, `#22C55E` toggles.
> **Type:** Sans 12–14px; title 20px bold.
> **Components:** Security score ring, module cards with on/off toggles, grouped sidebar.
> **Why it works:** A single score answers "how protected am I?"; toggles on cards let admins enable systems without opening each page.
> **Rebuild:** Score ring as SVG `circle` with `stroke-dasharray`; module card `grid grid-cols-[48px_1fr]` with the left strip `bg-pink-600`; toggles are real `<button role="switch" aria-checked>`.

Source: [Wick website](https://wickbot.com/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-04-statbot-server-stats-dashboard.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://statbot.net/img/server-stats-preview-dark.webp -->

> [!example]- Spec: Statbot — server statistics dashboard
> **What:** Statbot's analytics view for a server: messages bar chart, top members and top channels tables.
> **Layout:** Top nav (logo, Invite Bot, Docs & Commands, Support, Premium, Blog; theme toggle and avatar right). Left sidebar with server picker and sections (Manage, Stats: Overview, Messages, Voice, Presence, Member Drilldown, Channel Drilldown). Main: range line chart strip on top, "Messages" card with a dense daily bar chart, then two tables side by side (Top Members, Top Channels) with rank, name, count.
> **Palette:** `#0D1117` page (est.), `#161B22` cards, `#58A6FF` bars, `#C9D1D9` text, `#30363D` borders.
> **Type:** 12–13px sans; small card titles with grey subtitles.
> **Components:** Range brush chart, bar chart, ranked tables, drilldown nav.
> **Why it works:** GitHub-dark palette and one chart colour keep a data-heavy page readable.
> **Rebuild:** Chart.js or Recharts `BarChart` with `barCategoryGap={1}`, single colour; tables `text-sm tabular-nums`; follow [[Data Visualisation and Chart Design]].

Source: [Statbot website](https://statbot.net/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-05-botghost-ticket-panel-editor-with-live-preview.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://botghost.com/images/home/tickets.webp -->

> [!example]- Spec: BotGhost — Tickets module editor with live Discord preview
> **What:** Ticket system settings: header with status/actions, tabbed sections, panel editor and a live message preview on the right.
> **Layout:** Header: module icon + "Tickets" + NEW tag, actions (green "Update", red "Watch how it works", purple test-server selector, "Reset to Default", red "Enabled" toggle). Progress hint "Next: pick who answers tickets". Tabs (Panel, Opening, Staff tools, Automations, Closing, Transcripts) + settings search. Main: "Your panels" (cards Main panel / Panel 2 + "Add a panel"), form fields (Name, Channel), "How it looks" picker with 4 layout tiles (Card, List, Embed, Custom; selected one outlined red). Right column: live Discord preview of the panel message ("Need a hand? … Support / Billing / Report a member" buttons) and a numbered flow of what happens next.
> **Palette:** `#1C1D21` page, `#26272C` cards, `#EF4444` brand/selected, `#22C55E` update, `#5865F2` Discord accents.
> **Type:** 12–14px sans, dense.
> **Components:** Tabs, layout picker tiles, live preview, setup progress hint.
> **Why it works:** Live preview removes guesswork: admins see the exact message members will get while editing.
> **Rebuild:** Two-column `grid grid-cols-[1fr_360px] gap-4`; preview component renders the same JSON you send to Discord (embed/components) so preview and real message never drift.

Source: [BotGhost website](https://botghost.com/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-06-botghost-command-flow-builder.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://botghost.com/images/home/og-home.png -->

> [!example]- Spec: BotGhost — visual command builder (node graph)
> **What:** BotGhost (no-code bot maker) command editor: block library on the left, node canvas on the right.
> **Layout:** Far-left icon rail (coloured circular category icons). Blocks panel (~300px): title + help, tabs (Options, Actions, Conditions), search, list of blocks with icon tiles ("Send or Edit a Message", "Make an Image Card", "Edit a Button or Select Menu", "Send a Form", "Delete a Message", "Pin a Message"…). Canvas: dark dotted grid, nodes as small dark cards with a coloured icon and title, blue connector lines with dots, a green condition node; zoom/fit controls on the left edge; top-right "Playbacks" and "No problems" status pills.
> **Palette:** `#1E1F24` canvas (est.), `#2A2C33` nodes, `#3B82F6` connectors, `#22C55E` success node, `#F5F5F5` text, category colours red/purple/green/yellow.
> **Type:** Inter-like 12–13px.
> **Components:** Node graph, draggable block list, status pills, minimap-style zoom controls.
> **Why it works:** Bot logic (trigger → actions → conditions) becomes visible; drag from a library makes it approachable for non-coders.
> **Rebuild:** React Flow (xyflow) for the canvas: custom node components, `Background variant="dots"`, `Controls`; block list as draggable items with `onDragStart(e => e.dataTransfer.setData('application/reactflow', type))`.

Source: [BotGhost website](https://botghost.com/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-07-botghost-bot-status-header-with-stop-restart-invit.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://botghost.com/images/home/step3.webp -->

> [!example]- Spec: BotGhost — bot status header
> **What:** The bot's profile header inside the dashboard: avatar with online dot, name with edit pencil, "PREMIUM" tag, status message chip, user ID with copy, and Stop / Restart / Invite buttons.
> **Layout:** Banner gradient (purple) on top; 96px circular avatar overlapping the banner; name row; chips row; action buttons row (red outline Stop, neutral Restart, blurple Invite).
> **Palette:** `#5B3FD6` → `#2B2D31` banner gradient (est.), `#23A55A` online dot, `#ED4245` stop, `#5865F2` invite, `#2B2D31` page.
> **Type:** Display 28px name; 13px meta.
> **Components:** Discord-like profile card, copy-to-clipboard ID, power controls.
> **Why it works:** Looks like a Discord profile, so users instantly understand "this is my bot"; destructive Stop is outlined, not filled.
> **Rebuild:** Banner `h-24 bg-gradient-to-r from-violet-600 to-zinc-800`; avatar `-mt-12 size-24 rounded-full ring-4 ring-[#2B2D31] relative` + `absolute bottom-1 right-1 size-5 rounded-full bg-green-500 ring-4 ring-[#2B2D31]`.

Source: [BotGhost website](https://botghost.com/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-08-tickets-bot-support-hours-editor.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://tickets.bot/assets/img/support_hours.webp -->

> [!example]- Spec: Tickets (tickets.bot) — support hours editor
> **What:** Dashboard control: weekly schedule with a checkbox per day, time ranges, and red "CLOSED" chips for off days.
> **Layout:** Two info chips at top ("All times are in UTC", "Panel availability is restricted to configured hours"). Seven rows: checkbox + day in caps; open days show "09:00 to 17:00" time inputs; closed days show a red outline "CLOSED" chip. Footer quick actions: "Copy to weekdays", "Business hours", red "Set 24/7".
> **Palette:** `#313338` page, `#2B2D31` rows (alternating `#2E3036`, est.), `#23A55A` checkboxes, `#F23F43` closed chips.
> **Type:** 11–12px caps for days, mono-ish time inputs.
> **Components:** Weekly schedule rows, preset buttons, timezone notice.
> **Why it works:** Presets cover 90% of setups in one click; the timezone note prevents the most common mistake.
> **Rebuild:** `<table>` with `<input type="time" step="900">`; store per day `{ enabled, open: "09:00", close: "17:00" }` plus an IANA timezone, and show times in the admin's local zone too.

Source: [Tickets website](https://tickets.bot/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-09-tickets-bot-whitelabel-bot-profile-editor.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://tickets.bot/assets/img/whitelabel.webp -->

> [!example]- Spec: Tickets (tickets.bot) — white-label bot profile editor
> **What:** Settings for a custom-branded bot: app icon upload, name and "About Me" description.
> **Layout:** Left: square icon tile with the current avatar, small upload badge, "Remove" link. Right: NAME input; DESCRIPTION label with "(MAXIMUM 400 CHARACTERS)" and helper text; textarea.
> **Palette:** Discord dark greys, `#00A8FC` link blue.
> **Type:** 11px caps labels, 14px inputs.
> **Components:** Avatar uploader, labelled inputs with limits.
> **Why it works:** Mirrors Discord's own app settings so it feels native.
> **Rebuild:** Show limits in the label and a live counter; validate image type/size client-side and again on the server.

Source: [Tickets website](https://tickets.bot/)

## Bot websites, banners and onboarding

Marketing surfaces: social previews, milestone banners and first-run cards.

*(Screenshot `discord-bot-dashboard-and-website-ui-references-10-mee6-social-banner-with-mascots.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn-longterm.mee6.xyz/assets/og_image.png -->

> [!example]- Spec: MEE6 — brand banner (site/social preview)
> **What:** MEE6's Open Graph image: headline "Build the best Discord Server!" with its blue blob mascots in costumes on a moonlit hill.
> **Layout:** Headline top-left (2 lines), mascots on the right half, wordmark bottom-left.
> **Palette:** `#23252E` night sky (est.), `#4FA3F7` mascot blue, `#F5F0E6` moon, `#FFFFFF` text.
> **Type:** Heavy rounded geometric sans ~48px.
> **Components:** Mascot group, wordmark.
> **Why it works:** A friendly mascot makes a moderation/levelling tool feel approachable; the line is a promise, not a feature list.
> **Rebuild:** OG image 1200x630 with headline in the left 55%, art right; keep text inside a 1100x530 safe area so Discord/Twitter crops don't cut it.

Source: [MEE6 website](https://mee6.xyz/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-11-top-gg-social-preview.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.top.gg/web-assets/social-preview.png -->

> [!example]- Spec: top.gg — directory banner
> **What:** top.gg's social preview: logo, "Explore millions of Discord Bots & Servers", and a scattered cloud of round bot avatars.
> **Layout:** Text block left-centre; avatars on the right, varied sizes, some rotated tiles.
> **Palette:** `#1A0F1E` → `#3A1426` dark plum gradient (est.), `#FF3366` top.gg red-pink, `#FFFFFF` text.
> **Type:** Bold geometric sans; tagline 32px regular.
> **Components:** Avatar collage.
> **Why it works:** Shows scale ("millions") visually with real bot avatars.
> **Rebuild:** For your own bot listing page, use a 1200x630 card with your avatar large, 3 feature words and the invite count; top.gg bot pages support a long Markdown/HTML description, so add screenshots of your best messages there.

Source: [top.gg website](https://top.gg/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-12-bloxlink-one-million-servers-banner.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://blox.link/bloxlink/bloxlink-million-servers.png -->

> [!example]- Spec: Bloxlink — milestone banner
> **What:** Bloxlink (Roblox–Discord verification bot) celebration banner: "Bringing Roblox to Discord", huge "ONE MILLION SERVERS" in multicolour outlined letters, logo, confetti poppers.
> **Layout:** Small eyebrow line top-left; centred giant headline; logo below; poppers either side; blurred site screenshot behind.
> **Palette:** `#1B1E2B` dark blurred backdrop, rainbow letter fills, `#E33A3A` Roblox-red accent, `#5865F2` Discord accent.
> **Type:** Heavy rounded display with white outline.
> **Components:** Milestone number, brand lockup.
> **Why it works:** Social proof as a celebration; good template for "X servers" announcements.
> **Rebuild:** Keep milestone banners for announcements/embeds (image in an embed or Media Gallery), not on the dashboard itself.

Source: [Bloxlink website](https://blox.link/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-13-botghost-onboarding-step-card.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://botghost.com/images/home/step1.webp -->

> [!example]- Spec: BotGhost — "create your bot" step card
> **What:** Onboarding card: "Open the Discord Developer Portal" with three numbered steps and one big blurple button.
> **Layout:** Dark card; title 22px bold; 2-line intro; numbered list with red circular step numbers; full-width blurple button with the Discord logo and an external-link icon.
> **Palette:** `#1B1C20` card, `#5865F2` Discord blurple button, `#E5484D` step badges (est.), `#C9CCD3` body.
> **Type:** Pixel-ish rounded display face for titles (BotGhost brand), sans body 15px; key UI labels in bold.
> **Components:** Numbered step badges, external-link button.
> **Why it works:** Tells the user exactly what will happen ("opens in a new tab, keep this tab open") before sending them away.
> **Rebuild:** `<ol class="space-y-3">` with `before:` counters or explicit `<span class="grid size-6 place-items-center rounded-full bg-red-500/20 text-red-400">1</span>`; button `bg-[#5865F2] hover:bg-[#4752C4] rounded-lg w-full py-3`.

Source: [BotGhost website](https://botghost.com/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-14-botghost-command-builder-card-with-slash-command-p.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://botghost.com/images/home/step2.webp -->

> [!example]- Spec: BotGhost — "Command Builder" feature card
> **What:** Marketing card that previews a slash command (`/ban user @spammer`) flowing into an action ("Ban the member").
> **Layout:** Dotted dark background; red "START HERE" pill top-left; a fake Discord input showing `/ban` in red, a "user" chip and a greyed mention; dashed connector down to an action node; bottom: red icon tile + "Command Builder" + subtitle and a full-width red "New command →" button.
> **Palette:** `#1A1B1F` card, `#EF4444` brand red, `#2A2B30` chips, `#9CA3AF` muted.
> **Type:** Rounded display for titles, sans 14px body.
> **Components:** Fake slash-command preview, dashed flow connector, CTA.
> **Why it works:** Shows the end result (what members will type) next to the tool that makes it.
> **Rebuild:** Slash preview `font-mono text-sm`, `/ban` in `text-red-400`, option chips `rounded bg-white/10 px-1.5`; connector `border-l-2 border-dashed border-red-500/50 h-8 mx-auto`.

Source: [BotGhost website](https://botghost.com/)

## In-Discord message design: official components

Discord's own documentation images. These show the current, supported way to lay out bot messages.

*(Screenshot `discord-bot-dashboard-and-website-ui-references-15-discord-components-v2-container-with-image-and-but.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/discord/discord-api-docs/main/images/components/container.png -->

> [!example]- Spec: Discord — Components V2 Container (official docs)
> **What:** From Discord's developer docs: a Container component with a blue accent bar, a large text heading ("You have encountered a wild coyote!"), an image, a prompt and three buttons (Primary "Pet it!", Secondary "Attempt to feed it", Danger "Run away!").
> **Layout:** Message from an app ("Helper APP 9:18 AM"); container with a left accent stripe and rounded corners; Text Display (Markdown `#` heading) → Media/Thumbnail → Text Display → Action Row of buttons.
> **Palette:** `#2B2D31` container (est.), `#3B82F6`-ish accent stripe (set by `accent_color`), `#5865F2` primary, `#4E5058` secondary, `#DA373C` danger.
> **Type:** gg sans; heading via Markdown `#` ~24px bold; body 16px.
> **Components:** Container, Text Display, Media Gallery/Thumbnail, Action Row, Buttons (styles 1 Primary, 2 Secondary, 4 Danger).
> **Why it works:** Layout is now in the components themselves (no embed fields), so bot messages can look like small app screens.
> **Rebuild:** Send with message flag `IS_COMPONENTS_V2` (`1 << 15`); `content`/`embeds` can't be used with it; up to 40 components per message; container `accent_color` 0x000000–0xFFFFFF.

Source: [Discord Developer Docs (images from discord/discord-api-docs)](https://docs.discord.com/developers/components/overview)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-16-discord-section-with-thumbnail-accessory.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/discord/discord-api-docs/main/images/components/section.png -->

> [!example]- Spec: Discord — Section with Thumbnail (patch notes message)
> **What:** Official docs example: "Real Game v7.3" patch notes as a Section: heading, intro, bullet list, small footnote, with a thumbnail image on the right.
> **Layout:** Text left (heading, paragraph, 4 bullets, grey small text), 80px square thumbnail right.
> **Palette:** Discord dark, white heading, `#B5BAC1` small text.
> **Type:** Markdown `##` heading, `-` bullets, `-#` subtext.
> **Components:** Section (1–3 Text Displays + one accessory: Thumbnail or Button).
> **Why it works:** Changelog reads like a web card; Markdown subtext (`-#`) gives a quiet footnote.
> **Rebuild:** `{ type: 9, components: [{ type: 10, content: "## Real Game v7.3\n…" }], accessory: { type: 11, media: { url: "attachment://icon.png" } } }` (Section = 9, Text Display = 10, Thumbnail = 11).

Source: [Discord Developer Docs (images from discord/discord-api-docs)](https://docs.discord.com/developers/components/overview)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-17-discord-media-gallery-of-webcam-shots.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/discord/discord-api-docs/main/images/components/media-gallery.png -->

> [!example]- Spec: Discord — Media Gallery
> **What:** Official docs example: "Live webcam shots as of 18-04-2025" with a 1 large + 2 stacked image gallery.
> **Layout:** Text Display line, then a Media Gallery that auto-arranges 3 images (big left, two right).
> **Palette:** Images supply colour.
> **Type:** 16px body.
> **Components:** Media Gallery (1–10 items, each with optional description/alt text ≤ 1024 chars).
> **Why it works:** Native gallery layout without composing an image server-side.
> **Rebuild:** `{ type: 12, items: [{ media: { url }, description: "Front gate" }, …] }`; always set `description` for accessibility.

Source: [Discord Developer Docs (images from discord/discord-api-docs)](https://docs.discord.com/developers/components/overview)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-18-discord-string-select-open-with-emoji-options.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/discord/discord-api-docs/main/images/components/string-select.png -->

> [!example]- Spec: Discord — string select menu, opened
> **What:** Docs close-up: "Favorite bug?" select open with options Ant "(best option)", Butterfly, Caterpillar, each with an emoji.
> **Layout:** Collapsed bar with placeholder + chevron; dropdown list with emoji left, label, optional description.
> **Palette:** `#1E1F22` select, `#2B2D31` list, white text, grey descriptions.
> **Type:** 16px labels, 14px descriptions.
> **Components:** String Select (options ≤ 25; placeholder ≤ 150 chars; label/value/description ≤ 100 chars).
> **Why it works:** Emoji make options scannable; descriptions explain the default.
> **Rebuild:** Use selects instead of 5+ buttons; set `min_values`/`max_values` for multi-select.

Source: [Discord Developer Docs (images from discord/discord-api-docs)](https://docs.discord.com/developers/components/overview)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-19-discord-slash-command-autocomplete-list.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/discord/discord-api-docs/main/images/command.png -->

> [!example]- Spec: Discord — slash command picker
> **What:** The composer's command list for `/per`: "COMMANDS MATCHING /per", the app's icon, `/permissions` with description "Get or edit permissions for a user or role".
> **Layout:** Popup above the message box; caps header; rows with app avatar, command name bold and description grey.
> **Palette:** `#2B2D31` popup, `#B5BAC1` description.
> **Type:** 14–16px.
> **Components:** Command name + description (≤ 100 chars).
> **Why it works:** The description is the command's help text at the moment of use; write it as a verb phrase.
> **Rebuild:** Command names lowercase, 1–32 chars; descriptions start with a verb ("Get or edit…"); group with subcommands (`/permissions view`, `/permissions edit`).

Source: [Discord Developer Docs (images from discord/discord-api-docs)](https://docs.discord.com/developers/interactions/application-commands)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-20-discord-modal-with-warning-and-text-input.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/discord/discord-api-docs/main/images/components/modal-desktop.png -->

> [!example]- Spec: Discord — modal (official docs)
> **What:** "My Cool Modal": an app icon + title, a yellow warning box "This form will be submitted to Nelly. Do not share passwords or other sensitive information.", a required NAME field, Cancel and Submit.
> **Layout:** Centred dialog ~440px wide; warning banner (Discord adds this automatically) under the title; field label caps 12px with red asterisk; input full width; footer buttons right-aligned.
> **Palette:** `#313338` modal, `#1E1F22` input, `#F0B232` warning border/icon, `#5865F2` Submit.
> **Type:** gg sans; title 20px; labels 12px bold caps.
> **Components:** Modal, Label + Text Input.
> **Why it works:** Simple, native, and the platform itself warns users about sensitive data.
> **Rebuild:** Respond to an interaction with type 9 (MODAL); title ≤ 45 chars; Label `label` ≤ 45 and `description` ≤ 100 chars; Text Input `max_length` ≤ 4000. Never ask for passwords or tokens in a modal.

Source: [Discord Developer Docs (images from discord/discord-api-docs)](https://docs.discord.com/developers/components/overview)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-21-discord-ephemeral-message-with-show-more-and-share.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/discord/discord-api-docs/main/images/tutorials/examples-ephemeral-message.png -->

> [!example]- Spec: Discord — ephemeral result with "Share" option
> **What:** A "Word Lookup" bot answers privately with synonyms in three bordered blocks and two buttons (Show more, Share result); footer "Only you can see this • Dismiss message".
> **Layout:** Message with quote-style blocks (left border), each with bold word + part of speech + definition; buttons below.
> **Palette:** Discord dark, `#5865F2` primary, `#4E5058` secondary.
> **Type:** 14–16px.
> **Components:** Ephemeral flag (`1 << 6`), action row.
> **Why it works:** Private by default, public on purpose: avoids spamming the channel.
> **Rebuild:** Reply with `flags: MessageFlags.Ephemeral`; "Share result" posts a normal follow-up in the channel.

Source: [Discord Developer Docs (images from discord/discord-api-docs)](https://docs.discord.com/developers/interactions/receiving-and-responding)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-22-discord-user-installed-app-stats-message-with-butt.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/discord/discord-api-docs/main/images/components/multiple-buttons-example-1.png -->

> [!example]- Spec: Discord — interaction response with embed + buttons ("Pikachu Info")
> **What:** "muffins used /stats with Nelly": the app replies with an embed (title "Pikachu Info" in link blue, stat line, thumbnail) and three buttons Evolve (blurple), Trade (grey), Release (red).
> **Layout:** Interaction header line above the message; embed with left colour bar; action row.
> **Palette:** `#5865F2` primary, `#4E5058` secondary, `#DA373C` danger, `#00A8FC` embed title link.
> **Type:** gg sans 14–16px.
> **Components:** Embed (legacy, still supported) + Action Row of Buttons.
> **Why it works:** Classic and robust: stats in the embed, next actions as buttons ordered safe → destructive.
> **Rebuild:** Put the destructive button last and confirm it with a follow-up ephemeral "Are you sure?" or a modal.

Source: [Discord Developer Docs (images from discord/discord-api-docs)](https://docs.discord.com/developers/components/overview)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-23-discord-user-installed-game-match-request-message.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/discord/discord-api-docs/main/images/tutorials/user-install-game-message.png -->

> [!example]- Spec: Discord — user-installed app game invite
> **What:** "shay used /game": a "Realms of Wumpus" app posts "Game match request" with start time and max players, and a blurple "Join" button.
> **Layout:** Rounded card with title, mention line, 2-column fields (Start time / Max players), button.
> **Palette:** `#2B2D31`, `#5865F2`.
> **Type:** 16px title, 14px fields.
> **Components:** Embed fields (inline), one primary button.
> **Why it works:** One clear call to action; key facts in two columns.
> **Rebuild:** User-installable commands need `integration_types: [1]` and suitable `contexts`; keep the message self-contained because the app may not be in that server.

Source: [Discord Developer Docs (images from discord/discord-api-docs)](https://docs.discord.com/developers/tutorials/developing-a-user-installable-app)

## Tickets, moderation and roles messages

How real bots present their core flows in chat.

*(Screenshot `discord-bot-dashboard-and-website-ui-references-24-tickets-bot-modal-form-preview.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://tickets.bot/assets/img/forms.webp -->

> [!example]- Spec: Tickets (tickets.bot) — modal form feature
> **What:** Feature image: a Discord modal "Reporting Example" with a user select, a channel select and a paragraph input.
> **Layout:** Big "Forms" heading; modal card: title with app icon, close X; labelled fields with red required asterisks; user select with avatar and clear/chevron; channel select with `#` icon; textarea with character counter "969"; Cancel (dark) and Submit (blurple) buttons.
> **Palette:** Discord dark: `#313338` page, `#2B2D31` modal (est.), `#1E1F22` inputs, `#5865F2` Submit, `#F23F43` required star.
> **Type:** gg sans (Discord's font) 14–16px; field labels 12px bold.
> **Components:** Modal with Label + User Select + Channel Select + Text Input (Discord's newer modal components).
> **Why it works:** Structured input (pick a user, pick a channel) instead of free text makes reports actionable.
> **Rebuild:** discord.js / API modal with Label components wrapping a user select, channel select and paragraph text input (`style: 2`, `max_length` ≤ 4000). Action rows for text inputs in modals are deprecated in favour of Label.

Source: [Tickets website](https://tickets.bot/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-25-tickets-bot-select-menu-panel.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://tickets.bot/assets/img/select.webp -->

> [!example]- Spec: Tickets (tickets.bot) — select-menu ticket panel
> **What:** A panel message: embed with a blurple left border ("Support Tickets", description) and an open string select listing categories with emoji (Billing Support selected with a check, Account Issues, General Support).
> **Layout:** Embed card; select menu under it opened as a dropdown list.
> **Palette:** `#2B2D31` embed, `#5865F2` left border and check, `#1E1F22` select.
> **Type:** gg sans; embed title 16px bold, description 14px.
> **Components:** Embed + String Select (max 25 options, label/description ≤ 100 chars).
> **Why it works:** One message, one choice: users route themselves to the right team.
> **Rebuild:** `new StringSelectMenuBuilder().setCustomId('ticket:category').addOptions({ label: 'Billing Support', value: 'billing', emoji: '💵', description: 'Payments and refunds' }, …)`.

Source: [Tickets website](https://tickets.bot/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-26-yagpdb-automod-message-illustration.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://yagpdb.xyz/static/img/automod1.png -->

> [!example]- Spec: YAGPDB — automod action message (illustrated)
> **What:** YAGPDB's homepage illustration of a Discord window: the bot's automod log message (user muted, reason, expiry) with an embed and thumbnail.
> **Layout:** Simplified Discord client: server rail, channel list (grey bars), message area, member list (coloured dots). The message: bot avatar + name + BOT tag, embed with user line, "Muted …", "Reason: Automoderator: Sending server invites to another server. (Logs)", "Expires after: 5 minutes", square thumbnail.
> **Palette:** `#36393F` legacy Discord dark (est.), `#E0675A` YAGPDB coral, `#5865F2` BOT tag, grey placeholder bars `#4F545C`.
> **Type:** Whitney-style sans 12–13px.
> **Components:** Placeholder-bar UI illustration, moderation embed.
> **Why it works:** Placeholder bars keep the focus on the one real message; shows exactly what admins will see.
> **Rebuild:** For your site, render real message HTML in a fake Discord frame (or use `@skyra/discord-components` web components) instead of screenshots, so it stays crisp and themeable.

Source: [YAGPDB website](https://yagpdb.xyz/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-27-yagpdb-warn-command-illustration.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://yagpdb.xyz/static/img/moderation1.png -->

> [!example]- Spec: YAGPDB — warn command and response (illustrated)
> **What:** A user types `-warn @user This is a test warn`; the bot replies with an embed: warned user, reason, "(Logs)" link, plus a 👌 reaction.
> **Layout:** Same simplified client; two messages stacked.
> **Palette:** As above.
> **Type:** As above.
> **Components:** Command message, moderation embed, reaction.
> **Why it works:** Input → output shown together; the viewer learns the command by reading one picture.
> **Rebuild:** Modern bots should use slash commands (`/warn user:@x reason:…`) and an ephemeral confirmation to the moderator, plus a public or log-channel embed.

Source: [YAGPDB website](https://yagpdb.xyz/)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-28-yagpdb-role-menu-with-reactions.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://yagpdb.xyz/static/img/rolemenu1.png -->

> [!example]- Spec: YAGPDB — reaction role menu (illustrated)
> **What:** A role menu message: "Role Menu: react to give yourself a role" with emoji options and reaction counts.
> **Layout:** Bot message with title line and two option lines (emoji + label), reaction chips under it.
> **Palette:** As above, `#5865F2` reacted-chip border.
> **Type:** Monospace option labels.
> **Components:** Reaction role menu.
> **Why it works:** Very simple self-service roles.
> **Rebuild:** Today prefer buttons or a Role Select / String Select (no reaction rate limits, clearer state, works on mobile): one Action Row with up to 5 buttons, or one select with up to 25 options.

Source: [YAGPDB website](https://yagpdb.xyz/)

## Premium, store and linked roles

Selling and verification inside Discord.

*(Screenshot `discord-bot-dashboard-and-website-ui-references-29-discord-store-embed-with-open-store-button.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/discord/discord-api-docs/main/images/monetization/store_embed.png -->

> [!example]- Spec: Discord — app Store embed (monetization)
> **What:** Official monetization docs: an embed-like card "Sandscape Store — 1 Subscription, 2 Items" with a store icon label and an "Open Store" blurple button and a link icon.
> **Layout:** Card with small caps label (store icon + "SANDSCAPE"), app avatar, title + count line, button right.
> **Palette:** `#2B2D31` card, `#5865F2` button.
> **Type:** 16px title, 14px meta.
> **Components:** Store link card generated by Discord.
> **Why it works:** Native, trusted purchase entry point inside chat.
> **Rebuild:** Paste the app's store link (or use Discord's premium/SKU link features) — the card is rendered by Discord; check current monetization docs and eligibility for your region.

Source: [Discord Developer Docs (images from discord/discord-api-docs)](https://docs.discord.com/developers/monetization/overview)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-30-discord-app-shop-modal-with-item-cards.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/discord/discord-api-docs/main/images/monetization/premium-items.png -->

> [!example]- Spec: Discord — in-Discord App Shop
> **What:** A full app shop overlay inside the Discord client: "App Shop — Items" grid of 6 product cards (Gold Pack, Double Gold Pack, Gold bundle, Pile of Gold, Buried Treasure Chest, Mega Gold Chest) with photo, name, description, "1 / 1 Available" and "Buy for $x.99" blurple buttons.
> **Layout:** Modal over the client; 3-column grid; each card image top (~55%), text, footer with availability left and price button right.
> **Palette:** `#2B2D31` cards, warm product photos, `#5865F2` buy buttons.
> **Type:** 14px names, 12px descriptions.
> **Components:** Product cards, availability counter, price buttons.
> **Why it works:** Consistent cards with the price on the button; scarcity shown plainly ("1 / 1 Available").
> **Rebuild:** Mirror this layout on your bot's website premium page: same 3-column card grid, image top, price in the button, one-line benefit.

Source: [Discord Developer Docs (images from discord/discord-api-docs)](https://docs.discord.com/developers/monetization/overview)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-31-discord-sku-subscription-card.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/discord/discord-api-docs/main/images/monetization/sku_embed.png -->

> [!example]- Spec: Discord — subscription SKU card
> **What:** "Camel Pack — User subscription" card with "Details" (grey) and "Subscribe for $4.99 / Month" (blurple with shop icon).
> **Layout:** Store label row with link icon; avatar + title + type line; two buttons right.
> **Palette:** `#2B2D31`, `#4E5058`, `#5865F2`.
> **Type:** 16px title.
> **Components:** SKU embed with price-in-button.
> **Why it works:** Price and period are in the button text, so there are no surprises.
> **Rebuild:** On web, copy the pattern: button label "Subscribe for $4.99 / month", secondary "Details"; show taxes/VAT handling per region (UK/EU prices usually include VAT, US prices exclude sales tax).

Source: [Discord Developer Docs (images from discord/discord-api-docs)](https://docs.discord.com/developers/monetization/overview)

*(Screenshot `discord-bot-dashboard-and-website-ui-references-32-discord-linked-role-connected-dialog.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/discord/discord-api-docs/main/images/tutorials/linked-roles-connected.png -->

> [!example]- Spec: Discord — Linked Roles connection dialog
> **What:** "Cookie Linked Role Bot connected!" dialog with privacy text, a "CONNECTION PREVIEW" card (app name, "1,483 Cookies Eaten", "Powered by …") and a Done button.
> **Layout:** Dialog: title 24px, paragraph with links, preview card, footer button.
> **Palette:** `#313338` dialog, `#00A8FC` links, `#5865F2` Done.
> **Type:** gg sans.
> **Components:** Linked Roles metadata preview.
> **Why it works:** Shows exactly which data will be shown on the profile, building trust.
> **Rebuild:** Register role connection metadata, run OAuth2 with `role_connections.write`, then `PUT /users/@me/applications/{id}/role-connection`; good for "Verified Roblox player", "Level 50+" roles.

Source: [Discord Developer Docs (images from discord/discord-api-docs)](https://docs.discord.com/developers/tutorials/configuring-app-metadata-for-linked-roles)


## Patterns across these references

| Pattern | Seen in | Rule |
|---|---|---|
| Server switcher at the top of the sidebar | Circle, Wick, Statbot | Icon + name + chevrons; switching keeps the user on the same page for the new server |
| Grouped sidebar: core vs modules | Circle, Wick | 2–4 groups, caps labels 11px; premium items marked with a small badge, not hidden |
| Module card = icon, title, 1-line description, toggle/configure | Circle, Wick | Same height for every card; footer action aligned to the bottom |
| Command palette (Ctrl+K) | Circle | Jump to any module or setting by name; essential once you have 15+ modules |
| Sentence-style rule builder | Circle Auto Punish | Inline selects/number inputs inside a sentence; severity colour on the left edge |
| Live Discord preview next to the form | BotGhost tickets | Render the exact JSON you will send |
| Score ring for "health" | Wick security | One number + colour; click to see what lowers it |
| Destructive actions outlined, not filled | Circle "Disable", BotGhost "Stop" | Filled red only inside a confirm step |
| Buttons ordered safe → destructive | Discord docs examples | Primary first, Danger last |
| Ephemeral first, share on purpose | Word Lookup example | Default private replies, "Share result" button |
| Modals with selects instead of free text | Tickets forms | User/channel/role selects remove typos and IDs |

### Message design limits (Discord, checked 2026-11-30)

| Thing | Limit |
|---|---|
| Components per message (V2) | 40 total |
| Buttons per Action Row | 5 (or one select) |
| String Select options | 25; label/value/description ≤ 100 chars; placeholder ≤ 150 |
| Button label | 80 chars (Discord's guideline: about 34 with an icon, 38 without) |
| Text Display | 4000 chars per message/modal in total |
| Section | 1–3 Text Displays + 1 accessory (Button or Thumbnail) |
| Media Gallery | 1–10 items; alt text ≤ 1024 chars |
| Modal Label | label ≤ 45 chars, description ≤ 100 chars; Text Input value ≤ 4000 |
| `custom_id` | 1–100 chars |
| Components V2 flag | `IS_COMPONENTS_V2 = 1 << 15` (32768); disables `content` and `embeds`; can't be removed once sent |

### Dashboard tokens (dark, Discord-adjacent)

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0B0F14` (own brand) or `#313338` (Discord-like) | page |
| `--surface` | `#11161D` / `#2B2D31` | cards, sidebar |
| `--surface-2` | `#1E1F22` | inputs, selects |
| `--border` | `rgba(255,255,255,.06)` | card and divider lines |
| `--text` / `--muted` | `#E6EDF3` / `#8B96A3` | |
| `--accent` | your brand (e.g. `#38BDF8`) | active nav, toggles |
| `--discord` | `#5865F2` | invite, "open in Discord", submit in previews |
| `--success` / `--danger` / `--premium` | `#23A55A` / `#F23F43` / `#F5B544` | status, destructive, paid |
| Radius | 8 (inputs) / 12 (cards) / 9999 (pills) | |

## Worked example: module grid + Components V2 welcome message

Goal: an example community bot ("Harbor") with a dashboard module grid like Circle/Wick and a polished welcome message using Components V2. Not tied to any real bot.

**1. Module card grid (Next.js/React + Tailwind v4). Not run — check before use.**

```tsx
// app/dashboard/[guildId]/page.tsx (excerpt)
type Module = { key: string; name: string; description: string; icon: React.ReactNode; enabled: boolean; premium?: boolean };

export function ModuleGrid({ modules, onToggle }: { modules: Module[]; onToggle: (key: string, next: boolean) => void }) {
  return (
    <section aria-labelledby="modules-heading" className="space-y-3">
      <h2 id="modules-heading" className="text-sm font-semibold uppercase tracking-wider text-zinc-400">Modules</h2>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {modules.map((m) => (
          <article key={m.key} className="flex flex-col rounded-xl border border-white/5 bg-[#11161D] p-4">
            <div className="flex items-start gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-sky-400/10 text-sky-300">{m.icon}</div>
              <div className="min-w-0 flex-1">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                  {m.name}
                  {m.premium && <span className="rounded-full border border-amber-400/40 px-2 py-0.5 text-[10px] font-semibold text-amber-300">Premium</span>}
                </h3>
                <p className="mt-1 line-clamp-2 text-[13px] text-zinc-400">{m.description}</p>
              </div>
              <button
                role="switch"
                aria-checked={m.enabled}
                aria-label={`${m.enabled ? "Disable" : "Enable"} ${m.name}`}
                onClick={() => onToggle(m.key, !m.enabled)}
                className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${m.enabled ? "bg-sky-400" : "bg-zinc-700"}`}
              >
                <span className={`absolute top-0.5 size-5 rounded-full bg-white transition-transform ${m.enabled ? "translate-x-[18px]" : "translate-x-0.5"}`} />
              </button>
            </div>
            <a href={`./${m.key}`} className="mt-auto flex items-center justify-between border-t border-white/5 pt-3 text-[13px] text-zinc-300 hover:text-white">
              Configure <span aria-hidden>›</span>
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
```

Server side, every toggle must re-check that the logged-in user still has Manage Server in that guild before saving (never trust the client).

**2. Welcome message with Components V2 (discord.js v14.19+ builders; check your version). Not run — check before use.**

```js
const {
  ContainerBuilder, TextDisplayBuilder, SectionBuilder, ThumbnailBuilder,
  SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags,
} = require("discord.js");

async function sendWelcome(channel, member) {
  const container = new ContainerBuilder()
    .setAccentColor(0x38bdf8)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`## Welcome, ${member.displayName}!`),
          new TextDisplayBuilder().setContent(`You're member **#${member.guild.memberCount}** of ${member.guild.name}.`),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder()
            .setURL(member.displayAvatarURL({ size: 256 }))
            .setDescription(`${member.displayName}'s avatar`),
        ),
    )
    .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true))
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent("1. Read the rules\n2. Pick your roles\n3. Say hi in the lounge"),
      new TextDisplayBuilder().setContent("-# Buttons below only work for you."),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("welcome:roles").setLabel("Pick roles").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("welcome:rules").setLabel("Rules").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setLabel("Website").setStyle(ButtonStyle.Link).setURL("https://example.com"),
      ),
    );

  await channel.send({
    components: [container],
    flags: MessageFlags.IsComponentsV2, // no `content` or `embeds` allowed with this flag
    allowedMentions: { parse: [] },
  });
}
```

**Definition of done:** dashboard usable at 360px wide (sidebar becomes a drawer); every toggle has a visible label and `role="switch"`; preview shown before saving message templates; welcome message stays under 40 components and has alt text on images; buttons check `interaction.user.id` and respond ephemerally; no tokens in client code (`DISCORD_TOKEN` stays server-side).

## Pitfalls

| Pitfall | Fix |
|---|---|
| Copying MEE6/Dyno branding or Discord's own logos as your bot's identity | Use Discord's brand only per their brand guidelines (e.g. "Add to Discord" button); make your own mascot and colours |
| Dashboard trusts the client's guild list | Re-check permissions server-side on every write; Discord permissions change |
| Settings without preview | Render the real message JSON in a preview component |
| Embeds stuffed with 25 fields | Use Components V2 Sections/Containers or split into pages with buttons |
| Public replies for every command | Ephemeral by default for personal results; "Share" button to post |
| Danger button first or as the only coloured button | Primary action first; danger last and confirmed |
| Reaction roles in 2026 | Buttons or Role Selects: clearer state, no reaction limits, accessible |
| Asking for passwords, tokens or Roblox cookies in modals | Never; use OAuth (Discord, Roblox OAuth) for linking accounts |
| Hiding premium modules from free users | Show them with a badge and a one-line benefit; locked state explains what unlocks it |
| Prices without tax clarity | UK/EU: VAT-inclusive; US: state sales tax added at checkout; say which on the page |

## FAQ

**What stack do most bot dashboards use?** Commonly React/Next.js (or SvelteKit/Vue) with Tailwind, Discord OAuth2 login, and an API shared with the bot. See [[Discord Bot Architecture and Scaling]].

**Should my dashboard look like Discord?** Close enough to feel familiar (dark greys, blurple for Discord actions), but with your own accent and type. Circle and Wick use their own colours; BotGhost and Tickets lean closer to Discord's look.

**Components V2 or embeds?** Components V2 for new layouts (cards, galleries, sections, accent colours); embeds still work for simple logs. You can't mix `embeds` with the V2 flag in one message.

**How do I show a leaderboard inside Discord?** A Container with a Text Display list (`1. **Name** — Level 42`), a Section with the top user's avatar thumbnail, and Previous/Next buttons that edit the message. Link to the web leaderboard for the full list.

**How do I make the dashboard fast?** Cache guild lists for a short time, load module cards as a single request, and use skeleton cards. Never call Discord's API on every page view for public pages; cache and respect rate limits.

**Where should premium be sold?** Discord's own monetization (SKUs, app store) keeps purchase in Discord; web checkout (e.g. Stripe, Paddle) gives more control. Check current Discord monetization eligibility and fees for your country before choosing; see [[Monetisation and Payments]].

**Do I need a privacy policy and terms?** Yes for verified bots and any dashboard that stores user data; link them in the footer and the bot profile.

**How should a top.gg page look?** Banner (1200x630-ish), short tagline, 3–5 screenshots of real messages (Components V2 cards look great), command list, support server link, and honest vote rewards.

## Unverified / changes fast
- Dashboard layouts change often; images are from each bot's public site as of 2026-11-30 and may be replaced or removed (several are served from the bots' own servers and Next.js image paths).
- The image-free specs (server picker, leaderboard, premium page) describe common patterns, not a specific bot's current UI.
- Component type numbers in the Section spec (Section 9, Text Display 10, Thumbnail 11, Media Gallery 12) are from the Components reference as remembered; the limits table was confirmed on the reference page 2026-11-30. **Check before use.**
- Discord monetization availability, fees and supported countries change; not checked here.
- discord.js builder names (`ContainerBuilder`, `SectionBuilder`, `MessageFlags.IsComponentsV2`) need a discord.js version with Components V2 support (v14.19 or later per the discord.js guide and tutorials; check the release notes).
- "(est.)" hex values are eyeballed.

## Real-world references
- Discord Developer Docs: Components overview and reference, Message Components, Modals, Monetization, Linked Roles, Application Commands (now at docs.discord.com).
- Discord brand guidelines for using the Discord name/logo on bot sites.
- `@skyra/discord-components` (web components that render Discord-style messages) for website previews — check licence and maintenance status.
- [[Discord Bot Teardowns - What the Top Bots Do Right]] and [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] in this vault.

## Sources
- [Discord Developer Docs: Component Reference](https://docs.discord.com/developers/components/reference) — limits table, flag value, button styles, modal component limits, deprecations. Checked 2026-11-30.
- [Discord Developer Docs: Components overview](https://docs.discord.com/developers/components/overview) — V2 flag disables content and embeds. Checked 2026-11-30.
- [GitHub: discord/discord-api-docs](https://github.com/discord/discord-api-docs) — source of the official docs images (components, monetization, tutorials). Checked 2026-11-30.
- Bot websites, images taken from their public HTML: [Circle](https://circlebot.xyz/), [Wick](https://wickbot.com/), [Statbot](https://statbot.net/), [BotGhost](https://botghost.com/), [Tickets](https://tickets.bot/), [MEE6](https://mee6.xyz/), [top.gg](https://top.gg/), [Bloxlink](https://blox.link/), [YAGPDB](https://yagpdb.xyz/). Checked 2026-11-30.
- MEE6, Dyno, Carl-bot, Dank Memer and Ticket Tool sites were checked but expose few public UI images (dashboards are behind Discord login), so they appear only in the image-free specs.

## Related
- [[UI References MOC]]
- [[Discord Bots Build Guide]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Discord Bot Features That Make a Great Bot]]
- [[Discord Bot Teardowns - What the Top Bots Do Right]] · [[Discord Bot Architecture and Scaling]] · [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Template - Discord Bot]]
- [[Web and SaaS UI References]] · [[Dashboard and Settings Screen References]] · [[Tailwind CSS v4 and Component Libraries]]
- [[Sleek Mobile App UI References]] · [[Sleek Game and Roblox UI References]]
- [[Building a Roblox Community - Groups, Discord and Update Cadence]]
