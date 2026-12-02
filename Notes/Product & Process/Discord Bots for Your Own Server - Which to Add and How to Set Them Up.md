---
created: 2026-12-02
updated: 2026-12-02
tags: [discord, community, bots, moderation, security]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "Which bots a Discord community actually needs in 2026 and how to add them safely: native features vs bots, categories (logging, tickets, welcome/verification, levels, forms, scheduling, RSS/YouTube/TikTok feeds, reaction roles), least-privilege permissions and role placement, per-command permissions, risks (over-permissioned bots, compromised bots, token and QR scams) and when to build your own."
use-when: ["deciding whether a server needs a bot or a native Discord feature", "adding a moderation, logging, ticket, feed or levels bot safely", "choosing permissions and role position for a bot", "auditing bots on an existing server", "deciding to build a custom bot instead"]
stack: [discord, community, bots]
level: beginner
verified: 2026-12-02
---

# Discord Bots for Your Own Server - Which to Add and How to Set Them Up

> [!summary] TL;DR
> - **Native first.** Discord now covers onboarding and role picking, rules screening, AutoMod, raid protection, timeouts, scheduled events, forums, polls, linked roles and the audit log. Add a bot only for gaps: **logging, tickets, feeds, forms, levels, backups**.
> - **Most servers need 2–4 bots**: one multipurpose/moderation-logging bot, one ticket bot, one feed bot, optionally one for levels or forms. More bots = more attack surface.
> - **Least privilege:** untick **Administrator** on the invite screen, grant only what the bot uses, place the bot's role **just above** the roles it must assign, and restrict its slash commands per role in **Server Settings → Integrations**.
> - **Biggest risks:** an over-permissioned bot whose owner or token gets compromised, fake "verification" bots that steal accounts via QR codes or OAuth, and webhooks left in channels. Review integrations monthly.
> - **Build your own** when you need product-specific features (account linking, game data, custom workflows) — use the vault's bot build notes.

## Use this note when
- The server is set up ([[Discord Server Setup - Channels, Categories, Roles and Permissions]]) and something native doesn't cover a need.
- You're about to click "Authorize" on a bot invite and want to know which permissions to keep.
- You inherited a server with ten bots and don't know what they do.

