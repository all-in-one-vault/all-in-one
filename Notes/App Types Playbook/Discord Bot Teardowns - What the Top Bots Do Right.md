---
created: 2026-11-30
updated: 2026-11-30
tags: [software, app-types, discord, bots, teardown, product, ui-reference]
source: claude-chat
cssclasses: [sec-apptypes]
type: teardown
summary: "Fifteen product teardowns of successful Discord bots (MEE6, Carl-bot, Dyno, YAGPDB, Wick, Arcane, Ticket Tool, Tickets, Apollo and Sesh, Statbot, Dank Memer, Pokétwo, Mudae and OwO, Jockie Music and Rythm, Midjourney): hook, onboarding, command design, dashboard, monetisation, retention and what to steal, with spec'd reference images of their embeds, dashboards and sites."
use-when: ["designing a Discord bot and wanting proven patterns to copy", "deciding how to onboard servers and design a bot dashboard", "planning premium tiers by looking at what top bots charge for", "needing reference screenshots of bot embeds, panels and dashboards", "studying why some bots keep servers for years and others get kicked"]
stack: [discord, discordjs, discord-py, web-dashboard]
level: intermediate
verified: 2026-11-30
---

# Discord Bot Teardowns - What the Top Bots Do Right

> [!summary] TL;DR
> - Every bot that lasted has **one hook you can explain in five words**: "levels and a leaderboard" (MEE6), "reaction roles that just work" (Carl-bot), "tickets in one click" (Ticket Tool), "catch Pokémon in chat" (Pokétwo), "events with sign-up slots" (Apollo).
> - **Onboarding wins installs**: sensible defaults, a setup wizard or dashboard with live previews, and the first useful output within a minute (Wick's wizard, Apollo's guided event creation, Ticket Tool's panel builder).
> - **Retention comes from shared, visible state**: leaderboards, collections, live event cards, stat channels. When the server can see the bot's value every day, admins don't remove it.
> - **Monetisation that survives** charges per server for scale, customisation and convenience (more panels, custom branding, multipliers, white-label), not for the core job. MEE6 shows both the revenue and the backlash of paywalling basics.
> - **Risk lessons:** Rythm and Groovy (music) were shut down by cease-and-desist letters in 2021; prefix-command bots face the Message Content review; global economies attract alts and macros (Dank Memer, OwO and Pokétwo all run anti-bot checks).
> - Images below are from each bot's own website or docs (checked 2026-11-30). They stay out of the public release; the written specs stand alone.

## Use this note when
- You are about to design a bot and want proven patterns for onboarding, commands, dashboards, premium and retention.
- You need visual references for bot messages, panels and web dashboards.
- Wrong note?
  - Full feature menu by category: [[Discord Bot Features That Make a Great Bot]].
  - How to build these layouts in code: [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].
  - Premium Apps, verification and listing rules: [[Discord Bot Monetisation and Growth]].
  - Hosting, intents, the build itself: [[Discord Bots Build Guide]] and [[Template - Discord Bot]].

Part of [[App Types Playbook MOC]]. Same teardown style as [[Productivity and Launcher Teardowns]].

---

## At a glance

| Bot | Lane | Hook | Onboarding | Money | Retention engine | Steal this |
|---|---|---|---|---|---|---|
| MEE6 | Generalist, levels | Levels + public leaderboard | Web dashboard, plugin toggles | Per-server premium, lifetime deal, now monetised extras | Leaderboards, level roles | Public leaderboard page as a growth loop |
| Carl-bot | Generalist, roles/logs | Reaction roles with modes | Dashboard + docs | Cheap premium (limits, speed) | Logs and roles are "infrastructure" | Role modes (unique, verify, limit) |
| Dyno | Generalist, moderation | Free moderation + custom commands | Dashboard with module toggles | Premium tiers + bot games/battle pass | Module breadth | Module on/off model |
| YAGPDB | Power-user generalist | Template scripting | Dashboard, docs | Low-cost premium; open source | Custom commands lock-in | Open-source trust + scripting |
| Wick | Security | Anti-nuke, anti-raid | Setup wizard, health score | Premium security tiers | Fear of being nuked | "Security score" overview |
| Arcane | Levels + welcomer | XP import from rivals | Dashboard with previews | Premium customisation | Levels, stat channels | Import tool to steal users |
| Ticket Tool | Tickets | Ticket panels | Dashboard panel builder | Premium customisation | Staff workflow | Error codes with docs pages |
| Tickets | Tickets | Forms + select panels | Dashboard, white-label | Premium + white-label | Staff workflow | Support hours UI |
| Apollo / Sesh | Events | RSVP and role slots | Guided create, web calendar | Premium per server | Recurring events, reminders | Live event card with slots |
| Statbot | Analytics | Server stats charts | Dashboard | Premium history/exports | Daily dashboard checks | Stat roles rule builder |
| Dank Memer | Economy game | Meme-flavoured economy | Instant (`/` commands) | Premium + items (via Discord where required) | Daily streaks, seasonal events | Personality and lore |
| Pokétwo | Collectible game | Catch Pokémon in chat | Instant spawns | Premium shards/currency | Collections, market, shinies | Spawn → race → reward loop |
| Mudae / OwO | Gacha / pets | Roll and claim characters / hunt pets | Instant | Premium perks | Collections, trades, social | Claim windows and cooldowns |
| Jockie Music / Rythm | Music | Play music in voice | Instant | Premium (more instances) | Habit | Multi-instance product; licensing lesson |
| Midjourney | AI images | Generate art in Discord | Join server, `/imagine` | Paid subscription | Community gallery, remix | Buttons as next steps on results |

---

## 1. MEE6 — levels, leaderboards and the cost of paywalls

**Hook:** "Give your server levels and a leaderboard." The public web leaderboard turned server activity into a page people share.

**Onboarding:** add the bot, land on a web dashboard with plugin cards (Welcome, Levels, Moderator, Custom Commands, Social Alerts). Each plugin toggles on with defaults.

**Command design:** started as prefix commands (`!rank`, `!levels`), now slash commands. Plugin-first, command-second: most configuration lives on the web.

**Dashboard:** the reference design for bot dashboards: server switcher, plugin grid, per-plugin pages with previews.

**Monetisation:** per-server premium (one competitor's 2026 comparison quotes about $11.95/server/month, $89.90/year, lifetime "all servers" about $499.95, **unverified**). MEE6 has repeatedly moved popular features (custom rank cards, some limits) behind premium, which drives "MEE6 alternative" marketing by competitors such as Arcane.

**Retention:** XP and level roles become part of the server's culture; switching bots means losing levels, which is why rivals build **XP import** tools.

**What to steal:** public leaderboard pages (free SEO and invites); plugin cards with one-click enable; level-role rewards.
**What to avoid:** paywalling features that used to be free; it creates a whole category of "free alternative" competitors.

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-01-mee6-social-preview-banner.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn-longterm.mee6.xyz/assets/og_image.png -->

> [!example]- Spec: MEE6 website social preview (og:image)
> **What:** The link-preview image for mee6.xyz: brand headline plus mascots.
> **Layout:** 1200×630. Left 50%: two-line headline "Build the best Discord Server!" in heavy white sans, top-left with ~70 px margin; "MEE6" wordmark bottom-left. Right half: four round blue mascot characters (viking, explorer, toga, king) standing on a dark cliff silhouette under a full moon.
> **Palette:** `#1E2030` night background (est.), `#FFFFFF` headline, `#5BC0EB`-ish mascot blue (est.), `#F5D76E` crown/moon highlights (est.).
> **Type:** Very heavy rounded geometric sans for the headline (Gilroy/Poppins Black feel).
> **Components:** Headline, wordmark, mascot group, landscape silhouette.
> **Why it works:** The mascots make a utility bot feel like a friendly character; the promise is about the server, not the bot.
> **Rebuild:** Tailwind: `bg-[#1E2030] text-white font-black text-6xl leading-tight`, mascots as one PNG `absolute right-0 bottom-0 h-full`. Keep text in the left 55% so platform crops don't cut it.

Source: [MEE6: home page meta image](https://mee6.xyz/en)

---

## 2. Carl-bot — reaction roles and logs as infrastructure

**Hook:** reaction roles that "just work", with modes other bots lacked (unique: only one role from a group; verify: role can be added but not removed; limit: max N roles; reversed; temporary).

**Onboarding:** dashboard at carl.gg plus thorough docs. The reaction-role builder lets admins create the message, emojis and roles in one form.

**Command design:** short, memorable commands (`!rr`, `tag`) and a powerful **tag** system with scripting (variables, arguments, embeds). Moved to slash commands as Discord required.

**Dashboard:** dense but complete: logging per event type to chosen channels, automod, autoroles, reaction roles, tags, starboard, suggestions.

**Monetisation:** low-priced premium (a competitor quotes about $7.99/month, **unverified**) for higher limits and faster/priority features, not for the basic job.

**Retention:** once logs, reaction roles and tags are configured, Carl-bot is part of the server's plumbing. Nobody wants to redo 40 role panels.

**What to steal:** role panel **modes**; per-event log routing; tags with arguments as a lightweight custom command system; generous free tier.

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-02-carl-bot-turtle-mascot-icon.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://carl.gg/img/96turtle.png -->

> [!example]- Spec: Carl-bot site icon (turtle mascot)
> **What:** The 96×96 favicon/brand mark used on carl.gg.
> **Layout:** Square icon, turtle head and shell centred, transparent background.
> **Palette:** Greens for shell and skin (est. `#4CAF50`, `#2E7D32`), dark outline.
> **Type:** None.
> **Components:** Mascot icon.
> **Why it works:** A tiny, recognisable mascot that reads at 16 px in a server's member list.
> **Rebuild:** Export the bot avatar at 512×512 for Discord, test it at 32 px and 16 px; keep a strong outline and one dominant colour.

Source: [Carl-bot: carl.gg](https://carl.gg/)

---

## 3. Dyno — free moderation plus a module model

**Hook:** "Moderation, automod, custom commands, all free." Dyno became the default moderation bot for many large servers.

**Onboarding:** dashboard with **modules** (Moderation, Automod, Action Log, Autoroles, Custom Commands, Reminders, Starboard). Each module is a card with an on/off toggle and a settings page.

**Command design:** commands grouped by module; disabled modules hide their commands. Docs have a page per command (`docs.dyno.gg/commands/ban`).

**Monetisation:** premium tiers per server (from about $4.99/month per a competitor's comparison, **unverified**), plus newer engagement products: Dyno **Battles** (a collectible/battle mini-game with "archons" and arenas) and a **Battle Pass** with account membership tiers, managed on a web account page.

**Retention:** breadth (once moderation, logs and autoroles are set up, switching is costly) plus the newer game loop.

**What to steal:** module toggles (simple mental model, smaller command list); per-command docs pages; an account page that makes subscription status obvious.

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-03-dyno-membership-management-panel.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.dyno.gg/_files/membership-sub-preview.png -->

> [!example]- Spec: Dyno account membership management
> **What:** The account page section that shows the user's Dyno membership.
> **Layout:** Dark card, left-aligned. H2 "Membership Management", then four label/value rows (Current Tier: Diamond (Monthly), Status: Active, Renewal Date, Amount: $7.99 / month), then a row of three buttons.
> **Palette:** `#1E1F22` card (est.), `#FFFFFF` text, `#D0314F` primary button "Manage Membership" (est.), `#FFFFFF` secondary buttons with dark text.
> **Type:** System sans; bold labels, regular values; H2 ~28 px.
> **Components:** Key-value list, primary button, two secondary buttons (Change Payment Method, View Invoices).
> **Why it works:** Every question a subscriber has (what tier, is it active, when do I pay, how much, how do I change it) is answered without a click.
> **Rebuild:** Tailwind: `rounded-lg bg-zinc-900 p-6 space-y-2`; `dl` with `dt font-semibold`; buttons `bg-rose-600 text-white` and `bg-white text-zinc-900`.

Source: [Dyno docs: Battle Pass](https://docs.dyno.gg/battle-pass)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-04-dyno-account-navigation-tabs.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.dyno.gg/_files/account-membership-manage.png -->

> [!example]- Spec: Dyno account page tab bar
> **What:** Tab navigation on Dyno's account page highlighting "Membership".
> **Layout:** Two rows of full-width tabs: row 1 Servers / Membership / Settings; row 2 Profile Card Background / Manage. Equal widths, thin dividers.
> **Palette:** `#1B1C1F` background (est.), `#3B82F6` blue for Servers (est.), `#F59E0B` orange for active Membership (est.), `#22C55E` green Settings (est.).
> **Type:** Small (12–13 px) labels with leading icons.
> **Components:** Icon tabs, active state by colour.
> **Why it works:** Colour-coded tabs make the account area scannable; cosmetics (profile card background) sit next to billing as a soft upsell.
> **Rebuild:** `grid grid-cols-3 text-xs` with `border border-zinc-700`; active tab `text-amber-500`.

Source: [Dyno docs: Battle Pass](https://docs.dyno.gg/battle-pass)

---

## 4. YAGPDB — the power user's bot, open source

**Hook:** "Yet Another General Purpose Discord Bot" with a **template scripting language** for custom commands (Go templates), plus automod, role menus, feeds and moderation. Open source on GitHub.

**Onboarding:** dashboard first; the docs and community teach scripting. Steeper than MEE6, but power users love it.

**Command design:** custom commands with triggers (command, regex, reaction, interval), so admins build their own features.

**Monetisation:** low-cost premium for higher limits (from memory, **unverified** current price). Open-source code builds trust that the bot isn't harvesting data.

**Retention:** custom-command lock-in: servers that wrote 50 scripts don't leave.

**What to steal:** extensibility as retention; open-sourcing the bot as a trust signal; marketing screenshots that show the bot in a faithful mock Discord UI.

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-05-yagpdb-automoderator-mute-log-in-a-discord-mock-up.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://yagpdb.xyz/static/img/automod1.png -->

> [!example]- Spec: YAGPDB automod feature illustration
> **What:** Marketing mock-up of Discord showing YAGPDB muting a user for posting an invite.
> **Layout:** Simplified Discord window: grey placeholder server list left, channel list (grey bars), chat centre, member list right (coloured avatar dots + bars). One bot message with a left-border embed: user name/ID, "Muted", "Reason: Automoderator: Sending server invites to another server (Logs)", "Expires after: 5 minutes", user avatar thumbnail right.
> **Palette:** `#36393F` chat (classic Discord dark), `#2F3136` sidebars, `#202225` server rail, embed border red (est. `#E74C3C`), decorative orange 3D cube bottom-right.
> **Type:** Discord's UI sans at small size; embed fields bold labels.
> **Components:** Fake Discord chrome built from grey bars (no real text), one real embed.
> **Why it works:** Abstracting everything except the bot output focuses attention on the feature.
> **Rebuild:** Build mock chrome with `div`s (`h-2 rounded bg-zinc-600 w-24`), render the embed with real text. Reuse the same frame for every feature card.

Source: [YAGPDB: home page](https://yagpdb.xyz/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-06-yagpdb-custom-command-answering-an-invite-question.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://yagpdb.xyz/static/img/custom%20commands1.png -->

> [!example]- Spec: YAGPDB custom commands illustration
> **What:** A user asks "What is the invite link?" and a custom command replies with the invite and Discord's invite card.
> **Layout:** Same mock Discord frame. User message, then bot reply line "Our invite link is https://discord.gg/…", then Discord's native invite embed (server icon, name, online/member counts, "Joined ✓" button).
> **Palette:** Classic Discord greys; link `#00AFF4` (est.); invite card `#2F3136`.
> **Type:** Discord UI sans.
> **Components:** Message, auto-reply, invite card.
> **Why it works:** Shows a real use (FAQ auto-reply) instead of describing the scripting language.
> **Rebuild:** For your marketing site, show the problem (a question) and the bot's answer in two lines; keep everything else as grey bars.

Source: [YAGPDB: home page](https://yagpdb.xyz/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-07-yagpdb-warn-command-result.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://yagpdb.xyz/static/img/moderation1.png -->

> [!example]- Spec: YAGPDB moderation warn illustration
> **What:** Moderator runs `-warn @user This is a test warn`; bot logs a "Warned" embed and reacts 👌.
> **Layout:** Mock Discord frame; user command line; bot embed with avatar, "Warned user#94", "Reason: This is a test warn (Logs)", green avatar square right; 👌 reaction under it.
> **Palette:** Discord greys, embed border yellow (est. `#F1C40F`), reaction yellow.
> **Type:** Discord UI sans.
> **Components:** Command message, log embed, confirmation reaction.
> **Why it works:** Confirms the action in-channel (reaction) and logs it with a link, two kinds of feedback at once.
> **Rebuild:** After a mod action, reply ephemerally "Warned X (case 42)" and post the log embed in the log channel; avoid public reactions in modern slash-command bots.

Source: [YAGPDB: home page](https://yagpdb.xyz/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-08-yagpdb-reddit-feed-post.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://yagpdb.xyz/static/img/reddit%20feed1.png -->

> [!example]- Spec: YAGPDB Reddit feed post
> **What:** A feed message reposting a subreddit post into a channel.
> **Layout:** Bot name + BOT tag; embed with Reddit icon, author "poisonedrainbows", link "New self post in /r/discordapp", bold title "Suggestion: UPlay connection", body preview.
> **Palette:** Embed border lime green (est. `#B5E61D`), link blue, Discord dark.
> **Type:** Discord UI sans; bold title.
> **Components:** Feed embed with source icon, link, title, excerpt.
> **Why it works:** Source icon + subreddit link make it obvious where the content came from.
> **Rebuild:** Feed posts: source icon in author line, linked title, 200-character excerpt, image if present; dedupe by post ID.

Source: [YAGPDB: home page](https://yagpdb.xyz/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-09-yagpdb-role-menu-with-reaction-counts.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://yagpdb.xyz/static/img/rolemenu1.png -->

> [!example]- Spec: YAGPDB role menu
> **What:** Classic reaction role menu "react to give yourself a role" with two options.
> **Layout:** Bot message: bold "Role Menu:" + instruction; two lines each with an emoji and a role name in code style; reactions underneath with counts.
> **Palette:** Discord dark greys; emoji yellow.
> **Type:** Monospace for role names.
> **Components:** Text list, reactions.
> **Why it works:** Simple and fast to set up; the pattern every role bot started from.
> **Rebuild:** Today use buttons or a select menu instead of reactions (clear labels, ephemeral confirmation, no reaction intent). See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

Source: [YAGPDB: home page](https://yagpdb.xyz/)

---

## 5. Wick — security as a product

**Hook:** "The best Discord security bot": anti-nuke (stops rogue admins/bots mass-deleting), anti-raid, join gate, verification, panic mode.

**Onboarding:** a **setup wizard** on the dashboard and an **overview page with a security percentage ring**, so the admin knows how protected the server is and what to turn on next.

**Command design:** whitelists and permits (who may do dangerous actions), panic mode toggles, per-module settings. Most config on the web.

**Monetisation:** premium tiers with stronger protections and limits (**unverified** current pricing).

**Retention:** fear of loss. Once a server has been raided or nuked, a security bot is never removed.

**What to steal:** the **score ring** (progress toward a safe setup), wizard-first onboarding, quick-system cards each with a toggle and a settings link.

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-10-wick-dashboard-overview-with-security-score-ring.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://wickbot.com/hero_placeholder.webp -->

> [!example]- Spec: Wick dashboard overview
> **What:** Server overview page in Wick's dashboard.
> **Layout:** Left sidebar (~16%) with server name/icon, sections (Wizard, Overview, Miscellaneous, Permits, Appeals, Auto Mod > General/Filters/Whitelist/Panic Mode, Anti Nuke, Server Joins > Join Gate/Join Raid/Verification). Main area on a purple-to-magenta gradient: centred title "World Of Walker", a "Details | Security" card (server ID, shard ID, type badge, members) with an orange donut "67%", then "Quick systems overview": a grid of cards (Auto Mod, Anti Nuke, Join Gate, Join Raid, Verification), each with a pink icon strip on the left, two-line description, "Settings" link and a green toggle.
> **Palette:** `#121212` sidebar (est.), gradient `#3A1B5C` → `#A0306E` (est.), `#E5337A` active nav and icon strips (est.), `#F97316` score ring (est.), `#22C55E` toggles.
> **Type:** Geometric sans (Poppins feel); small caps section labels.
> **Components:** Sidebar nav with collapsible groups, stat card, donut progress, feature cards with toggles.
> **Why it works:** The score ring turns configuration into a goal; every card has an immediate on/off so admins can act without opening a page.
> **Rebuild:** Tailwind: `grid grid-cols-[240px_1fr]`; cards `rounded-xl bg-black/60 backdrop-blur flex` with `w-1.5 bg-pink-600` strip; ring with SVG `stroke-dasharray`.

Source: [Wick: home page](https://wickbot.com/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-11-wick-docs-hero-with-title-and-outline-mascot.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.wickbot.com/static/homehero.png -->

> [!example]- Spec: Wick docs hero
> **What:** Hero banner on Wick's documentation site.
> **Layout:** Full-width dark banner; left-centre title "Wick Bot" in large pixel/monospace letters, subtitle "The best Discord security bot." below; right: thin white line-art outline of the mascot.
> **Palette:** Deep navy-to-violet gradient (est. `#0B0B2B` → `#5B21B6`), `#FFFFFF` text and outline.
> **Type:** Monospace/pixel display font for the title; small monospace subtitle.
> **Components:** Title, tagline, line-art mascot.
> **Why it works:** The "terminal" type style signals security/tech; one sentence positioning.
> **Rebuild:** `bg-gradient-to-r from-[#0B0B2B] to-violet-800 font-mono text-6xl tracking-widest`; SVG mascot with `stroke-white fill-none`.

Source: [Wick docs](https://docs.wickbot.com/)

---

## 6. Arcane — winning users from incumbents

**Hook:** levelling, welcomer and stat channels positioned as the free/better alternative to MEE6, with **XP import** from other bots.

**Onboarding:** web dashboard with live previews (welcome card preview, background upload with opacity slider). `/help` shows a select menu to explore features plus link buttons (Setup Guide, Support, Premium, Dashboard).

**Command design:** slash-first; the 2026 changelog shows a full move off message (prefix) commands.

**Monetisation:** premium for customisation (backgrounds, multipliers, more channels); **unverified** prices.

**Retention:** levels and stat channels ("Members in Voice: 12"), detailed audit logs (permission override diffs).

**What to steal:** XP import; preview-while-editing; permission diffs in logs; a `/help` that is a menu, not a wall of text.

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-12-arcane-help-message-with-select-menu-and-link-butt.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.arcane.bot/assets/warning.B9oth15i.png -->

> [!example]- Spec: Arcane `/help` reply and deprecation notice
> **What:** Arcane's help response (user typed `!help`), with a feature explorer and a notice about message commands.
> **Layout:** Bot message with APP tag. Container 1: code-styled line "Use the select menu to explore Arcane"; bold "Links" with five labelled links (Documentation & Setup Guide, Website, Support Server, Bot Invite, Premium); a select "Select a category". Row of four grey link buttons with external-link icons (Setup Guide, Support, Premium, Dashboard). Container 2 with left accent bar: bold "Message commands deprecation", two short paragraphs, inline code `/help`.
> **Palette:** `#1A1A1E` background (est.), `#2B2D31` container, `#00A8FC` links, `#4E5058` grey buttons, `#FFFFFF` text.
> **Type:** gg sans (Discord UI), monospace for the code line.
> **Components:** Components V2 containers, text displays, string select, link buttons.
> **Why it works:** Help becomes navigation; the four buttons are the four things new admins need; a deprecation notice is placed where users will see it.
> **Rebuild:** CV2: `Container[TextDisplay, TextDisplay(links), ActionRow[StringSelect]]`, `ActionRow[4 × Link Button]`, second `Container` with notice text.

Source: [Arcane docs: changelog 2026-11-03](https://docs.arcane.bot/changelogs/11-3-2026/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-13-arcane-permission-override-log-with-diffs.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.arcane.bot/assets/overrides.e4htV8Ya.png -->

> [!example]- Spec: Arcane channel permission override logs
> **What:** Three log entries showing permission override changes on a channel.
> **Layout:** Stacked cards each with a pink left accent bar: bold H3 'Channel "override-test" updated'; bold subtitle (Permission Override Updated/Created); role mention + name; a code block listing changes as `+ Manage Messages` / `- Embed Links`; footer "Channel ID: … • date".
> **Palette:** `#2B2D31` card (est.), `#E91E63`-ish accent bar (est.), green `+` and red `-` diff colours from Discord's `diff` code highlighting, `#949BA4` footer.
> **Type:** Bold headings, monospace diff block, small footer.
> **Components:** Log card, mention, diff code block, footer metadata.
> **Why it works:** Admins see exactly what changed, in the familiar `+/-` diff format, with IDs to search later.
> **Rebuild:** Send ```` ```diff ```` code blocks: lines starting `+` render green and `-` red. Put IDs and timestamps in a muted footer line.

Source: [Arcane docs: changelog 2026-10-09](https://docs.arcane.bot/changelogs/10-9-2026/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-14-arcane-welcomer-background-upload-with-live-previe.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.arcane.bot/assets/welcomer-upload.DPpM62_y.png -->

> [!example]- Spec: Arcane welcome card editor
> **What:** Dashboard section to upload a welcome-card background with a live preview.
> **Layout:** Preview card on top (rounded, sky background, translucent panel with circular avatar, "Welcome {user.name}", "Member #{guild.members}"); caption "Preview updated after saving"; below, two columns: left "Background image" + hint "Images must be family friendly" + Upload (teal) / Remove (red) buttons; right "Opacity (50)" slider.
> **Palette:** `#2B2D31` panel (est.), `#4FB3A9` upload button (est.), `#E05667` remove button (est.), white text.
> **Type:** Sans; template variables shown in braces.
> **Components:** Live preview, file upload, slider, destructive button.
> **Why it works:** Admins see the result before members do; placeholder variables teach the template syntax in context.
> **Rebuild:** Render preview client-side with the same layout as the server renderer; `input type=range` bound to overlay opacity; validate image size/type server-side.

Source: [Arcane docs: changelog 2026-10-09](https://docs.arcane.bot/changelogs/10-9-2026/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-15-arcane-stat-channel-showing-members-in-voice.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.arcane.bot/assets/membersinvoice.BU8yAugw.png -->

> [!example]- Spec: Arcane "Members in Voice" stat channel
> **What:** A voice channel whose name is a live counter.
> **Layout:** Channel list row: speaker icon + "Members in Voice: 12".
> **Palette:** `#1E1F22` sidebar (est.), `#949BA4` channel text.
> **Type:** Discord channel-list font, large here (zoomed).
> **Components:** Voice channel used as a label.
> **Why it works:** Always-visible proof the bot is doing something, without posting messages.
> **Rebuild:** `job` renames a locked voice channel every ≥10 minutes; deny Connect for @everyone.

Source: [Arcane docs: changelog 2026-10-09](https://docs.arcane.bot/changelogs/10-9-2026/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-16-arcane-docs-banner.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.arcane.bot/images/banner.webp -->

> [!example]- Spec: Arcane docs banner
> **What:** Illustrated banner at the top of Arcane's docs.
> **Layout:** 1920×1080 illustration: a paint bucket with a hex-code label (`#426b61` style text) dripping teal paint over grey diagonal shapes.
> **Palette:** `#4FA8A0` teal (est.), `#2E5E5A` dark teal (est.), greys.
> **Type:** Handwritten hex code on the label.
> **Components:** Illustration only.
> **Why it works:** Communicates "customise everything" (colours, embeds) in one image.
> **Rebuild:** Use one illustration that represents your bot's key verb; keep docs headers lightweight (webp, < 150 KB).

Source: [Arcane docs](https://docs.arcane.bot/)

---

## 7. Ticket Tool — the ticket panel standard

**Hook:** "Ticketing without clutter": a panel message with a button; each click opens a private ticket channel.

**Onboarding:** invite → dashboard → create a **panel** (name, category, support roles) → **Send** it to `#make-a-ticket`. The send step is a highlighted button in the panel editor.

**Command design:** `$new`, `$close` historically; now slash and buttons. Error messages include **error codes** that map to pages in the docs (`docs.tickettool.xyz/debugging/errors/<id>`), which cuts support load.

**Dashboard:** left sidebar (Server Info, Command Configs, Server Configs, Panel Configs, Custom Commands, Dashboard History, Statistics) with a bright Premium pill on top.

**Monetisation:** premium per server (custom branding, more panels, transcripts features; **unverified** price).

**Retention:** staff workflow. Support teams build habits and transcript archives around it.

**What to steal:** error codes linked to docs; panel → send flow; dashboard history (who changed what).

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-17-ticket-tool-marketing-site-and-dashboard-previews.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.tickettool.xyz/~gitbook/image?url=https%3A%2F%2Fi.imgur.com%2FZ9z5tOo.gif&width=768&dpr=2&quality=100&sign=8392dfd95afa6670a6b0c6e56e0d5b44&sv=3 -->

> [!example]- Spec: Ticket Tool website (animated)
> **What:** Animated capture of tickettool.xyz: hero and features.
> **Layout:** Top nav (logo left; Premium, Bot Invite, Support Server, Docs; blue "Dashboard" button right). Hero: centred title "Ticket Tool", subtitle "Ticketing without clutter", two outline buttons (Invite Ticket Tool, Dashboard), flanked by two laptop mock-ups of the dashboard. "Features" section: 3×2 grid of icon + uppercase title + two-line text (Full customization, Support, 24/7 uptime, Easy to customize, Transcripts, Custom tags).
> **Palette:** `#1E2532` page (est.), `#2A3446` section (est.), `#3BA4F6` accent (est.), white text.
> **Type:** Montserrat-like bold headings; small body.
> **Components:** Nav, hero, device mock-ups, feature grid.
> **Why it works:** Two CTAs (invite, dashboard) above the fold; features stated in three words each.
> **Rebuild:** Tailwind `grid md:grid-cols-3 gap-6` features; hero `text-center` with two `border` buttons. See [[Landing Pages That Sell an App]].

Source: [Ticket Tool docs: Setup](https://docs.tickettool.xyz/general/setup)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-18-ticket-tool-add-to-server-oauth-screen.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.tickettool.xyz/~gitbook/image?url=https%3A%2F%2Fi.imgur.com%2Fm2hl5KU.png&width=768&dpr=2&quality=100&sign=db51ef004565e6d6c9740a5a0c1e46fc&sv=3 -->

> [!example]- Spec: Discord OAuth add-bot screen (Ticket Tool docs illustration)
> **What:** Illustration of Discord's authorise screen when adding Ticket Tool.
> **Layout:** Centred modal: bot avatar and Discord logo joined by dots; "Ticket Tool ✓BOT"; placeholder bars; permission rows with green tick "Create commands in a server" and grey cross "Read you a bedtime story" (humour); "ADD TO SERVER" select "My Discord Server"; Cancel / Continue.
> **Palette:** `#2B2D31` modal (est.), `#5865F2` blurple Continue, `#23A55A` tick.
> **Type:** Discord UI sans.
> **Components:** OAuth consent, server picker.
> **Why it works:** Docs show the exact screen users will see, with a joke that makes the flow memorable.
> **Rebuild:** In your docs, screenshot each step of install; ask only for permissions you need so this screen stays short.

Source: [Ticket Tool docs: Setup](https://docs.tickettool.xyz/general/setup)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-19-ticket-tool-dashboard-empty-state.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.tickettool.xyz/~gitbook/image?url=https%3A%2F%2Fi.imgur.com%2F43EtXdy.png&width=768&dpr=2&quality=100&sign=0837d370026dbee4d9f74f07df10a8f4&sv=3 -->

> [!example]- Spec: Ticket Tool dashboard, panel configs empty state
> **What:** Panel Configs page with no panel selected.
> **Layout:** Top bar like the website. Left sidebar (~15%): server icon, "Ticket tool Dashboard", member count, orange "Premium | Active" pill, nav list (Server Info, Command Configs, Server Configs, Panel Configs (active), Custom Commands, Dashboard History, Statistics). Main: a select "Select a panel…" with a green "+" button; text "No panel selected, Select or Create one".
> **Palette:** `#1B2130` main (est.), `#232A3B` sidebar (est.), `#F5A524` premium pill (est.), `#22C55E` add button.
> **Type:** Small sans throughout.
> **Components:** Sidebar nav, select + add button, empty state text.
> **Why it works:** The add button sits next to the selector, so "create your first panel" is one click.
> **Rebuild:** Empty states should contain the primary action: `flex gap-2` select + `bg-green-500` square button.

Source: [Ticket Tool docs: Within the dashboard](https://docs.tickettool.xyz/dashboard/within-the-dashboard)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-20-ticket-tool-dashboard-sidebar-with-premium-pill.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.tickettool.xyz/~gitbook/image?url=https%3A%2F%2Fi.imgur.com%2FOPU9YLY.png&width=768&dpr=2&quality=100&sign=c01268b823a425cb707ebaac8b692e27&sv=3 -->

> [!example]- Spec: Ticket Tool dashboard sidebar
> **What:** Close-up of the dashboard sidebar.
> **Layout:** Ticket icon in a black circle; "Ticket tool Dashboard"; "2 members"; orange "Premium | Free" pill; divider; nav items as full-width rounded buttons with icons; "Server Info" highlighted (blue text, lighter fill); a second group (Dashboard History, Statistics) after a divider; refresh icon top-right.
> **Palette:** `#1E2433` (est.), `#F5A524` premium, `#5C9DFF` active text (est.), `#2A3142` buttons.
> **Type:** 14–15 px sans.
> **Components:** Profile header, plan pill, nav buttons, group divider.
> **Why it works:** Plan status is always visible; nav labels say exactly what is inside.
> **Rebuild:** `nav > a.flex.items-center.gap-3.rounded-md.px-3.py-2` with `aria-current="page"` styling.

Source: [Ticket Tool docs: Within the dashboard](https://docs.tickettool.xyz/dashboard/within-the-dashboard)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-21-ticket-tool-panel-editor-send-step.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.tickettool.xyz/~gitbook/image?url=https%3A%2F%2Fi.imgur.com%2F0aTOFi6.png&width=768&dpr=2&quality=100&sign=812ce1fe4566aeacfc873c414b1a652d&sv=3 -->

> [!example]- Spec: Ticket Tool "Send Panel" step
> **What:** Panel editor with the Send action highlighted and a send dialog.
> **Layout:** Card "Your Panel" with a cyan top bar and a green "+" button; row of action pills (Clone, Rename, Send (highlighted with a red outline), Set Count, Update, Delete); below, a "Send Panel" dialog: channel field "#make-a-ticket" and a green "Send" button.
> **Palette:** `#2A3142` (est.), `#38BDF8` cyan (est.), `#22C55E` send, `#EF4444` delete pill.
> **Type:** Bold small labels.
> **Components:** Action pill row, inline dialog, channel picker.
> **Why it works:** Separates "configure" from "publish"; admins can edit and update a live panel later.
> **Rebuild:** Keep a `panels` table with `message_id`; "Update" edits the posted message instead of sending a new one.

Source: [Ticket Tool docs: Setup](https://docs.tickettool.xyz/general/setup)

---

## 8. Tickets (tickets.bot) — forms, selects and white-label

**Hook:** modern ticketing with **forms** (modal questions before a ticket opens), **select-menu panels**, **support hours** and **white-label** (your own bot name and avatar).

**Onboarding:** dashboard with panel builder; marketing site shows each feature as a real Discord UI screenshot.

**Monetisation:** premium tiers and white-label as the top tier (**unverified** prices).

**What to steal:** pre-ticket forms; support-hours grid; white-label as the high-value tier for businesses.

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-22-tickets-form-modal-example.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://tickets.bot/assets/img/forms.webp -->

> [!example]- Spec: Tickets "Forms" feature card
> **What:** A Discord modal titled "Reporting Example" used before a ticket opens.
> **Layout:** Big heading "Forms" top-left of the card; modal below: title with app icon, close ×; field "Who are you reporting?*" (user select showing "John" with avatar and clear ×); "What channel was this in?*" (channel select "#general"); "What happened?" paragraph input with text and counter "969"; Cancel (grey) and Submit (blurple) buttons full width.
> **Palette:** `#36373D` card (est.), `#2B2D31` modal (est.), `#5865F2` submit, `#1E1F22` inputs.
> **Type:** Heavy display heading; Discord UI sans in modal.
> **Components:** Modal with user select, channel select, paragraph text input.
> **Why it works:** Structured intake means staff get who/where/what before replying; selects prevent typos in names.
> **Rebuild:** Modal: `Label(UserSelect)`, `Label(ChannelSelect)`, `Label(TextInput paragraph, max 1000)`. See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

Source: [Tickets: home page](https://tickets.bot/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-23-tickets-select-menu-panel.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://tickets.bot/assets/img/select.webp -->

> [!example]- Spec: Tickets "Select Menus" panel
> **What:** Ticket panel embed with a category select open.
> **Layout:** Heading "Select Menus"; embed with blurple left border: bold "Support Tickets", text "Select the option that best fits your problem. A support ticket will be created for you automatically."; select open showing "Billing Support" (selected, blue check), "Account Issues", "General Support", each with an emoji.
> **Palette:** `#36373D` (est.), `#5865F2` border and check, `#2B2D31` dropdown.
> **Type:** Discord UI sans.
> **Components:** Embed, string select with emoji options.
> **Why it works:** One panel routes to many queues; emoji make options scannable.
> **Rebuild:** `StringSelect` with up to 25 options, `customId: "ticket:open"`, value = category ID; create a private thread in the matching category.

Source: [Tickets: home page](https://tickets.bot/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-24-tickets-support-hours-editor.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://tickets.bot/assets/img/support_hours.webp -->

> [!example]- Spec: Tickets "Support Hours" editor
> **What:** Dashboard grid for opening hours per weekday.
> **Layout:** Heading "Support Hours"; two info pills ("All times are in UTC", "Panel availability is restricted to configured hours"); table of 7 rows (Sunday–Saturday) with checkbox, day label, and either time inputs "09:00 to 17:00" or a red "CLOSED" tag; footer buttons "Copy to weekdays", "Business hours", red "Set 24/7".
> **Palette:** `#2B2E4A` rows (est.), `#3B3F63` header (est.), `#22C55E` checkboxes, `#B91C1C` closed tags (est.).
> **Type:** Small caps day names; monospace times.
> **Components:** Toggle rows, time inputs, preset buttons.
> **Why it works:** Presets cover 90% of setups in one click; "closed" is explicit, not empty.
> **Rebuild:** Store `[{day, open, close}]` in UTC; show local-time preview; presets as functions that fill the array.

Source: [Tickets: home page](https://tickets.bot/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-25-tickets-white-label-custom-bot-profile.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://tickets.bot/assets/img/whitelabel.webp -->

> [!example]- Spec: Tickets white-label settings
> **What:** Form to set the bot's own name, icon and description.
> **Layout:** Left: "APP ICON" square with waving-hand emoji image, edit badge, "Remove" link. Right: "NAME" input "My Custom Bot" and "DESCRIPTION (MAXIMUM 400 CHARACTERS)" textarea "Head over to #support to open a ticket!".
> **Palette:** `#2B2D31` (est.), `#1E1F22` inputs, `#00A8FC` remove link.
> **Type:** Small caps labels.
> **Components:** Image upload, text inputs.
> **Why it works:** Businesses want the support bot to look like their brand; this is the highest-value premium.
> **Rebuild:** Either run a per-customer bot with the customer's token (security and hosting per customer) or use Discord's per-guild app profile if available (**unverified**).

Source: [Tickets: home page](https://tickets.bot/)

---

## 9. Apollo (and Sesh) — events with sign-up slots

**Hook:** "Event scheduling for Discord": event cards with RSVP buttons, **role slots** (Tank 1/2, Healer 2/4), waitlists, reminders and recurring events. Sesh covers the same lane with calendar sync and RSVP bubbles.

**Onboarding:** `/event` walks through a guided multi-step flow (event details → attendance → connections → review & publish); a web dashboard shows a calendar list with drafts, recurring and scheduled events.

**Command design:** few commands; the event card itself is the interface (buttons for responses, Edit, Delete).

**Monetisation:** premium per server for advanced features (**unverified** details).

**Retention:** recurring events and reminders bring the bot back into the channel every week.

**What to steal:** slots with role locks and waitlists; Discord timestamps (`in 2 days`); reminder messages that say how to opt out; a review step before publishing.

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-26-apollo-event-card-with-rsvp-buttons.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://apollo.fyi/_astro/embed_dark.DJBYG5wF_ycyMf.webp -->

> [!example]- Spec: Apollo event card (RSVP)
> **What:** Event message "Vault of Glass" with responses and buttons.
> **Layout:** Card with yellow left accent: title, two-line description, "Time" with full date range and "[+] [View on web]" links, relative time with clock icon "in 7 days", three response columns with icons and counts (Accepted (2/6), Declined, Tentative (1)) and names below each, "Created by Asal"; button row: green ✓, red ✗, blue ?, blurple "Edit", red "Delete".
> **Palette:** `#2B2D31` card (est.), `#F0B232` accent (est.), `#23A55A` accept, `#DA373C` decline/delete, `#5865F2` edit.
> **Type:** Discord UI; bold section labels.
> **Components:** Embed/container, timestamps, emoji-only buttons, primary/danger buttons.
> **Why it works:** The whole event lives in one message; counts with caps show urgency; icon-only response buttons are universally understood.
> **Rebuild:** CV2 container with accent colour; `<t:UNIX:F>` and `<t:UNIX:R>`; `ActionRow[btn ✓ success, btn ✗ danger, btn ? primary, btn Edit primary, btn Delete danger]`; Edit/Delete check organiser permission.

Source: [Apollo: home page](https://apollo.fyi/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-27-apollo-event-with-team-slots.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://apollo.fyi/_astro/custom_options_dark.BSOXpP5j_Z2hmKNj.webp -->

> [!example]- Spec: Apollo custom options (team slots)
> **What:** "Montreal Grand Prix" signup with F1 teams as options.
> **Layout:** Title, subtitle "Sign up for you team!", Time block; 3-column grid of 10 options each with team logo emoji + "Team (1/2)" and member names underneath (grey bar left); footer "Created by Asal".
> **Palette:** Discord dark; team emoji colours; grey quote bars.
> **Type:** Discord UI.
> **Components:** Custom emoji per option, capacity counters, multi-column layout.
> **Why it works:** Any sign-up (teams, roles, seats) fits the same pattern; capacity per option.
> **Rebuild:** Up to 25 options via a select or buttons (5 rows × 5); render the grid as text columns (inline fields in an embed or sections in CV2).

Source: [Apollo: home page](https://apollo.fyi/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-28-apollo-event-with-role-locked-slots.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://apollo.fyi/_astro/restricted_dark.DTc3DJJ3_1JV02x.webp -->

> [!example]- Spec: Apollo restricted (role-locked) slots
> **What:** "Spring Showdown — Tournament" with slots locked to roles.
> **Layout:** Title, description, Time; slots in columns: Captain (1/2) with lock + `@Captain` role, Starter (0/8) `@Member`, Substitute (0/4) `@Bench`, Referee (1/2) `@Referee`, Caster (1/2) `@Content creator`; names under each.
> **Palette:** Discord dark; role mention colours (green, blue, orange, red, purple).
> **Type:** Discord UI.
> **Components:** Role mentions as requirements, lock icons.
> **Why it works:** Shows the rule (who can take a slot) right in the card, so nobody clicks and fails.
> **Rebuild:** Store `slot.requiredRoleId`; on click check member roles; reply ephemeral "You need @Referee for this slot".

Source: [Apollo: home page](https://apollo.fyi/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-29-apollo-event-with-waitlist.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://apollo.fyi/_astro/waitlist_dark.bv2lp6Uw_Z2d8HxQ.webp -->

> [!example]- Spec: Apollo waitlist
> **What:** "One-Shot: The Lost Mine of Phandelver" full party with a waitlist.
> **Layout:** Title, description, Time, "Signups close in 4 days", two columns: "Party members (7/5)" list and "Waitlist" list with two names.
> **Palette:** `#1A1D33` navy card (est.); Discord text colours.
> **Type:** Discord UI.
> **Components:** Close time, capacity, waitlist.
> **Why it works:** Waitlists keep demand visible and auto-fill drop-outs.
> **Rebuild:** When a member leaves, promote waitlist[0] and DM/ping them.

Source: [Apollo: home page](https://apollo.fyi/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-30-apollo-reminder-message-in-a-thread.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://apollo.fyi/_astro/reminder_dark.BOWNmibc_1sjfkY.webp -->

> [!example]- Spec: Apollo reminder
> **What:** Reminder posted in the event thread 25 minutes before start.
> **Layout:** System lines "Apollo added Asal to the thread."; bot message with APP tag mentioning attendees; quote card with yellow bar: "REMINDER: Event starting in 25 minutes!" (relative time highlighted), linked event title, date range, quoted message "We're starting soon!…", footer "Opt out of reminders with /reminders off".
> **Palette:** `#2B2A1E` highlighted background (mention highlight, est.), `#F0B232` bar.
> **Type:** Discord UI.
> **Components:** Thread, mentions of attendees only, opt-out hint.
> **Why it works:** Pings only people who said yes, inside a thread, and tells them how to stop.
> **Rebuild:** Create a thread per event; add attendees; send reminder with `allowedMentions: { users: attendeeIds }`.

Source: [Apollo: home page](https://apollo.fyi/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-31-apollo-web-dashboard-events-list.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://apollo.fyi/_astro/dashboard_dark.CiFceedJ_Z1D9b7E.webp -->

> [!example]- Spec: Apollo web dashboard (events calendar list)
> **What:** Dashboard showing June 2026 events.
> **Layout:** Left sidebar: workspace switcher "The Event Horizon"; Workspace group (Events (active, yellow), Drafts with count badge, Recurring, Scheduled, Signup options, Presets); Account (Premium, Settings); user at bottom. Main: breadcrumb "Workspace > Events", "Today" + arrows + "June 2026", yellow "+ Create event" button; list grouped by date ("Tuesday June 2") with event rows (coloured left bar, title, time, attendee count, ⋮ menu).
> **Palette:** `#1B1F2E` (est.), `#232838` rows (est.), `#F0B232` yellow accent, purple/red bars for event colours.
> **Type:** Inter-like sans, small.
> **Components:** Sidebar with badges, date navigator, grouped list, kebab menus.
> **Why it works:** Mirrors the in-Discord card colours, so the web and Discord feel like one product.
> **Rebuild:** Tailwind: `grid grid-cols-[220px_1fr]`; rows `border-l-4` with event colour; `Create` as the only filled button.

Source: [Apollo: home page](https://apollo.fyi/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-32-apollo-event-details-page-with-attendance-slots.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://apollo.fyi/_astro/event_details_dark.Cmd-6CKp_ZqFhHd.webp -->

> [!example]- Spec: Apollo event details (web)
> **What:** Web detail page for "March on Quel'Danas".
> **Layout:** Same sidebar; main: title, date/time "(3 hours)", "Part of March on Quel'Danas ⟳ Weekly on Friday"; wide banner image; description card with left accent; right meta panel (Organizer, Multiple responses toggle, Signups close); "Attendance" with slot cards (Tank 1/2, Healer 2/4, Damage 1/14) each with icon and names.
> **Palette:** `#1B1F2E`, `#F0B232`, slot icon colours (blue, green, red).
> **Type:** Sans; bold headings.
> **Components:** Banner, description, meta panel, slot cards.
> **Why it works:** The web view adds what Discord can't (big image, settings panel) without changing the mental model.
> **Rebuild:** `grid grid-cols-[1fr_240px]`; slot cards `grid grid-cols-2 gap-3`.

Source: [Apollo: home page](https://apollo.fyi/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-33-apollo-recurring-events-list.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://apollo.fyi/_astro/recurring_list_dark.D24rucOR_ZxBWgB.webp -->

> [!example]- Spec: Apollo recurring events
> **What:** List of recurring series.
> **Layout:** Rows with coloured left bar: title, "⟳ On the first Tuesday of the month" / "Weekly on Friday", clock + time range, ⋮.
> **Palette:** `#1E2436` rows (est.), yellow/purple bars.
> **Type:** Sans.
> **Components:** Recurrence summary in plain English.
> **Why it works:** "First Tuesday of the month" is clearer than a cron string.
> **Rebuild:** Store RRULE; render with a human-readable formatter (e.g. `rrule.js` `toText()`).

Source: [Apollo: home page](https://apollo.fyi/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-34-apollo-review-and-publish-step.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://apollo.fyi/_astro/review_dark.BZXvZgx8_y3wKy.webp -->

> [!example]- Spec: Apollo create-event wizard, review step
> **What:** Final step of the event wizard.
> **Layout:** Left vertical stepper with yellow ticks (Event details, Attendance, Event connections) and step 4 "Review & publish" as an outlined number; right: "Review & publish" heading, subtitle, event title, date/time with duration, description quote, two meta columns (Multiple responses: No; Signups close: Never).
> **Palette:** `#161A2B` (est.), `#F0B232` step ticks.
> **Type:** Sans; bold headings.
> **Components:** Vertical stepper, summary.
> **Why it works:** A review step prevents broken public posts that ping a whole server.
> **Rebuild:** Same flow inside Discord: ephemeral CV2 summary + "Publish" and "Back" buttons.

Source: [Apollo: home page](https://apollo.fyi/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-35-apollo-social-preview-with-dashboard-screenshot.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://apollo.fyi/social.png -->

> [!example]- Spec: Apollo social preview
> **What:** Link-preview image showing the dashboard.
> **Layout:** Product screenshot of the events dashboard (sidebar + list), close crop.
> **Palette:** As dashboard.
> **Type:** As dashboard.
> **Components:** Screenshot as og:image.
> **Why it works:** Shared links show the real product, not a logo.
> **Rebuild:** Generate og:image from a real screenshot at 1200×630.

Source: [Apollo: home page](https://apollo.fyi/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-36-sesh-rsvp-bubble-illustration.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://sesh.fyi/bubbleRsvp.5ae26e5b.png -->

> [!example]- Spec: Sesh RSVP illustration
> **What:** Marketing illustration on sesh.fyi: a map-pin speech bubble with a green tick.
> **Layout:** Blurple pin/bubble shape with a green rounded square and white tick inside.
> **Palette:** `#5865F2` blurple, `#6AB04C` green (est.), white.
> **Type:** None.
> **Components:** Icon illustration.
> **Why it works:** "RSVP" as a single friendly symbol, in Discord's brand colour.
> **Rebuild:** Make feature icons from your bot's core verbs (RSVP, remind, sync) in one consistent shape.

Source: [Sesh: home page](https://sesh.fyi/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-37-sesh-game-night-bubble-illustration.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://sesh.fyi/bubble1.f93df067.png -->

> [!example]- Spec: Sesh game-night icon
> **What:** Blurple speech-bubble pin with a game controller and a question mark.
> **Layout:** 512×512 icon; controller left-centre, grey question mark right.
> **Palette:** `#5865F2`, `#2B2D31` controller, coloured buttons.
> **Type:** None.
> **Components:** Icon.
> **Why it works:** Communicates "plan a game night" for the core audience (gaming servers).
> **Rebuild:** Same as above.

Source: [Sesh: home page](https://sesh.fyi/)

---

## 10. Statbot — analytics as a daily habit

**Hook:** "Server statistics": message and voice activity charts, top members and channels, plus **statdocks** (stat channels) and **StatRoles** (roles from activity rules).

**Onboarding:** add bot → web dashboard starts filling immediately.

**Monetisation:** premium for longer history, exports and more StatRoles (**unverified**).

**Retention:** admins check the dashboard like a web analytics tool; StatRoles reward active members automatically.

**What to steal:** a rule builder with ANY/ALL groups; stat channels; dark dashboards with one dominant chart per section.

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-38-statbot-server-stats-dashboard.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://statbot.net/img/server-stats-preview-dark.webp -->

> [!example]- Spec: Statbot stats dashboard
> **What:** Server stats page in the dashboard.
> **Layout:** Top nav (logo, Invite Bot, Docs & Commands, Support, Premium, Blog; theme toggle; user). Left sidebar: Manage (Settings), Stats (Overview, Messages, Voice, Presence, Member Drilldown, Channel Drilldown). Main: range overview sparkline; "Messages" bar chart (daily blue bars); two tables "Top Members" and "Top Channels" (Rank, name, Messages); next section "Voice".
> **Palette:** `#18191C` (est.), `#1F2023` panels, `#4F9DFF` bars (est.), `#FFFFFF` text.
> **Type:** Small sans; tables dense.
> **Components:** Range brush, bar chart, ranked tables.
> **Why it works:** Every section is "chart + who/where" so admins can act (thank top members, fix dead channels).
> **Rebuild:** Chart.js/Recharts bars; tables `text-xs`; data pre-aggregated per day. See [[Dashboard and Settings Screen References]].

Source: [Statbot: home page](https://statbot.net/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-39-statbot-dashboard-preview-small.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.statbot.net/img/index/dashboard-preview.png -->

> [!example]- Spec: Statbot messages page (docs preview)
> **What:** Messages view with summary tiles and a green bar chart.
> **Layout:** Same shell; three tiles at top (Total messages highlighted green "8,730", messages per member "701", "17"); filter chips; bar chart with average line.
> **Palette:** `#43B581` green tiles/bars (est.), dark shell.
> **Type:** Small sans.
> **Components:** KPI tiles, filters, bar chart with average.
> **Why it works:** KPI tile on top gives the answer; chart gives the trend.
> **Rebuild:** `grid grid-cols-3` tiles, active tile `bg-green-600`.

Source: [Statbot docs](https://docs.statbot.net/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-40-statbot-statdock-channels.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.statbot.net/img/index/statdock-preview-mini.jpg -->

> [!example]- Spec: Statbot statdocks
> **What:** Four voice channels used as live counters.
> **Layout:** Channel rows: "🕒 3:30am UTC", "194 Users Until 9000", "🟢791 ⛔489 🌙527" (online/dnd/idle), "YouTube Subs: 102".
> **Palette:** Discord sidebar grey `#2B2D31`, muted text.
> **Type:** Discord channel font.
> **Components:** Channel names with emoji.
> **Why it works:** Goals ("users until 9000") turn stats into community targets.
> **Rebuild:** Template strings per statdock with variables; update every 10+ minutes.

Source: [Statbot docs](https://docs.statbot.net/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-41-statbot-statroles-conditions-builder.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.statbot.net/img/index/statrole-preview-mini.png -->

> [!example]- Spec: Statbot StatRoles condition builder
> **What:** Rule builder for automatic roles.
> **Layout:** "Conditions ⓘ" header; nested groups "Match - ANY ▾" / "Match - ALL ▾" with child rows (Veteran Member, Message, Activity, Joined Age, CVM Activity, Nitro Activity); each row has delete icons; an add menu open listing condition types (Message, Voice, Activity, Joined Age, Account Age, Statrole, Match).
> **Palette:** `#1E1F22` (est.), `#2B2D31` rows, yellow award icons, red trash icons.
> **Type:** Sans 15–16 px.
> **Components:** Nested boolean groups, add-condition menu.
> **Why it works:** Non-programmers build complex rules (e.g. joined > 1 year AND active weekly).
> **Rebuild:** Store as JSON tree `{op:"all", children:[…]}`; render recursively; evaluate in a job.

Source: [Statbot docs](https://docs.statbot.net/)

---

## 11. Dank Memer — personality is a feature

**Hook:** a meme-flavoured economy game (`/beg`, `/fish`, `/hunt`, `/dig`, `/work`), image memes and a huge item catalogue with jokes in every response.

**Onboarding:** none needed: commands are discoverable in the slash menu, and a tutorial page on the site explains progression.

**Command design:** short verbs; each command returns a playful line plus rewards; cooldowns shown as timestamps. Many commands use buttons for choices (where to search, what to do).

**Monetisation:** premium perks and items (Dank Memer was an early adopter of Discord's monetisation features; current offers **unverified**). Must keep virtual currency non-cashable.

**Retention:** daily streaks, seasonal events, collections, item rarity, community trading; a pixel-art world on the website adds lore.

**What to steal:** writing as a feature (every reply has personality); a lore-rich website; events that change the meta.
**Watch:** inflation and alt farming; Dank Memer has had economy resets.

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-42-dank-memer-website-welcome-banner.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://dankmemer.lol/img/welcome.webp -->

> [!example]- Spec: Dank Memer "Welcome to Dank Memer!" banner
> **What:** Pixel-art banner on dankmemer.lol.
> **Layout:** 494×278; arched pixel title "Welcome to Dank Memer!" across the top; a frog character fishing from a boat full of items (treasure, trophy, barrels), dolphin jumping right, sea and sky background.
> **Palette:** `#5B8DD6` sea/sky blues (est.), `#3E8E41` frog green (est.), `#C0392B` red shirt (est.), warm item colours.
> **Type:** Chunky pixel font with dark outline.
> **Components:** Illustration with embedded title.
> **Why it works:** Shows the game's verbs (fishing, collecting) and tone (absurd humour) at a glance.
> **Rebuild:** Commission one hero illustration that shows your core loop; keep it under 300 KB (webp).

Source: [Dank Memer: home page](https://dankmemer.lol/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-43-dank-memer-beach-scene-pixel-art.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://dankmemer.lol/img/front/fishing.png -->

> [!example]- Spec: Dank Memer world art (beach)
> **What:** Pixel-art beach scene used on the site.
> **Layout:** 912×512; shipwreck on the horizon, rocks, life ring and anchor on sand, gulls, clouds.
> **Palette:** `#6FA8DC` sky (est.), `#3D85C6` sea (est.), `#E6D3A3` sand (est.).
> **Type:** None.
> **Components:** Scene illustration.
> **Why it works:** World-building gives an economy bot a "place" users imagine while playing.
> **Rebuild:** Use scenes as section backgrounds with a dark overlay for text.

Source: [Dank Memer: home page](https://dankmemer.lol/)

---

## 12. Pokétwo — the spawn, race and collect loop

**Hook:** "Catch Pokémon in your Discord server." Wild Pokémon spawn in active channels; the first person to type the right name catches it.

**Onboarding:** instant: invite, chat, a Pokémon appears with a clear instruction ("Guess the pokémon and type `@Pokétwo catch <pokémon>` to catch it!").

**Command design:** short commands (`catch`, `pokemon`, `info`, `market`), heavy use of filters (`--shiny`, `--legendary`). Mentions are used as the prefix (works without the Message Content intent because bots can read messages that mention them).

**Monetisation:** premium currency (shards) for convenience items (incense, redeems) and cosmetics (**unverified** current offers).

**Retention:** collections (Pokédex completion), rare **shinies** ("These colors seem unusual… ✨"), shiny hunting streaks, market and auctions, events.

**What to steal:** a shared public moment (spawn) that rewards attention; rarity surprises; a docs site with screenshots of every flow.

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-44-pok-two-wild-spawn-and-catch-flow.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.poketwo.net/~gitbook/image?url=https%3A%2F%2F4248330007-files.gitbook.io%2F%7E%2Ffiles%2Fv0%2Fb%2Fgitbook-x-prod.appspot.com%2Fo%2Fspaces%252FV8TpJwvEXrp8bgi2enWi%252Fuploads%252FYwfRGel0q63oLaJMXkqO%252FScreenshot%25202023-02-23%2520191240.png%3Falt%3Dmedia%26token%3Dc8e38285-93f6-40c3-849c-b8fd16b69eb8&width=768&dpr=2&quality=100&sign=3718c4d346bb03dfbffec6115587a27c&sv=3 -->

> [!example]- Spec: Pokétwo spawn and catch
> **What:** A spawn embed, a user's catch command and the success message.
> **Layout:** Pokétwo (✓BOT) embed with pink left border: bold "A wild pokémon has appeared!", instruction with inline code `@Pokétwo#8236 catch <pokémon>`, large image of the Pokémon in a forest scene. Then user message "@Pokétwo catch Marill", then bot reply on a highlighted (mentioned) line "Congratulations @user! You caught a level 21 Marill!".
> **Palette:** `#313338` chat (est.), `#F47FFF`-ish pink border (est.), yellow mention highlight `#F0B232` tint.
> **Type:** Discord UI; inline code.
> **Components:** Image embed, mention-prefixed command, mention reply.
> **Why it works:** Everyone in the channel sees the spawn and races; the instruction is inside the spawn so newcomers learn instantly.
> **Rebuild:** Spawn after N messages in a channel (count events, no content needed); embed with image; accept guesses via mention or a `btn` → `modal` "Guess"; compare normalised names.

Source: [Pokétwo docs: Spawning and catching](https://docs.poketwo.net/basics/spawning-and-catching)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-45-pok-two-shiny-catch-message.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.poketwo.net/~gitbook/image?url=https%3A%2F%2F4248330007-files.gitbook.io%2F%7E%2Ffiles%2Fv0%2Fb%2Fgitbook-x-prod.appspot.com%2Fo%2Fspaces%252FV8TpJwvEXrp8bgi2enWi%252Fuploads%252FDAX2790nzlnjcqel8f34%252FShiny.PNG%3Falt%3Dmedia%26token%3Db33742a9-43b2-42fa-bf49-95f491b7297a&width=768&dpr=2&quality=100&sign=1cb8f4ea498c7255f876a87318e64593&sv=3 -->

> [!example]- Spec: Pokétwo shiny catch
> **What:** Success message for a rare shiny.
> **Layout:** "Congratulations @user! You caught a level 33 Espurr!" then a second line "These colors seem unusual… ✨".
> **Palette:** Discord dark; mention blue background; sparkle emoji.
> **Type:** Discord UI.
> **Components:** Plain text reply with a teaser line.
> **Why it works:** Understated reveal creates a "wait, what?" moment and screenshots.
> **Rebuild:** Rare outcome = an extra flavour line + emoji; keep rarity odds published.

Source: [Pokétwo docs: Spawning and catching](https://docs.poketwo.net/basics/spawning-and-catching)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-46-pok-two-shiny-hunt-command.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.poketwo.net/~gitbook/image?url=https%3A%2F%2F4248330007-files.gitbook.io%2F%7E%2Ffiles%2Fv0%2Fb%2Fgitbook-x-prod.appspot.com%2Fo%2Fspaces%252FV8TpJwvEXrp8bgi2enWi%252Fuploads%252FXMr5GUSUnbvXPbYID9Df%252FScreenshot%25202023-02-23%2520193959%2520%281%29.png%3Falt%3Dmedia%26token%3D4ac33967-fd4f-4593-94b7-a6f681ce8807&width=300&dpr=2&quality=100&sign=12c08ca9711670861edd5d7d72a9223a&sv=3 -->

> [!example]- Spec: Pokétwo shiny hunt
> **What:** User sets a shiny hunt target.
> **Layout:** User "@Pokétwo shinyhunt Alolan Vulpix"; bot "You are now shiny hunting **Vulpix**."
> **Palette:** Discord dark.
> **Type:** Discord UI; bold target.
> **Components:** Command and confirmation.
> **Why it works:** A personal long-term goal (streak raises shiny odds) on top of the shared loop.
> **Rebuild:** `/hunt target:` with autocomplete; store streak; show streak in profile.

Source: [Pokétwo docs: Spawning and catching](https://docs.poketwo.net/basics/spawning-and-catching)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-47-pok-two-spawn-flee-and-catch-ping-toggle.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.poketwo.net/~gitbook/image?url=https%3A%2F%2F4248330007-files.gitbook.io%2F%7E%2Ffiles%2Fv0%2Fb%2Fgitbook-x-prod.appspot.com%2Fo%2Fspaces%252FV8TpJwvEXrp8bgi2enWi%252Fuploads%252F3GDMPoe9opW9dagG3Ibi%252FScreenshot%25202023-02-23%2520221838.png%3Falt%3Dmedia%26token%3D8b46c62e-876c-4061-ac1a-4a605b1e1537&width=300&dpr=2&quality=100&sign=aad79e2ffb93f6716d5194a2f2082138&sv=3 -->

> [!example]- Spec: Pokétwo spawn, toggle mention, catch
> **What:** "Wild Boldore fled. A new wild pokémon has appeared!" then a user turns off catch pings, then catches.
> **Layout:** Spawn embed (pink border, image), user "@Pokétwo togglemention", bot "You will no longer receive catch pings.", user "catch Nidoran", bot "Congratulations @user! You caught a level 20 Nidoran♀!".
> **Palette:** Discord dark, pink border.
> **Type:** Discord UI.
> **Components:** Spawn, setting toggle, catch.
> **Why it works:** Users control pings themselves; fled spawns create urgency.
> **Rebuild:** `/settings pings:off`; spawns expire after a timer and the next spawn says the last one fled.

Source: [Pokétwo docs: Spawning and catching](https://docs.poketwo.net/basics/spawning-and-catching)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-48-pok-two-your-pok-mon-list.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.poketwo.net/~gitbook/image?url=https%3A%2F%2F4248330007-files.gitbook.io%2F%7E%2Ffiles%2Fv0%2Fb%2Fgitbook-x-prod.appspot.com%2Fo%2Fspaces%252FV8TpJwvEXrp8bgi2enWi%252Fuploads%252F5HmXuvO2t96TwAa2Upct%252Fimage.png%3Falt%3Dmedia%26token%3De59e6f6b-deef-4c25-88b6-060c27ba0668&width=300&dpr=2&quality=100&sign=50d1d6b3c0669f6da30b56738b81154c&sv=3 -->

> [!example]- Spec: Pokétwo collection list
> **What:** "Your pokémon" paged list entry.
> **Layout:** Title; one row: monospace ID "1731", emoji + bold "Pikachu", "Lvl. 9", "64.52%" (IV); footer "Showing entries 1–1 out of 1."
> **Palette:** Discord dark embed.
> **Type:** Monospace IDs; bullets as separators.
> **Components:** Compact list row, pagination footer.
> **Why it works:** Dense rows fit 20 items per page; IDs make commands like `info 1731` easy.
> **Rebuild:** One line per item: `` `id` emoji **name** • Lvl • stat ``; footer with range; buttons for pages.

Source: [Pokétwo docs: The market](https://docs.poketwo.net/economy/the-market)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-49-pok-two-market-listing-row.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://docs.poketwo.net/~gitbook/image?url=https%3A%2F%2F4248330007-files.gitbook.io%2F%7E%2Ffiles%2Fv0%2Fb%2Fgitbook-x-prod.appspot.com%2Fo%2Fspaces%252FV8TpJwvEXrp8bgi2enWi%252Fuploads%252FI89buTkTvOvpwWE9VnQx%252Fimage.png%3Falt%3Dmedia%26token%3Ded8c16b0-4ec2-471d-9149-0d481252a66d&width=300&dpr=2&quality=100&sign=e23d983613a1deb140d9f90b00bc7dca&sv=3 -->

> [!example]- Spec: Pokétwo market row
> **What:** One market listing.
> **Layout:** Monospace listing ID "16214200", emoji + bold "Level 9 Pikachu", "64.52%", "500 pc" (price in Pokécoins).
> **Palette:** Discord dark.
> **Type:** Monospace ID.
> **Components:** Listing row.
> **Why it works:** Same row format as the collection, so users read it instantly.
> **Rebuild:** Reuse the row renderer across inventory, market and trades.

Source: [Pokétwo docs: The market](https://docs.poketwo.net/economy/the-market)

---

## 13. Mudae and OwO — gacha and pets in chat

**Mudae hook:** roll anime/game characters (`$w`, `$h`, `$m`), react/click to **claim** within a short window, build a collection, earn **kakera** currency, trade and "divorce". Claims are limited per few hours, so timing and rivalry matter.
**OwO hook:** `owo hunt` for animals, `owo battle` with a team, cowoncy currency, daily rewards, gambling-style minigames, social actions (hug, marry).

**Onboarding:** instant; both rely on a short prefix and a help command. Both historically used message (prefix) commands, which puts them in the Message Content review path (**unverified** how each handles 2026 rules).

**Monetisation:** premium perks (Mudae's patreon-style tiers; OwO's donor perks and items; **unverified** current routes, and Discord's Monetization Requirements apply where offerings are supported by Premium Apps).

**Retention:** collections, rarity, social status, scarcity (claim cooldowns), trades and per-server competitions.

**Anti-abuse:** OwO runs random captcha checks against macros; Mudae limits rolls per hour.

**What to steal:** claim windows (shared tension), visible cooldown resets, per-server leaderboards for collections, captchas for macro abuse.
**Watch:** gambling-like mechanics and age rules (see [[Discord Bot Features That Make a Great Bot]] economy section).

---

## 14. Jockie Music and the Rythm story — music bots and licensing

**Hook:** play music in voice. Jockie Music's twist: **multiple instances** (Jockie Music, Jockie Music (1), (2), (3)) so several voice channels can play at once; premium unlocks more.

**History lesson:** **Groovy** shut down on 2021-08-30 and **Rythm** on 2021-09-15 after cease-and-desist letters from Google/YouTube. At shutdown Rythm was on about 20 million servers (reported). Rythm later returned as an officially licensed group-listening app after years of licensing work (PC Gamer report; relaunch date **unverified**).

**What to steal:** multi-instance as a premium product; mascot-led branding; a `help` that lives in the presence ("Listening to m!help").
**What to avoid:** building a business on unlicensed streaming.

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-50-jockie-music-multiple-bot-instances-in-member-list.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://jockiemusic.com/assets/imgs/screen/dialogue_2.png -->

> [!example]- Spec: Jockie Music instances in the member list
> **What:** Member-list category "JOCKIE MUSIC — 4" with four bot instances.
> **Layout:** Four rows: avatar (red/teal/pink variants of the mascot), name "Jockie Music", "Jockie Music (1)" (teal), "(2)" (pink), "(3)" (red) with BOT tags, status "Listening to m!help".
> **Palette:** `#2F3136` (est.), role colours red `#E24C4C`, teal `#3FD0C9`, pink `#E5487A` (est.).
> **Type:** Discord member list.
> **Components:** Role-coloured bot users.
> **Why it works:** Each instance has a colour, so users know which one is in which voice channel.
> **Rebuild:** Separate bot applications sharing one backend; colour-coded roles; one command router.

Source: [Jockie Music: home page](https://jockiemusic.com/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-51-jockie-music-member-list-among-other-bots.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://jockiemusic.com/assets/imgs/screen/dialogue.png -->

> [!example]- Spec: Bots' presence lines
> **What:** A member list of several bots showing their "Playing …" statuses.
> **Layout:** Five bot rows with avatars, BOT tags, presence text ("Playing Try PRO? ayana.io/pr…", "Playing dyno.gg | ?help", "Playing async is the future!", "Playing ->help | Counting cred…").
> **Palette:** Discord dark.
> **Type:** Discord UI.
> **Components:** Presence as a marketing line.
> **Why it works:** The status line is free advertising space (help command, website, premium).
> **Rebuild:** `client.user.setActivity({ name: "/help · yourbot.example", type: ActivityType.Custom })`; keep it short.

Source: [Jockie Music: home page](https://jockiemusic.com/)

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-52-jockie-music-mascot-render.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://jockiemusic.com/assets/imgs/render.png -->

> [!example]- Spec: Jockie Music mascot render
> **What:** Mascot illustration: a red headphone/speaker-like character with music notes.
> **Layout:** 393×366, character angled right, notes flying left, motion lines.
> **Palette:** `#A3242E` red (est.), `#6E1A20` dark red (est.), black outline.
> **Type:** None.
> **Components:** Mascot art.
> **Why it works:** A strong mascot makes four identical bots feel like one brand.
> **Rebuild:** Design the avatar so colour variants are recolours of one shape.

Source: [Jockie Music: home page](https://jockiemusic.com/)

---

## 15. Midjourney — the bot as a product front-end

**Hook:** "Generate images by typing `/imagine`." For years Discord was Midjourney's only interface; it grew one of the largest servers on the platform.

**Onboarding:** join the Midjourney server (or add the bot), run `/imagine`; newcomer rooms showed everyone's generations, which taught prompting by example.

**Command design:** one main command; **result messages carry the next actions as buttons** (upscale U1–U4, variations V1–V4, re-roll). The image grid plus buttons is the whole UI.

**Monetisation:** paid subscription on its own website (Discord was the client, not the store). A web app later became the main interface (**unverified** current share of usage via Discord).

**Retention:** public galleries and remixing; seeing others' results.

**What to steal:** results that end in buttons for the next step; public creation rooms as a tutorial; usage limits tied to a plan.
**Watch:** content policy, NSFW filters, cost per request, and Discord's Monetization Requirements if selling inside Discord ([[Discord Bot Monetisation and Growth]]).

---

## Also worth studying

*(Screenshot `discord-bot-teardowns-what-the-top-bots-do-right-53-botghost-no-code-builder-social-image.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://botghost.com/images/home/og-home.png -->

> [!example]- Spec: BotGhost no-code command builder
> **What:** Social preview of BotGhost's visual command builder.
> **Layout:** Dark editor: left icon rail; "Blocks" panel with tabs (Options, Actions, Conditions), search, and a list of action blocks (Send or edit a message, Make an image card, Edit a button or select menu, Send a form, Delete a message, Publish a message, React to a message, Pin a message); canvas with connected nodes (Giveaway point, Wait for the draw, Did anyone enter?, Add their entry) joined by blue lines; top-right "Playbooks" and "No problems" status.
> **Palette:** `#1E1F24` (est.), `#3B82F6` node accents, `#22C55E` success node.
> **Type:** Small sans.
> **Components:** Block palette, node graph canvas.
> **Why it works:** Shows that every bot feature is a flow of Discord primitives (message, button, form, wait).
> **Rebuild:** If you build custom commands, store them as a graph of typed actions; React Flow for the editor.

Source: [BotGhost: home page](https://www.botghost.com/)

| Bot | Lane | Notable pattern |
|---|---|---|
| Sapphire | Moderation, automod, appeals | Generous free tier as positioning; dashboard presets; appeals |
| Truth or Dare | Party game | Rated prompt banks (PG/PG-13/R), buttons for the next prompt, user-installable so it works in DMs |
| Akinator | Guessing game (official app) | Yes/No/Don't know buttons; a well-known brand ported to Discord |
| Double Counter / Captcha.bot | Verification | Web verification flow to stop alts |
| Xenon | Backups | Server structure templates and restore |
| Disboard | Server listing | `/bump` cooldown loop: servers return every 2 hours to bump |

---

## Patterns that repeat across winners

1. **One-sentence hook** visible in the bot's App Directory summary and status line.
2. **Instant first value:** spawn, event card, panel or welcome works with defaults.
3. **The message is the interface:** event cards, ticket panels and spawn embeds carry their own buttons.
4. **Shared visible state:** leaderboards, live counts, attendee lists, stat channels.
5. **Web for depth, Discord for action:** configure on the web with previews; act in Discord.
6. **Premium = scale + identity:** more panels/instances/history, custom branding, white-label.
7. **Docs with screenshots and error codes** cut support load (Ticket Tool, Pokétwo).
8. **Respect for pings:** opt-out hints, attendee-only mentions, toggles for catch pings.

## Worked example: applying the teardowns to a new tickets bot

1. **Hook (from Ticket Tool and Tickets):** "Support tickets with forms and SLAs." App Directory summary written to that.
2. **First value in under a minute:** on install, send the inviter an ephemeral "Create your first panel" button that opens a modal (panel title, support role select, category). Post the panel with one more button.
3. **Message as interface (Apollo):** the ticket's first message is a CV2 container with the form answers, Claim/Close buttons and an SLA timestamp ("first reply due `<t:…:R>`").
4. **Shared state (Statbot):** a weekly staff summary card: tickets opened/closed, median first-reply time, per-staff counts.
5. **Errors (Ticket Tool):** every failure reply includes a short code (`TK-403-ROLE`) and a docs link.
6. **Premium (Tickets):** free = 1 panel, 3 categories, transcripts kept 30 days; premium = unlimited panels, support hours, ratings, 1-year transcripts; business = white-label.
7. **Respect pings:** only the support role is pinged when a ticket opens, with a per-panel toggle.

## FAQ

**Which bot should a first-time builder study first?**
Apollo for message-as-interface design, Ticket Tool for dashboards and docs, Pokétwo for game loops. They are focused and easy to understand.

**Why do generalist bots dominate server counts?**
Age and switching costs. They were early, and once roles, logs and levels are configured, nobody wants to redo them. New bots win with a focused lane and an import tool.

**Should a bot have a mascot?**
It helps with recognition in member lists and on listings (MEE6, Carl-bot, Jockie, Dank Memer). A simple avatar that reads at 16 px matters more than a detailed illustration.

**Are music bots dead?**
Unlicensed ones carry high legal risk. The licensed relaunch of Rythm and Discord's own activities show the space moved to licensed, platform-integrated products.

**What do the best dashboards have in common?**
A server switcher, a module list with toggles, live previews for anything visual, and plan status always visible.

## Pitfalls
- Copying a big bot's feature list instead of its **onboarding** and **retention** mechanics.
- Paywalling the core job (MEE6's backlash created competitors).
- Prefix commands as the main interface in 2026 (intent review, command clashes; see Unverified in [[Discord Bot Features That Make a Great Bot]]).
- Reaction-based UIs where buttons now work better.
- Global economies without anti-macro and anti-alt checks.
- Licensing-dependent features (music, copyrighted images, trivia banks) without rights.

## Unverified / changes fast
- All bot prices and premium contents mentioned (MEE6, Carl-bot, Dyno, YAGPDB, Wick, Arcane, Ticket Tool, Tickets, Statbot, Dank Memer, Pokétwo, Mudae, OwO) were not confirmed on official pricing pages on 2026-11-30.
- Rythm relaunch date and terms; Rythm's "20 million servers" figure is as reported by press in 2021.
- How Mudae and OwO handle the 2026 Message Content and message-command situation.
- Midjourney's current share of usage via Discord versus its web app.
- Image URLs are hot-linked from each bot's site and docs; they can change or disappear.

## Real-world references
- MEE6: https://mee6.xyz/ · Carl-bot: https://carl.gg/ and https://docs.carl.gg/ · Dyno: https://dyno.gg/ and https://docs.dyno.gg/
- YAGPDB: https://yagpdb.xyz/ (source: https://github.com/botlabs-gg/yagpdb) · Wick: https://wickbot.com/ · Arcane: https://arcane.bot/
- Ticket Tool: https://tickettool.xyz/ · Tickets: https://tickets.bot/ · Apollo: https://apollo.fyi/ · Sesh: https://sesh.fyi/
- Statbot: https://statbot.net/ · Dank Memer: https://dankmemer.lol/ · Pokétwo: https://docs.poketwo.net/
- Jockie Music: https://jockiemusic.com/ · BotGhost: https://www.botghost.com/
- Discord App Directory: https://discord.com/discovery/applications

## Sources
- Bot websites and docs above — features, flows and images (checked 2026-11-30).
- https://docs.arcane.bot/changelogs/11-3-2026/ and https://docs.arcane.bot/changelogs/10-9-2026/ — Arcane help menu, logs, welcomer editor, message-command notice (checked 2026-11-30).
- https://docs.tickettool.xyz/ — setup flow, dashboard, error-code pages (checked 2026-11-30).
- https://docs.poketwo.net/basics/spawning-and-catching and /economy/the-market — catch and market flows (checked 2026-11-30).
- https://docs.dyno.gg/battle-pass — membership management, battle pass (checked 2026-11-30).
- https://www.pcgamer.com/software/platforms/killed-by-google-in-2021-discords-most-popular-music-bot-is-back-from-the-dead and https://en.wikipedia.org/wiki/Rythm_(software) — Rythm shutdown 2021-09-15, Groovy 2021-08-30, relaunch (checked 2026-11 via search).
- https://peakbot.pro/blog/why-is-mee6-so-expensive-2026 — competitor price comparison (unverified).

## Related
- [[Discord Bot Features That Make a Great Bot]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Discord Bot Monetisation and Growth]]
- [[Discord Bots Build Guide]] · [[Template - Discord Bot]]
- [[Productivity and Launcher Teardowns]] · [[Dashboard and Settings Screen References]] · [[Web and SaaS UI References]]
- [[UI Patterns That Keep Users]] · [[Retention Mechanics That Work]] · [[Core Loops, Progression and Rewards]]
- [[App Types Playbook MOC]]
