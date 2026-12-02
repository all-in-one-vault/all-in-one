---
created: 2026-11-30
updated: 2026-12-01
tags: [software, app-types, discord, bots, product, features]
source: claude-chat
cssclasses: [sec-apptypes]
type: reference
summary: "Catalogue of Discord bot features by category (moderation, onboarding, roles, levelling, economy, games, tickets, logging, utilities, music, AI, events, stats, social, setup), each with what it does, which real bots do it well, effort and how to build it (slash command, component, modal or gateway event), plus starter feature packs per bot type and what users hate."
use-when: ["deciding what features a new Discord bot should have", "scoping v1 of a moderation, community, game or utility bot", "checking how MEE6, Carl-bot, Dyno, Ticket Tool and others implement a feature", "picking the Discord primitive (command, button, select, modal, event) for a feature", "avoiding features users hate in bots"]
stack: [discord, discordjs, discord-py, nodejs, python]
level: intermediate
verified: 2026-11-30
---

# Discord Bot Features That Make a Great Bot

> [!summary] TL;DR
> - Great bots do **one job better than Discord's built-in tools**, set up in under two minutes, and never surprise admins. Discord now ships native AutoMod, Onboarding, polls, scheduled events and Server Subscriptions, so a bot must beat or extend those, not copy them.
> - Pick a **lane** first (moderation/security, community/engagement, tickets/support, games/economy, utility/media, AI). The big bots (MEE6, Carl-bot, Dyno) are generalists only because they had years; a new bot wins as a specialist (Ticket Tool, Apollo, Wick, Statbot, Pokétwo).
> - Build every feature on **interactions**: slash commands, buttons, selects and modals. These need no privileged intents. Features that read message text (automod word filters, XP per message, prefix commands) need **Message Content** or **Server Members** intents and the review that comes with them at 10,000 users ([[Discord Bots Build Guide]]).
> - The features that make people **keep** a bot: a web dashboard with live preview, sensible defaults, logs that explain what the bot did, and per-server customisation (embeds, names, colours). The features that make people **kick** it: pings, spam, paywalls on basics, broken setup, and data or permission grabs.
> - Effort guide used below: **S** = an evening, **M** = a weekend, **L** = 1–3 weeks, **XL** = a month or more (one developer, solid v1).

## Use this note when
- You are scoping a new bot and need a menu of features with real examples to copy.
- You want to know which Discord primitive fits a feature (slash command vs button vs modal vs gateway event).
- You need a v1 feature list for a common bot type (moderation, community, tickets, economy game, utility).
- Wrong note?
  - How to build, host, verify: [[Discord Bots Build Guide]] and [[Template - Discord Bot]].
  - What the top bots do right, with screenshots: [[Discord Bot Teardowns - What the Top Bots Do Right]].
  - Message layout, Components V2, modals, embeds, code: [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].
  - Premium, verification, listing, growth: [[Discord Bot Monetisation and Growth]].

Part of [[App Types Playbook MOC]].

---

## How to read the catalogue

Each row gives:
- **What it does** in one line.
- **Done well by**: real bots that are known for this feature (from public docs, sites and listings checked 2026-11; feature names change, so check before quoting).
- **Effort**: S / M / L / XL as defined in the TL;DR.
- **Build with**: the Discord primitives. Abbreviations:
  - `/cmd` = slash command (chat input), `ctx` = user or message context-menu command
  - `btn` = button, `sel` = select menu (string, user, role, channel, mentionable), `modal` = modal form
  - `CV2` = Components V2 layout (container, section, text display, media gallery, separator)
  - `ev:X` = gateway event (e.g. `ev:GuildMemberAdd`), with **(P)** when it needs a privileged intent
  - `job` = scheduled background job (cron/queue), `dash` = web dashboard, `wh` = webhook

**Privileged intents to remember:** `MessageContent` (read message text), `GuildMembers` (member join/leave/update events and full member lists), `GuildPresences` (online status, activity). Everything else in this note is non-privileged unless marked (P).

---

## 1. Moderation and automod