Not this note: building a bot → [[Discord Bots Build Guide]] and [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

---

## 1. Native feature or bot?

| Need | Native Discord feature (2026) | Bot needed? |
|---|---|---|
| Role picker / interest roles | **Onboarding** questions + Channels & Roles | No (reaction-role bots are legacy) |
| Rules acceptance | **Rules Screening** | No |
| Captcha / verification gate | Verification levels; **CAPTCHA for suspicious joins** during raids | Only for special checks (e.g. linking a game account) |
| Word, spam and mention filters | **AutoMod** (6 keyword rules + presets + spam + mention spam + profile names) | Only for link/phishing databases or image scanning beyond Discord's |
| Raid response | Raid Protection, Activity Alerts, Pause Invites / DMs | Optional |
| Mute | **Timeout** (up to 28 days) | No |
| Warnings with history | — | **Yes** (moderation bot) |
| Message edit/delete logs, join/leave logs | Audit Log shows mod actions, **not** message content | **Yes** (logging bot) |
| Private support conversations | Private threads (members can't open one with staff easily) | **Yes** (ticket bot) |
| Events | **Scheduled Events** with RSVP ("Interested") | Only for recurring schedules/reminders in many time zones |
| Polls | **Native polls** in text channels | No |
| Forms / applications | Forum post guidelines; native modals only for apps | **Yes** (forms/application bot) for staff applications |
| New video / stream / RSS / changelog posts | Announcement channel **Follow** (from other Discord servers only); webhooks | **Yes** (feed bot) or a webhook from your own CI |
| Levels / XP | — | Optional (bot) |
| Linked accounts (GitHub, YouTube, Steam…) | **Linked Roles** with supported connections | Bot only for unsupported services |
| Backups of structure | **Server Template** (structure only) | Optional backup bot for messages/settings |
| Paid tiers | Server Subscriptions (where available) | Patreon/Ko-fi bots if not |

## 2. Recommended bot categories

Names below are long-running public bots as examples, not endorsements. Features, pricing and ownership change; check each bot's site, App Directory listing, privacy policy and recent reviews before adding. Prefer bots listed in Discord's **App Directory** with a verified badge.

| Category | What it should do | Examples (verify current status) | Permissions it typically needs |
|---|---|---|---|
| Multipurpose moderation + logging | Warn/history, case numbers, message edit/delete logs, join/leave logs, auto-roles | Carl-bot, Dyno, Sapphire | View Channels, Send Messages, Embed Links, Read Message History, Moderate Members, Kick, Ban, Manage Messages, Manage Roles (only if auto-roles), View Audit Log |
| Security / anti-raid / anti-nuke | Detects mass bans/channel deletions by compromised staff; quarantines | Wick, Beemo, Security-focused bots | Often asks for Administrator — **think hard**; prefer native protections + 2FA first |
| Tickets | Button → private channel or thread with staff; transcripts | Ticket Tool, Tickets (tickets.bot) | Manage Channels (in one category only), Manage Threads, View, Send, Attach Files, Read History |
| Welcome images / messages | Image welcome card, DM welcome | Many multipurpose bots | Send Messages, Attach Files in `#welcome` only |
| Levels / XP | Message/voice XP, rank cards, role rewards | Arcane, MEE6, Carl-bot | Send, Embed, Manage Roles (reward roles only) |
| Forms / applications | Staff applications, event sign-ups, appeals | Appy, forms features in multipurpose bots | Send, Embed, Manage Roles (optional) |
| Scheduling / reminders | Recurring events, time-zone conversions, reminders | Sesh, Apollo | Create Events (required for bots since 2026-02-23), Send, Embed |
| Feeds (RSS, YouTube, Twitch, TikTok, Reddit, GitHub) | Post new items into a channel | MonitoRSS (RSS), Pingcord / social-notification bots, GitHub's own webhook | Send, Embed, (Manage Webhooks if it posts via webhooks) |
| Reaction / button roles | Self-assign roles outside onboarding | Carl-bot, Zira | Manage Roles (place below staff) |
| Backup | Save/restore channels, roles, settings | Xenon | Administrator for restore — **add only when restoring, remove after** |
| Starboard / highlights | Repost popular messages | Carl-bot, dedicated starboard bots | Send, Embed, Read History |
| Music / activities | Prefer native **Activities** (Watch Together etc.) | — | Music bots face licensing limits — see [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]] |

Feeds for TikTok: TikTok's API access is restricted; many "TikTok notifier" bots scrape and break often — **unverified** reliability in 2026. A dependable alternative: post TikToks manually or via an automation service with an official integration.

Webhooks from your own systems are often the cleanest feed: your CI or release script posts to a channel webhook (Edit Channel → Integrations → Webhooks → New Webhook → Copy URL). Treat the webhook URL like a password; anyone with it can post as the webhook.

## 3. Adding a bot safely (click by click)

1. **Check the bot:** App Directory listing (Server Settings → **App Directory** or discord.com/application-directory), website, privacy policy, support server, age of the bot, recent reviews, whether it's verified.
2. Open the official invite link (from the bot's site or App Directory only). The authorization screen shows: the **server** to add it to, **permissions** requested, and **scopes**.
3. **Untick** permissions you don't need — especially **Administrator**, Manage Server, Manage Webhooks, Mention @everyone. A bot works with fewer permissions; features needing them will just fail (and say so).
4. Click **Authorize**; complete Discord's own CAPTCHA if shown (a person does this; an AI assistant shouldn't solve CAPTCHAs).
5. **Server Settings → Roles:** drag the bot's managed role to **just above** the highest role it must assign or moderate, and **below** Moderator/Admin.
6. **Server Settings → Integrations → (bot) → Command permissions:** restrict moderation commands (`/ban`, `/warn`, `/purge`, `/config`) to Moderator/Admin roles; restrict channels where commands work; disable commands you won't use.
7. Channel-level: deny the bot's role View Channel in categories it doesn't need (e.g. staff chat).
8. Configure on the bot's dashboard (log in with Discord OAuth — check the URL is the bot's real domain).
9. **Test** with a non-staff account: can members misuse any command? Can the bot see staff channels it shouldn't?
10. Record it in `#mod-handbook`: bot, purpose, owner, permissions, date added, who configured it.

### Scopes you will see
| Scope | Meaning | Red flag? |
|---|---|---|
| `bot` | Adds a bot user to the server | Normal |
| `applications.commands` | Adds slash commands | Normal |
| `identify` | Reads your username/avatar (dashboard login) | Normal |
| `guilds` | Lists servers you're in (dashboard login) | Normal for dashboards |
| `email` | Your email | Ask why |
| `guilds.join` | **Can add you to servers** | Red flag unless clearly explained |
| `messages.read`, `dm_channels.read`, `rpc` | Read messages / DMs / control client | Red flag for public bots |

## 4. Least-privilege permission sets (copy)

| Bot role | Grant | Never grant |
|---|---|---|
| Logger | View Channels, Read Message History, Send Messages + Embed Links in log channels only, View Audit Log | Administrator, Manage anything |
| Moderation | View, Send, Embed, Read History, Moderate Members, Kick, Ban, Manage Messages | Administrator, Manage Server, Manage Webhooks |
| Tickets | Manage Channels **via overwrite on the TICKETS category only**, Manage Threads, View, Send, Attach Files, Read History | Server-wide Manage Channels, Manage Roles |
| Feed | View + Send + Embed in the feed channel only | Everything else |
| Levels / roles | Send, Embed, Manage Roles (and role placed below staff) | Administrator |
| Scheduling | Create Events, View, Send, Embed | Manage Server |
| Backup (temporary) | Administrator during a restore only | Keeping it afterwards |

Discord's "Permissions on Discord" article: bots with Administrator "can cause severe damage quickly"; grant it only to bots and teams you fully trust, and consider whether a role with every other permission is enough.

## 5. Security risks and how to prevent them