Discord's **native AutoMod** (keyword filters, spam, mention spam, exempt roles, block/alert/timeout actions) covers basic filtering for free. A bot adds value with: cases and history, escalation rules, appeals, cross-server intelligence, and better logs.

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Ban / kick / timeout / warn commands | Staff actions with reason, duration and DM to the user | Carl-bot, Dyno, MEE6, YAGPDB, Sapphire | S | `/cmd` with `user` + `reason` options; `setDefaultMemberPermissions(BanMembers)`; check role hierarchy in code |
| Case system | Every action gets a case number; `/case 42`, `/history @user`, edit reason later | Carl-bot, Dyno, YAGPDB, Sapphire | M | DB table `cases(guild, n, user, mod, action, reason, created, expires)`; autocomplete on case numbers |
| Temp bans and temp mutes | Auto-unban/unmute after a duration | Carl-bot, Dyno, YAGPDB | M | `job` that sweeps expired cases every minute; never rely on `setTimeout` across restarts |
| Warn thresholds / escalation | "3 warns = 1 h timeout, 5 = kick" | Carl-bot, Dyno (auto-punish), YAGPDB | M | Rule table per guild; run after each warn |
| Mod-action DMs with appeal link | User gets reason + appeal button/link | Sapphire, Wick, Appeal-bot style bots | S | DM with `btn` (link) to a form; handle "cannot DM user" (error 50007) gracefully |
| Appeals | Banned user fills a form; staff vote approve/deny | Sapphire, Wick (appeals), Appeals bots | L | `modal` or web form; staff channel post with `btn` Approve/Deny; unban via REST |
| Extra automod filters | Invite links, scam links, caps, zalgo, duplicate text, mass mentions | Carl-bot, Dyno, MEE6, YAGPDB, Sapphire | M | `ev:MessageCreate` **(P: MessageContent)**; or configure **native AutoMod rules via API** (no intent needed) |
| Native AutoMod rule manager | Create/edit Discord AutoMod rules from the bot dashboard | Carl-bot, Sapphire (presets) | M | REST `auto-moderation/rules`; `ev:AutoModerationActionExecution` for logs (needs `AutoModerationExecution` intent, non-privileged) |
| Phishing/scam-link database | Deletes known scam links, bans compromised accounts that spam | Wick, Sapphire, Dyno | M | URL list (own + public feeds); match on `ev:MessageCreate` **(P)** or via AutoMod regex rules |
| Anti-raid (join rate) | Detects join floods, locks the server, kicks/quarantines new accounts | Wick, Sapphire, Beemo-style bots | L | `ev:GuildMemberAdd` **(P: GuildMembers)**; sliding-window counter; lockdown = edit `@everyone` perms or enable verification level |
| Anti-nuke | Stops a rogue admin/bot deleting channels or mass-banning; restores | Wick, Security-focused bots | XL | Audit log events (`ev:GuildAuditLogEntryCreate`); per-action rate limits; automatic role strip; channel snapshots for restore |
| Account-age gate / quarantine | New accounts (< N days) get a "quarantine" role until verified | Wick, Sapphire, Carl-bot | M | `ev:GuildMemberAdd` **(P)**; compare snowflake timestamp to now |
| Lockdown command | Locks one/all channels with a message, unlocks later | Wick, Dyno, Sapphire | S | `/lockdown` edits overwrites; store prior state so unlock restores exactly |
| Slowmode / purge | Bulk-delete last N messages with filters (user, bots, links) | Carl-bot, Dyno, MEE6 | S | `/purge` + options; `bulkDelete` only works on messages < 14 days old |
| Mod notes | Private notes on a user visible to staff | Carl-bot, Sapphire, Dyno | S | `ctx` user command "Add note" opening a `modal` |
| Report message | Members report a message to staff | Sapphire, Wick, many | S | `ctx` message command "Report" + `modal` for reason; post to staff channel with jump link |
| Verification gate | New members click a button / solve a captcha to get access | Wick, Sapphire, Double Counter, Captcha.bot | M | Button in `#verify` channel; captcha via web page; give role on success. Prefer Discord's native **Onboarding** + rules screening first |