| Risk | What happens | Prevention |
|---|---|---|
| Over-permissioned bot | A bug, a malicious update or a stolen token lets the bot delete channels, ban everyone or ping @everyone with scams | Least privilege; role placement; 2FA for moderation (bots aren't affected by 2FA but humans controlling them via commands are) |
| Bot ownership changes | A popular bot is sold to someone who adds tracking or spam | Watch announcements; review bots monthly; remove unused ones |
| Fake verification bots | "Verify by scanning this QR code" → the QR is a **Discord login** → account taken over | Rules + staff training: Discord never asks to scan a QR code to verify; ban such bots |
| OAuth phishing | Link to "authorize" an app with `guilds.join` or other scopes, or a fake dashboard login | Only use links from the bot's official site; check the domain |
| Token stealers | Malware (often "game cheats", "Nitro generators", fake game downloads) steals a user's Discord token; their account then spams your server | AutoMod scam lists; members' 2FA; don't allow executables in public channels |
| Webhook leaks | A webhook URL posted in a public repo or screenshot lets anyone post | Rotate (delete and recreate) webhooks; keep URLs in secrets |
| Compromised staff using a mod bot | Mass bans via bot commands (2FA doesn't cover bot commands) | Restrict destructive commands to Admin; use bots with "max actions per minute" limits; Audit Log alerts |
| Data collection | Bots storing message content | Read privacy policies; prefer bots that state retention periods; tell members which bots log |
| Prune abuse | A bot with Manage Server + Kick prunes members | Since 2026-08-27 servers can enable **PRUNE_REQUIRES_ADMIN** so pruning requires Administrator (Discord change log) |

Discord's 2026 change log also added endpoints that let apps check a member's or role's effective permissions in a channel (2026-10-30) — good bots use these to explain why a command failed.

### Monthly bot audit (15 minutes)
- [ ] Server Settings → Integrations: list every bot and webhook. Remove anything unused or unknown.
- [ ] Each bot's role: permissions still minimal? Position still correct?
- [ ] Command permissions still restricted?
- [ ] Any bot changed owner, name or privacy policy?
- [ ] Audit Log: any bot actions you didn't expect?

## 6. Setting up the common ones (generic recipes)

### Logging bot
1. Create `#mod-log` (actions) and `#message-log` (edits/deletes) in STAFF; deny `@everyone` view.
2. Invite with: View Channels, Read Message History, Send Messages, Embed Links, View Audit Log.
3. In its dashboard: enable message edit/delete, member join/leave, role changes, nickname changes, channel changes; ignore bot messages and staff channels.
4. Tell members in `#rules`: "Moderation bots log edited and deleted messages."

### Ticket bot
1. Create category `TICKETS` (private: staff only). Give the bot's role **Manage Channels + View + Send** as an overwrite on that category only.
2. Create `#open-a-ticket` (read-only for members) and let the bot post a panel with buttons: "Support", "Report a member", "Appeal".
3. Configure: one open ticket per user, staff role ping, transcript to `#ticket-logs`, auto-close after 48 h of no reply.
4. Write canned first replies (what info to include).

### Feed bot (YouTube/RSS/GitHub)
1. Create `#new-uploads` / `#releases` (announcement type so other servers can follow).
2. Invite with Send + Embed only for that channel.
3. Add the feed URL; set the message template: `New: {title} {link}` — optional role ping `Uploads ping`.
4. For GitHub: repository Settings → Webhooks → add the Discord webhook URL with `/github` appended and choose Releases events (GitHub-compatible endpoint; **unverified** whether still supported unchanged in 2026 — test once).

### Levels bot (only if it fits the culture)
- XP from messages with a cooldown (e.g. 60 s), no XP in `#off-topic`/bot channels, voice XP off unless voice is central.
- Rewards: cosmetic roles and colours, not permissions or private help channels.
- Turn off level-up messages in public chat or send them to `#bot-spam`.

## 7. When to build your own bot

Build when you need:
- Product data: license checks, game stats, account linking (beyond Linked Roles).
- Custom workflows: feedback forum → issue tracker sync, release posts from CI, onboarding role → CRM tag.
- Fewer third-party bots: one first-party bot replacing three that each want broad permissions.

Read in this order: [[Discord Bots Build Guide]] → [[Template - Discord Bot]] (TypeScript) or [[Template - discord.py Bot]] → [[Discord Bot Security, Permissions and Abuse Prevention]] → [[Discord Ticket and Support System Build]] / [[Discord Levelling, XP and Leaderboards Build]] → [[Testing Discord Bots]]. For a moderation and anti-raid bot: [[discord.py Full Build Walkthrough - Moderation, Verification and Anti-Raid Bot]].

What a bot (yours or anyone's) **can't** do, per Discord's 2026 docs:
- **Create a server for you.** The "Create Guild" endpoint is no longer in Discord's API docs (checked 2026-12-02) and libraries such as Pycord removed `create_guild` citing restrictions. A person creates the server in the app.
- Enable 2FA-for-moderation, delete the server or transfer ownership — owner-only actions.
- Turn Community on without **Administrator** (the API requires it for the COMMUNITY feature).
- Read message content without the privileged **Message Content** intent (App Verification is needed past 100 servers, and privileged intents get a separate review at 10,000 unique users since 2026-06-10; see [[Discord Bots Build Guide]]).

What a bot **can** do via the API: create channels, categories, roles and overwrites; edit Onboarding (prompts, default channels); create AutoMod rules; create scheduled events (with Create Events); create invites that grant roles (2026). That makes a "server builder" script possible once the server exists and the bot is added with the right permissions — see [[Setting Up a Discord Server with an AI Assistant]].

## What great looks like
- [ ] Each bot fills a gap native features don't; listed in `#mod-handbook` with an owner.
- [ ] No bot has Administrator (except a backup bot during a restore).
- [ ] Bot roles sit just above what they manage, below staff.
- [ ] Moderation commands restricted to staff roles in Integrations.
- [ ] Members know which bots log messages.
- [ ] Monthly bot and webhook audit done.
- [ ] Rules and staff training mention QR-code and fake-verification scams.

## Worked example 1: a 2,000-member app community
- Before: 9 bots (3 with Administrator), reaction-role bot, two welcome bots, an old music bot.
- After: native Onboarding replaced reaction roles; native polls replaced a poll bot; kept one multipurpose bot (moderation + logging, no Admin), one ticket bot (Manage Channels only on TICKETS), one feed bot (Send/Embed in `#releases`), and a CI webhook for changelog posts. Command permissions restricted.
- Result: 4 integrations, none with Administrator; monthly audit takes 10 minutes.

## Worked example 2: a Roblox game with group-linked perks
- Need: give a `Group Member` role to players in the game's Roblox Community.
- Option 1: a public Roblox-verification bot (check its reputation; it links Discord ↔ Roblox accounts).
- Option 2: build a small bot that uses Roblox Open Cloud to check group membership after the user links their account through Roblox's OAuth — keeps data in-house. See [[Building a Roblox Community - Groups, Discord and Update Cadence]] and [[Discord Bot Security, Permissions and Abuse Prevention]].
- Either way, the role grants cosmetic perks and a members lounge — never gameplay rewards tied to Discord.

## Common AI mistakes

AI assistants setting up a server often...

| Mistake | Why it hurts | Do this instead |
|---|---|---|
| Recommend MEE6/Carl-bot/Dyno all at once | Overlapping features, triple permissions | One multipurpose bot |
| Leave Administrator ticked on the invite | Full takeover risk | Untick; grant specific permissions |
| Add a reaction-role or captcha bot by habit | Native Onboarding and CAPTCHA exist | Native first |
| Claim a bot can create the server | Not available to bots per 2026 docs | Person creates server; bot builds inside it |
| Paste webhook URLs into notes or chat | Anyone can post as the webhook | Store as a secret; rotate if exposed |
| State bot prices or features as fact | They change often | "Check the bot's site; as of {date}" |
| Solve the CAPTCHA on the bot authorize page | Bot-detection is for humans | The person completes it |

## FAQ
**Do bots need 2FA?** Bots aren't affected by the server's 2FA requirement; protect the bot owner's account and token instead.

**Can I see what a bot did?** Audit Log shows actions by bots (bans, role changes, channel edits) with the bot as actor.

**Is a self-hosted open-source bot safer?** Only if you keep it updated and protect its token. See [[Reference Repos - Complete Discord Bots]].

## Pitfalls
| Pitfall | Fix |
|---|---|
| Bot can't assign a role | Its role must be above the target role |
| Ticket bot creates channels in the wrong place | Give Manage Channels only on the TICKETS category |
| Level-up spam in `#general` | Route to a bot channel or disable |
| Feed bot posts every old item on setup | Configure "only new items" before enabling |

## Unverified / changes fast
- Bot names, features, ownership and pricing — check each bot's site; nothing here was tested on 2026-12-02.
- TikTok feed reliability via third-party bots — **unverified**.
- GitHub-compatible Discord webhook endpoint (`/github`) unchanged in 2026 — **unverified**.
- Create Guild removal: inferred from its absence in Discord's 2026 API docs and Pycord's changelog; Discord's own change-log entry wasn't found — treat the exact date as **unverified**.

## Real-world references
- Discord App Directory (verified apps, categories).
- [[Discord Bot Teardowns - What the Top Bots Do Right]] — what the big public bots do well.
- [[Postmortems - Discord Bots and Platform Changes]] — real incidents with bots and API changes.

## Sources
- Discord Developer Docs, Auto Moderation and Guild resources (native capabilities, COMMUNITY requires Administrator, onboarding API; checked 2026-12-02).
- Discord Developer Docs change log: Create Events / Create Expressions permissions (from 2026-02-23), PRUNE_REQUIRES_ADMIN (2026-08-27), permission-check endpoints (2026-10-30), role-granting invites (2026-01-13) (checked 2026-12-02).
- Discord, "Permissions on Discord" (Administrator warning for bots; checked 2026-12-02).
- Discord, "Keeping Your Server & Community Safe" (set up basics before bots; checked 2026-12-02).
- Pycord changelog (removal of `Client.create_guild` and related methods "due to updated restrictions") — via search, 2026-12-02.

## Related
- [[Discord Server Setup - Channels, Categories, Roles and Permissions]]
- [[Discord Onboarding, Rules, AutoMod and Safety Settings]]
- [[Running a Discord Community - Moderation, Events, Engagement and Growth]]
- [[Discord Server Blueprints - Product, Game, Creator and Learning Communities]]
- [[Setting Up a Discord Server with an AI Assistant]]
- [[Discord Bots Build Guide]]
- [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Discord Bot Features That Make a Great Bot]]
- [[Discord Ticket and Support System Build]]
- [[Discord Levelling, XP and Leaderboards Build]]
- [[Product & Process MOC]]