**Implementation notes**
- Always check **role hierarchy**: the bot can only act on members below its highest role, and staff should only act on members below theirs. Say which check failed in the error.
- Log every automated action with the rule that fired, so admins can tune false positives ([[#9. Logging and audit]]).
- Keep a "dry run" or "log only" mode for every automod rule. New rules should alert before they punish.

---

## 2. Welcome and onboarding (for the server's members)

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Welcome message | Posts a greeting in a channel when someone joins | MEE6, Carl-bot, Dyno, Arcane, Sapphire | S | `ev:GuildMemberAdd` **(P: GuildMembers)**; template variables `{user}`, `{server}`, `{count}` |
| Welcome image card | Generated banner with avatar, name, member number | MEE6, Arcane (welcomer), Sapphire, Mimu-style bots | M | Server-side image render (`@napi-rs/canvas`, Pillow, Satori); cache backgrounds; upload as attachment |
| Welcome DM | Private message with rules and links | MEE6, Dyno, Carl-bot | S | DM on join; handle closed DMs; let admins turn it off (DMs from bots annoy many users) |
| Goodbye message | Posts when someone leaves | MEE6, Carl-bot, Dyno | S | `ev:GuildMemberRemove` **(P)** |
| Auto-role on join | Gives a role to every new member (or bots) | MEE6, Carl-bot, Dyno, Arcane | S | `ev:GuildMemberAdd` **(P)**; optional delay (wait until they pass screening) |
| Join-to-verify flow | Combined rules acceptance + role | Sapphire, Wick, Carl-bot | M | Button panel; or rely on native Onboarding questions and give roles from them |
| Member-count channel | Voice channel name shows member count | Statbot, ServerStats-style bots, Arcane | S | `job` renames a channel; **channel renames are heavily rate limited (about 2 per 10 minutes per channel, from memory)**, so update at most every 10 minutes |
| Invite tracking | Shows who invited each new member; invite leaderboards | Invite Tracker-style bots, Carl-bot (logs) | M | Cache invite uses per guild; diff on join; needs `ManageGuild` to read invites; not exact when vanity URLs or Discovery are used |
| Introduction prompt | Asks newcomers a few questions and posts their intro | Custom / Tickets-style forms | M | Button opens a `modal`; post as `CV2` card in `#introductions` |

**Notes**
- Discord's native **Onboarding** (Server Settings > Onboarding) handles default channels, questions and role assignment. Bots should read those roles, not rebuild the flow, unless they add something (captcha, custom forms).
- Do not ping new members in a busy channel every join. Batch "welcome X, Y and Z" posts when joins are frequent.

---

## 3. Roles: self-roles, reaction roles and button roles

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Button roles | Click a button to toggle a role | Carl-bot, Sapphire, Arcane, Zira-style bots | S | Panel message with `btn` per role; `customId: "role:<roleId>"`; reply ephemeral "Added X" |
| Select-menu roles | Pick several roles from a dropdown (up to 25 options) | Carl-bot, Sapphire, YAGPDB | S | `sel` (string select with role IDs) or native **role select** (`RoleSelect`) limited by allow-list |
| Reaction roles (legacy) | React with an emoji to get a role | Carl-bot (made this famous), YAGPDB, Zira | M | `ev:MessageReactionAdd/Remove` (needs `GuildMessageReactions`, non-privileged) + partials for old messages. Buttons are now preferred: clearer, no emoji confusion, work for screen readers |
| Role modes | Unique (one of a group), verify-only (add never remove), limit N, required role | Carl-bot (unique/verify/limit modes) | M | Mode stored per panel; enforce in handler |
| Temporary roles | Role expires after N hours/days | Carl-bot, Dyno, Sapphire | M | Expiry table + `job` |
| Level/activity roles | Role at level 10, 20 | MEE6, Arcane, Amari | S | Hook into XP system ([[#4. Levelling and XP]]) |
| Linked Roles | Role granted from an external account (e.g. Steam hours, Patreon tier) | Patreon, game studios, custom | L | Discord **Linked Roles** (role connection metadata + OAuth2); members connect in the role settings UI |
| Sticky roles | Re-apply roles when someone leaves and rejoins (stops mute evasion) | Carl-bot, Sapphire, Wick | M | Store roles on `ev:GuildMemberRemove` **(P)**; restore on add |
| Role-all / mass role | Give or remove a role from many members | Carl-bot, Dyno | M | `job` with progress message; respect rate limits (one member edit at a time) |

---

## 4. Levelling and XP

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Message XP | Random XP per message with a cooldown (anti-spam) | MEE6 (popularised it), Arcane, Amari, Tatsu | M | `ev:MessageCreate` (no content needed if you only count messages; the event still arrives without MessageContent but content is empty) + per-user cooldown (e.g. 60 s) |
| Voice XP | XP for time in voice (not alone, not muted/deafened) | Arcane, Amari, Tatsu | M | `ev:VoiceStateUpdate` (non-privileged `GuildVoiceStates`); session timer; exclude AFK channel |
| Rank card | Image with avatar, level, progress bar, rank | MEE6, Arcane, Amari | M | Image render; customisable background/colour as premium |
| Leaderboard | Top members, paged | MEE6 (web leaderboard), Arcane, Amari | S | `/leaderboard` with `btn` pages; a public web page is a free growth loop |
| Level-up message | Announce in channel, DM, or a fixed channel; or silent | MEE6, Arcane | S | Template with `{user}` `{level}`; let admins pick channel or "off" |
| Role rewards | Roles at levels; stack or replace | MEE6, Arcane, Amari | S | Table `level -> role`; option to remove previous |
| XP multipliers | Boosters, certain roles or channels give 2× | Arcane, Amari, MEE6 | S | Multiplier rules; common premium feature |
| No-XP channels/roles | Exclude bot channels, spam channels | All of the above | S | Exclusion lists in config |
| XP import | Import levels from another bot when switching | Arcane (from MEE6 and others), Amari | M | Read the other bot's public leaderboard API or CSV upload; a strong switching hook |
| Weekly/monthly leaderboards | Resetting boards so newcomers can win | Amari (weekly), Statbot | M | Separate counters per period; `job` resets and posts winners |

**Watch:** XP from messages rewards spam. Use cooldowns, minimum message length (needs content) or ignore repeated messages. Many communities now prefer **activity** or **voice** XP over message counts.

---

## 5. Economy

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Currency + wallet/bank | Coins per user (global or per server) | Dank Memer, OwO, UnbelievaBoat, Mudae (kakera) | M | DB table; **global** economies drive cross-server retention, **per-server** economies let admins run their own shop |
| Earn commands with cooldowns | `/work`, `/beg`, `/fish`, `/hunt`, `/daily`, `/weekly` | Dank Memer, OwO, UnbelievaBoat | M | Cooldown table; show `<t:unix:R>` "ready in 3 hours" |
| Daily streaks | Reward grows with consecutive days; streak saver items | Dank Memer, OwO, Mudae | S | Store `last_claim`, `streak`; generous grace window (e.g. 36 h) |
| Shop and inventory | Buy items; items have effects | Dank Memer, UnbelievaBoat, OwO | L | Item catalogue table; inventory table; paged `CV2` shop with buy `btn`/`sel` |
| Server shop with role items | Admins sell roles/perks for server currency | UnbelievaBoat, Arcane | M | Admin `/shop add` via `modal`; purchase grants role |
| Gambling-style games | Coinflip, slots, blackjack with currency | Dank Memer, OwO, UnbelievaBoat | M | Server-side RNG; **never real money**; see age and gambling note below |
| Trading and market | Trade items/characters between users; auctions | Pokétwo (market, auctions), Mudae (trades), OwO | L | Two-sided confirm (both press Accept); escrow; anti-scam cooldown for new accounts |
| Seasonal resets / events | Limited-time items, wipes, battle passes | Dank Memer (events), Dyno (battle pass), Pokétwo (events) | L | Event config with start/end; announcement channel opt-in |
| Anti-alt and anti-macro | Stops farming with alts and autoclickers | Dank Memer, OwO (captcha checks), Pokétwo | M | Random captcha challenges, rate checks, account-age rules; ban appeals |

**Legal/policy watch:** loot boxes and gambling mechanics are regulated differently in the UK, US states and EU countries, and Discord's policies forbid real-money gambling and selling in-bot currency for cash in many forms (check the Developer Policy and Monetization Policy before selling currency). Read [[Monetisation Policy, Safety and Age Rules]] for the same issue on Roblox and keep virtual currency non-cashable.

---

## 6. Games and fun

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Collectible spawns | Random creature/card spawns in chat; first to guess catches it | Pokétwo, Mudae (rolls), OwO (hunt) | L | Spawn on message activity (needs message events, not content) or timer; catch via `/catch name` or a `btn` + `modal` guess |
| Gacha rolls with claims | Roll characters, claim with a reaction/button, build a harem/collection | Mudae | L | Roll pool, claim window (e.g. 30–45 s), per-user claim cooldown; rarity tiers |
| Pet/battle systems | Collect, level up, battle other users | OwO, Pokétwo (battles), Dyno battles | XL | Turn-based state machine; `btn` per move; timeout per turn |
| Trivia | Questions with buttons, scores, streaks | Trivia bots, MEE6 (minigames), Dank Memer | M | Question bank (licence!); `btn` answers; reveal after timer |
| Truth or dare / would you rather / NHIE | Prompts with "next" and rating buttons | Truth or Dare bot, Would You bot | S | Prompt bank with ratings (PG/PG-13/R); `btn` "Truth" "Dare" "Random"; age-gate R content to age-restricted channels |
| Akinator-style guessing | Bot asks yes/no questions to guess a character | Akinator (official app) | M | Third-party API or your own decision tree; `btn` Yes/No/Don't know/Probably |
| Word games | Wordle clones, counting, word chain | Counting bots, Wordle-style bots | S | Counting needs message content **(P)** unless done with `/count`; Wordle via `modal` guess + image grid |
| Tic-tac-toe, Connect 4, chess | Two-player board games | Various; Discord Activities for richer games | M | `btn` grid (up to 5×5 with classic rows; CV2 allows more layout) |
| Image fun | Meme templates, avatar effects | Dank Memer (image gen), Nekotina-style | M | Image processing; cache; rate limit |
| Activities (embedded games) | Full HTML5 game inside voice/text call | Discord Activities (Putt Party, Chess in the Park) | XL | Embedded App SDK; entry point command ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]) |

**Why these retain:** variable rewards, collections and social comparison ([[Core Loops, Progression and Rewards]], [[Player Motivation Models]]). Mudae and Pokétwo turn a busy channel into a shared event: everyone sees the spawn and races to claim it.

---

## 7. Tickets and support

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Ticket panel | Message with "Open ticket" button(s) or a select of categories | Ticket Tool, Tickets (tickets.bot), Helper.gg | M | Panel `btn`/`sel`; creates a **private thread** (cheap) or private channel (classic) |
| Pre-ticket forms | Ask questions before opening (order ID, issue type) | Tickets (forms), Ticket Tool | M | `modal` with up to 5 inputs; answers posted as the first message |
| Claim / assign | Staff claim a ticket; others see it is taken | Ticket Tool, Tickets | S | `btn` "Claim"; rename channel or edit panel |
| Close with reason + confirm | Close button, confirm, optional reason | Ticket Tool, Tickets | S | `btn` Close → ephemeral confirm `btn` → `modal` reason |
| Transcripts | HTML/text log of the ticket saved and sent to staff/user | Ticket Tool, Tickets | M | Fetch history on close, render HTML, upload; mind privacy and retention |
| Support hours / auto-replies | Panel says closed outside hours; FAQ auto-answers | Tickets (support hours) | M | Schedule per panel; timezone per server |
| Ticket limits and blacklist | Max open tickets per user; block abusers | Ticket Tool, Tickets | S | Count open tickets before creating |
| Feedback / rating | User rates support after close | Tickets (premium), Ticket Tool | S | DM or in-thread `btn` 1–5 stars |
| Tags / canned replies | Staff send saved answers | Tickets (tags), Ticket Tool | S | `/tag name` with autocomplete |
| Modmail | Users DM the bot; a staff thread opens | Modmail (open source), ModMail bots | L | DM listener (DMs are not privileged), thread per user in staff server; relay both ways |
| White-label | Server's own bot name/avatar | Tickets (white-label premium), Arcane | L | Customer supplies own bot token or you host a per-customer bot instance; security and hosting cost per customer |

---

## 8. Utilities

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Reminders | "Remind me in 2 h" for self or channel | Sesh, Apollo, Carl-bot, Reminder bots | S | `/remind` with time parsing ("in 2h", "tomorrow 9am"); store in DB; `job` |
| Polls | Multi-option votes with results | Simple Poll, Carl-bot; Discord native polls since 2024 | S | Prefer **native polls** for simple cases; bot polls add anonymity, weighted votes, role limits |
| Giveaways | Timed giveaway with entry button, requirements, reroll | GiveawayBot, Carl-bot, Sapphire, MEE6 | M | `btn` "Enter"; requirements (role, level, account age); `job` draws winner; `/reroll` |
| Custom commands | Admins define `/command` → response | Carl-bot (tags with scripting), YAGPDB (templates), MEE6, BotGhost | L | Guild-scoped slash commands created per server; or a single `/tag` with autocomplete (simpler, no command-limit issues) |
| Embed builder | Admins design rich messages in a web editor | Carl-bot, Sapphire, Discohook (webhook tool) | M | `dash` with live preview; send via bot or webhook |
| Sticky messages | Re-post a message at the bottom of a channel | Sticky bots, Carl-bot | S | On new message in channel: delete old sticky, repost (debounce) |
| Starboard | Popular messages (N ⭐) copied to a hall-of-fame channel | Carl-bot, Starboard bots | M | `ev:MessageReactionAdd` (non-privileged); copy as `CV2` card with jump link and media |
| Translation | Translate a message on request | Translation bots | S | `ctx` message command "Translate" (gets the message content without the intent) |
| Timezone tools | `/time @user`, convert times, `<t:…>` stamps | Timezone bots, Sesh | S | Store user timezone; output Discord timestamps which render in each viewer's local time |
| Social feeds | Post new YouTube videos, Twitch lives, Reddit posts, RSS | MEE6, YAGPDB, Pingcord, Carl-bot | M | Poll APIs or use WebSub/EventSub; dedupe; per-feed message template |
| Auto-publish | Auto-crosspost announcement channel messages | Many | S | `ev:MessageCreate` in announcement channels + `crosspost()` |
| Temporary voice channels | "Join to create" voice channels that vanish when empty | VoiceMaster, TempVoice | M | `ev:VoiceStateUpdate`; create channel, move member, delete when empty; owner controls via `btn` panel |
| Server backup | Save channels, roles and permissions; restore | Xenon | L | Snapshot structure (not messages); restore carefully with rate limits |

---

## 9. Logging and audit

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Message delete/edit logs | Shows deleted/edited content | Carl-bot, Dyno, Arcane, Sapphire | M | Cache messages on create **(P: MessageContent)**; `ev:MessageDelete/Update`; Discord does not send content of deleted messages you did not cache |
| Member logs | Joins, leaves, nickname and role changes | Carl-bot, Dyno, Arcane | S | **(P: GuildMembers)** events |
| Mod action logs | Bans, kicks, timeouts with moderator and reason | All mod bots | S | `ev:GuildAuditLogEntryCreate` (needs `GuildModeration` intent, non-privileged) catches actions done outside the bot too |
| Channel/role/permission logs | What changed, by whom, with a diff | Arcane (override diffs), Carl-bot | M | Audit log events; show `+ added` / `- removed` permissions in a code block (see Arcane teardown) |
| Voice logs | Join/leave/move | Carl-bot, Dyno | S | `ev:VoiceStateUpdate` |
| Log routing | Different log types to different channels; ignore channels | Carl-bot, Arcane | S | Config map `eventType -> channelId` |
| Webhook logging | Logs sent via a webhook to avoid bot rate limits | Carl-bot, Logger bots | M | Create a webhook per log channel; batch embeds (up to 10 per message) |

**Privacy:** message logs keep personal data. State retention in your privacy policy, delete on bot removal, and let admins turn logs off ([[GDPR and Data Protection for Small Apps]]).

---

## 10. Music and media

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Music playback | Queue, skip, loop, volume | Jockie Music, (formerly Rythm, Groovy), Hydra-style bots | XL | Voice connection + audio node (Lavalink). **Legal risk:** Rythm and Groovy were shut down in 2021 after Google/YouTube cease-and-desist letters. Stream only licensed or user-owned sources |
| Multiple instances | Several music bots in one server so channels don't fight | Jockie Music (Jockie Music 1–3) | L | Separate bot users sharing one backend; premium unlock |
| Now-playing panel | Live embed with buttons (pause, skip, loop) | Jockie, most music bots | M | Edit one message with `btn` row; throttle edits |
| Soundboard / TTS | Play clips or text-to-speech in voice | TTS bots; Discord native soundboard | M | Discord's native soundboard reduced demand; TTS needs a licensed voice engine |
| Watch-together / listen-together | Synchronised media in voice | Discord Activities (Watch Together), relaunched Rythm as a licensed listening app | XL | Activities SDK; licensing deals |

**Advice:** treat "music bot" as a legal and licensing business, not a weekend project. Pick something else unless you have licensed content.

---

## 11. AI features

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Image generation | Prompt → images, with upscale/variation buttons | Midjourney (the defining example), many clones | XL (own model) / M (API) | `/imagine prompt`; defer reply; post result with `btn` U1–U4/V1–V4 style follow-ups; NSFW filters |
| Chat assistant | Answers questions in a channel or thread | Many GPT/Claude bots | M | `/ask` or mention; thread per conversation; streaming via message edits (throttled); see [[Claude API from TypeScript]] |
| Server knowledge bot | Answers from the server's FAQ/docs | Support-focused AI bots | L | RAG over admin-supplied docs; cite sources; "I don't know" fallback |
| Summarise channel/thread | "What did I miss?" summaries | Summary bots | M | `ctx` or `/summarise`; needs message content **(P)** for history reads; opt-in per server |
| AI moderation assist | Flags toxic messages for human review | Security bots with AI filters | L | Classifier on messages **(P)**; flag, don't auto-ban; appeal path |
| Translation | Translate messages | Translation bots | S | `ctx` message command (no intent needed) |

**What users hate here:** surprise data use (messages sent to an AI provider without notice), confident wrong answers, and slow replies with no "thinking…" state. See [[AI Feature Ideas Users Love and Hate]], [[UX Patterns for AI Features]] and [[Privacy, Safety and Prompt Injection Defences]] (prompt injection from other users' messages is a real risk in shared channels).

---

## 12. Events and scheduling

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Event posts with RSVP | Event card with Accept/Decline/Tentative buttons and attendee lists | Apollo, Sesh, Raid-Helper | M | `CV2` container; `btn` per response; edit message with counts |
| Role slots / signups | "Tank 1/2, Healer 2/4, DPS 1/14"; waitlist when full | Apollo, Raid-Helper | L | Slot config per template; waitlist auto-promotes |
| Recurring events | Weekly, monthly ("first Tuesday") | Apollo, Sesh | M | RRULE-style recurrence; create next occurrence after the current ends |
| Reminders before start | Ping attendees N minutes before; opt-out | Apollo, Sesh | M | `job`; ping only those who RSVP'd yes |
| Timezone-correct times | Each user sees times in their own zone | Apollo, Sesh | S | Use Discord timestamps `<t:UNIX:F>` and `<t:UNIX:R>`; no timezone maths in messages |
| Calendar sync | Google/Outlook/iCal export or import | Sesh, Apollo | M | iCal feed URL per server; OAuth for Google Calendar |
| Native scheduled events | Create Discord's own event (shows in the server header) | Sesh, Apollo | S | REST `guild-scheduled-events`; `ev:GuildScheduledEventUserAdd` (non-privileged `GuildScheduledEvents`) |
| Event templates and drafts | Save presets; draft before publishing | Apollo (presets, drafts) | M | `dash` + templates table |
| Restricted signups | Only certain roles can take certain slots | Apollo (role-locked slots) | S | Check member roles in the button handler |

---

## 13. Stats and analytics

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Message and voice activity charts | Messages per day, active hours, top channels/members | Statbot, ServerStats-style bots | L | Count events (no content needed); time-series DB; web charts |
| Member growth | Joins/leaves over time, retention of new members | Statbot | M | **(P: GuildMembers)** events or periodic member counts |
| Stat channels ("statdocks") | Voice channel names show live numbers (members, online, time) | Statbot, Arcane | S | `job` renames channels; slow updates (rate limit) |
| Stat roles | Roles for "top 10 chatters this week", "joined 1 year ago" | Statbot (StatRoles), Amari | M | Rule engine with match ANY/ALL conditions |
| Exports | CSV/JSON export of server stats | Statbot (premium) | S | Paid feature; strip personal data where possible |
| Presence stats | Online/idle/DND counts, game activity | Statbot | M | **(P: GuildPresences)**; heavy event volume; avoid unless essential |

---

## 14. Community and social

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Suggestions | Members submit ideas; up/down votes; staff approve/deny with reason | Sapphire, Carl-bot, Suggester | M | `modal` to submit; `CV2` card with vote `btn`s; forum channel alternative |
| Birthdays | Users set birthday; bot announces and gives a role for the day | Birthday bots, Sapphire, Arcane | S | `/birthday set` (no year needed); timezone-aware `job` |
| Confessions / anonymous posts | Anonymous messages with staff-visible logs | Confession bots | S | `modal`; post anonymously; keep a private log for moderation; abuse risk |
| Profiles and reputation | `/profile` card, `+rep` | Tatsu, Arcane | M | Image card; rep cooldowns |
| Counting / chain channels | Community counts up together | Counting bots | S | Needs message content **(P)**; or button-based variant |
| Marriage, hugs, actions | Social roleplay commands with GIFs | Nekotina, OwO, Mudae | S | GIF licence; NSFW-free by default |
| Partnerships / bump | Server advertising networks | Disboard (bump) | M | Directory site + `/bump` cooldown |
| Cross-server chat | Linked channels between servers | Global chat bots | L | High moderation risk; strong filters; opt-in |

---

## 15. Server setup and administration

| Feature | What it does | Done well by | Effort | Build with |
|---|---|---|---|---|
| Setup wizard | Guided first-run in Discord or on the web | Wick (wizard), Sapphire, Ticket Tool, Apollo | M | Ephemeral multi-step `CV2` with `sel`/`btn`; save progress per step |
| Web dashboard | Settings with live previews, per-module toggles | MEE6, Carl-bot, Dyno, Sapphire, Arcane, Wick | L–XL | OAuth2 login (`identify guilds`), check user has Manage Server on the guild, server-side permission re-check |
| Module toggles | Turn whole features on/off | Dyno, MEE6, Wick | S | `modules` table per guild; hide commands per guild using command permissions |
| Command permissions | Restrict commands to roles/channels | Dyno, Carl-bot | S | Discord's native **Integrations > command permissions** (admins set it in Server Settings); bots should respect, not reinvent |
| Templates / presets | One-click "gaming server" channel/role setup | Server template bots, Sapphire presets | M | Native server templates exist; bots add role/permission presets |
| Config import/export | Copy settings to another server | Carl-bot, Sapphire | S | JSON export; validate on import |
| Per-server branding | Custom bot nickname, avatar, banner and bio per server | Discord feature since 2025 (from memory), Arcane, Tickets white-label | S–L | Discord now lets apps set per-guild profile (**unverified** exact API); else white-label bot |
| Status page and incidents | Public uptime page, `/status` | Dyno, MEE6, Carl-bot | S | Hosted status page; post incidents in support server |

---

## Starter feature packs by bot type

Use these as v1 scopes. Everything in "v1" should work with only the `Guilds` intent unless marked.

### Moderation and security bot
- **v1 (L):** ban/kick/timeout/warn with reasons and DMs; case system with `/history`; temp actions with a job; purge; lockdown/unlock; mod logs via audit-log events; report-message context command; native AutoMod rule presets via API; dashboard or `/setup` wizard.
- **v2:** anti-raid on joins **(P: GuildMembers)**; account-age quarantine; appeals; sticky roles; phishing link list.
- **Differentiator ideas:** shared ban list across a network of servers (with consent); "explain this action" button on every log entry.
- **Copy from:** Wick (wizard, panic mode), Sapphire (free generous core), Carl-bot (cases, logs).

### Community / engagement bot
- **v1 (M–L):** welcome message + card **(P: GuildMembers)**; button and select roles; levelling with voice XP and role rewards; leaderboard (web page too); giveaways; birthdays; suggestions with voting.
- **v2:** XP import from other bots; weekly leaderboards; profile cards; server shop with server currency.
- **Copy from:** MEE6 (levels + leaderboard page), Arcane (XP import, welcomer), Carl-bot (roles).

### Tickets / support bot
- **v1 (M):** panel with categories; forms via modal; private thread per ticket; claim/close with confirm; transcripts; ticket limits.
- **v2:** support hours; tags/canned replies; feedback ratings; staff stats; web transcript viewer.
- **Copy from:** Tickets (forms, select panels, support hours), Ticket Tool (dashboard panels, error-code docs).

### Economy / collectible game bot
- **v1 (L):** global currency; `/daily` with streak; one earn command per play style; shop + inventory; one collectible loop (spawn and catch, or roll and claim); profile; leaderboard.
- **v2:** trading with two-sided confirm; events with limited items; achievements; anti-macro checks.
- **Copy from:** Pokétwo (spawn/catch, market), Mudae (rolls, claims, kakera), Dank Memer (commands as content, seasonal events), OwO (hunt/battle loop).

### Events / scheduling bot
- **v1 (M):** `/event create` (modal), RSVP buttons, attendee list, Discord timestamps, reminders, native scheduled event mirror.
- **v2:** role slots and waitlist, recurring events, templates, calendar sync, web dashboard calendar.
- **Copy from:** Apollo, Sesh.

### Utility / single-purpose bot
- **v1 (S–M):** one job done perfectly (reminders, translation, timezones, social feed). User-installable (`integration_types` user install) so people carry it everywhere.
- **Copy from:** small bots on the App Directory with high ratings; Discord's own sample apps.

### AI assistant bot
- **v1 (M):** `/ask` with deferred reply and a thread per conversation; per-server opt-in; daily usage caps; clear disclosure of the AI provider; report-answer button.
- **v2:** server knowledge base (RAG); summaries (needs content, opt-in); image generation with filters.
- **Copy from:** Midjourney (buttons on results as the next step), Clyde's shutdown is the cautionary tale (Discord's own AI bot was retired in 2023, from memory).

---

## What users hate (and what to do instead)

| Users hate | Seen in | Do instead |
|---|---|---|
| **Paywalled basics** (e.g. limiting reaction roles or welcome messages to premium) | Common complaint about MEE6's pricing; competitors market "free forever" against it | Keep the core job free; charge for scale, customisation, convenience ([[Free vs Pro Feature Splits]]) |
| **Upsell spam** in every reply ("Upgrade to premium!") | Many bots | One quiet premium button where a limit is hit; never in public messages |
| **Pings and DMs nobody asked for** (vote reminders, level-up pings, welcome DMs) | Economy bots, level bots | Off by default or opt-in; level-ups silent or in one channel |
| **Administrator permission on invite** | Many bots request `Administrator` | Ask for the minimum; explain each permission; offer a reduced-permission invite |
| **"The application did not respond"** | Bots that do work before replying | Defer immediately; reply ephemeral errors ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]) |
| **Confusing setup** (20 commands before it works) | Older generalist bots | Defaults that work on install; a one-screen wizard; a dashboard with previews |
| **Prefix commands that clash** (`!help` answered by 4 bots) | Legacy bots | Slash commands only; Discord routes them to the right app |
| **Command spam in public channels** | Economy and game bots | Ephemeral replies for personal info (balance, inventory); a games channel recommendation |
| **Data grabs** (presence tracking, message logging, DM scraping) | Some stats/AI bots | Request only needed intents; publish a privacy policy; delete data on removal |
| **Downtime with no word** | Any bot | Status page; support server announcements; graceful "bot is restarting" responses |
| **Economy wipes and nerfs without notice** | Economy bots after inflation | Announce in advance; give compensation items; keep a changelog |
| **Lost data after "rebrand" or shutdown** | Bots that close suddenly | Export tools; give 30+ days notice; open-source or hand over if possible |
| **Pay-to-win in shared games** | Economy bots selling currency | Cosmetics and convenience, not power; follow Discord monetization policy ([[Discord Bot Monetisation and Growth]]) |
| **Bots that join and immediately post** | Many | Post one setup message to the inviter (ephemeral or DM), not to `#general` |

---

## Worked example: scoping "Hearth", a community bot v1

Goal: a free community bot for small-to-medium gaming servers that beats generalists on setup speed.

1. **Lane:** community engagement (not moderation). Moderation stays with native AutoMod.
2. **Intents:** `Guilds`, `GuildVoiceStates`, `GuildMessages` (message events without content to count activity), `GuildMembers` **(P)** for welcomes. Under 10,000 users the portal toggle is enough; plan the review before that ([[Discord Bots Build Guide]]).
3. **v1 features (about 3 weeks):**
   - `/setup` wizard (ephemeral, 4 steps): welcome channel, level-up channel, roles panel, done. Each step has a "Skip" button.
   - Welcome card with three free backgrounds; custom upload is premium.
   - Levelling: message activity (60 s cooldown, no content) + voice minutes; role rewards; `/rank` card; public web leaderboard.
   - Button roles with "unique" mode.
   - Giveaways with role requirement.
4. **v1 data model:** `guild_config`, `member_xp(guild, user, xp, voice_seconds, last_msg_at)`, `level_roles`, `role_panels`, `giveaways`. SQLite on a volume first, Postgres later ([[Databases SQL Engines and NoSQL]]).
5. **What not to build in v1:** music, economy, AI, moderation. Each is its own product.
6. **Premium (later):** custom welcome/rank backgrounds, XP multipliers, more than 3 role panels, weekly leaderboards ([[Discord Bot Monetisation and Growth]]).
7. **Success metrics:** % of installs that finish `/setup` (target > 60%), servers still active after 30 days, removals in first 24 h ([[Measuring Retention for Desktop Utilities]] has the same retention maths).

---

## FAQ

**Should a new bot be a generalist like MEE6 or Carl-bot?**
No. Generalists have years of features and brand trust. Win one lane, then add adjacent features your users ask for in your support server.

**Which features need privileged intents?**
Anything that reads message text (prefix commands, word filters, message logs with content, summaries, counting) needs Message Content. Welcomes, goodbyes, auto-roles, sticky roles and join-based anti-raid need Server Members. Online counts and activity stats need Presence. Slash commands, buttons, selects, modals, context-menu commands, reactions, voice states and audit-log events do not.

**Native AutoMod exists. Is a moderation bot still worth building?**
Yes, if it adds cases, escalation, appeals, cross-server intelligence or better logs. Configure native AutoMod rules from your bot instead of re-implementing filtering in message events.

**Buttons or reactions for self-roles?**
Buttons or selects. They show a clear label, give an ephemeral confirmation, need no reaction intent or partials, and work better with screen readers.

**How many features should v1 have?**
Enough to replace one existing bot for one job, with a setup under two minutes. Usually 4–6 features.

**Is a music bot a good first project?**
As a private learning project, yes. As a public bot, no: licensing risk (Rythm and Groovy shut down in 2021 after cease-and-desist letters) and high hosting cost.

**Do I need a web dashboard?**
Not for v1 if `/setup` and a few config commands cover it. Add a dashboard when config has more than about 10 settings or needs previews (embeds, welcome cards).

---

## Pitfalls
- **Copying every MEE6 feature.** Pick a lane. Breadth without depth loses to the incumbents.
- **Designing around message content.** Prefix commands and content-based features hit the privileged-intent review. Third-party reports in 2026 say Discord is pushing bots off message (prefix) commands entirely (see Unverified).
- **In-memory timers** for temp bans, reminders and giveaways. Store due times in the DB and sweep with a job ([[Background Jobs and Queues]]).
- **Ignoring role hierarchy** and then failing silently. Always explain "my role must be above X".
- **Channel renames every minute** for stat channels. They are rate limited; update every 10 minutes or slower.
- **Public replies for private data.** Balances, warnings and settings go ephemeral.
- **No limits.** Cap panels, tracked feeds, custom commands per server; otherwise one server can cost you hours of API time.
- **Global economies without anti-alt checks** get farmed within days.

## Checklist
- [ ] One lane chosen, with one sentence on why the bot beats the incumbent
- [ ] Every feature mapped to a primitive; privileged intents listed with a reason each
- [ ] Defaults work immediately after install; setup wizard under 2 minutes
- [ ] Personal data replies are ephemeral; public posts are opt-in
- [ ] All timers persisted; jobs restart safely
- [ ] Limits per server documented (and lifted by premium where sensible)
- [ ] Privacy policy lists what each feature stores and for how long

## Quick reference: intent per feature family

| Feature family | Intent(s) | Privileged? |
|---|---|---|
| Slash commands, buttons, selects, modals, context menus | `Guilds` | No |
| Reaction roles, starboard | `GuildMessageReactions` | No |
| Voice XP, temp voice, voice logs | `GuildVoiceStates` | No |
| Mod logs from audit log | `GuildModeration` | No |
| AutoMod action logs | `AutoModerationExecution` | No |
| Scheduled event RSVPs | `GuildScheduledEvents` | No |
| Welcome, goodbye, auto-role, sticky roles, join anti-raid | `GuildMembers` | **Yes** |
| Message XP by count | `GuildMessages` | No (content empty) |
| Word filters, prefix commands, message logs with content, counting | `GuildMessages` + `MessageContent` | **Yes** |
| Online counts, activity stats | `GuildPresences` | **Yes** |

---

## Unverified / changes fast
- **Prefix (message) commands:** Arcane's changelog (2026-11-03) says Discord required it to stop answering message commands from 2026-12-01 and that this "applies to every bot". No Discord page confirming a platform-wide ban was found on 2026-11-30; it may reflect Arcane's Message Content review outcome. Check Discord's developer changelog.
- **Bot prices** quoted by competitors (MEE6 about $11.95/server/month, Carl-bot about $7.99/month, Dyno from about $4.99/month) come from a competitor's 2026 blog, not official pages.
- **Per-server bot profile** (nickname/avatar/banner per guild for apps): exact API and availability not checked.
- **Channel rename rate limit** (about 2 per 10 minutes per channel) is from memory.
- Clyde (Discord's AI bot) retirement date is from memory.
- Feature lists of named bots change often; confirm on each bot's docs before citing.

## Real-world references
- Carl-bot docs (reaction roles, logging, tags): https://docs.carl.gg/
- Dyno docs (modules, battle pass, premium): https://docs.dyno.gg/
- YAGPDB (open-source, custom command templates): https://yagpdb.xyz/ and https://github.com/botlabs-gg/yagpdb
- Ticket Tool docs: https://docs.tickettool.xyz/ · Tickets: https://tickets.bot/
- Apollo: https://apollo.fyi/ · Sesh: https://sesh.fyi/
- Pokétwo docs: https://docs.poketwo.net/ · Statbot docs: https://docs.statbot.net/
- Arcane docs: https://docs.arcane.bot/ · Wick docs: https://docs.wickbot.com/
- Modmail (open source): https://github.com/modmail-dev/modmail
- [[Discord Bot Teardowns - What the Top Bots Do Right]] for screenshots and deeper analysis.

## Sources
- https://docs.discord.com/developers/interactions/application-commands — command types, limits (100 chat-input, 15 user, 15 message commands), contexts (checked 2026-11).
- https://docs.discord.com/developers/components/reference — component types usable in messages and modals (checked 2026-11).
- https://docs.discord.com/developers/gateway/you-might-not-need-a-privileged-intent — alternatives to privileged intents (checked 2026-11 via search).
- https://discord.com/blog/updated-requirements-to-how-apps-access-data-in-servers — 10,000-user intent review (checked 2026-11).
- https://docs.arcane.bot/changelogs/11-3-2026/ — message-command deprecation claim (third party, checked 2026-11-30).
- https://www.pcgamer.com/software/platforms/killed-by-google-in-2021-discords-most-popular-music-bot-is-back-from-the-dead — Rythm shutdown 2021-09-15 and relaunch as a licensed app (checked 2026-11 via search).
- https://peakbot.pro/blog/why-is-mee6-so-expensive-2026 — competitor's price comparison (unverified, checked 2026-11).
- Bot websites and docs listed under Real-world references (checked 2026-11-30).

## Related
- [[Discord Bots Build Guide]] · [[Template - Discord Bot]]
- [[Discord Bot Teardowns - What the Top Bots Do Right]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Discord Bot Monetisation and Growth]]
- [[Feature Ideas Bank]] · [[UI Patterns That Keep Users]] · [[Core Loops, Progression and Rewards]] · [[Retention Mechanics That Work]]
- [[Community and Moderation Psychology]] · [[Admin, Moderation and Reporting Tools]]
- [[AI Feature Ideas Users Love and Hate]] · [[GDPR and Data Protection for Small Apps]]
- Full builds of these feature families: [[Discord Economy, Shop and Minigames System Build]] · [[Discord Levelling, XP and Leaderboards Build]] · [[Discord Ticket and Support System Build]] · [[Discord AI Bots - LLM Chat, Memory, Moderation and Cost Control]] · [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]] · [[discord.py Full Build Walkthrough - Moderation, Verification and Anti-Raid Bot]]
- [[App Types Playbook MOC]]
