---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [reference-library, open-source, discord, discord-bots, repos, moderation, modmail, tickets, music]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "24 checked open-source Discord bots and bot libraries to study beyond discord.js and discord.py basics: complete production bots (YAGPDB, Zeppelin, RoboDanny, Modmail, modmailbot, Discord Tickets, JMusicBot, Sir Lancebot, AtlantaBot, GearBot) and the libraries behind bots in other languages (JDA, serenity + poise, twilight, hikari + lightbulb, Pycord, disnake, nextcord, Discordeno, discord-player), each with licence, last commit on 2026-12-01, the exact folders worth reading and the licence traps (ELv2, AGPL, GPL, a paid-licence music bot, an archived Loritta)."
use-when: ["building a moderation, modmail, ticket, custom-command or music bot and wanting a complete real bot to learn the structure from", "checking whether code from an open-source Discord bot can go into a paid or closed-source bot", "choosing a Discord library in Java, Rust, Python (non-discord.py) or Deno", "designing per-guild config, plugin systems or dashboards for a bot", "reviewing a bot architecture against bots that have run on many servers"]
stack: [discord, typescript, javascript, python, go, java, rust, discord.js, discord.py, jda, serenity, hikari]
level: intermediate
---

# Reference Repos - Complete Discord Bots

> [!summary] TL;DR
> - **Libraries and frameworks are already covered** in [[Reference Repos - Backends and APIs]] (discord.js, Sapphire, Skyra, discord.py, python-discord/bot, Red, Discord.Net, DSharpPlus, Lavalink, official samples). This note adds **complete bots** and the **libraries for other languages**.
> - **Copy with notice (permissive):** YAGPDB (**MIT**, Go, last commit 2026-11-30), modmailbot (**MIT**), Sir Lancebot (**MIT**), GearBot (**MIT**, dormant since 2024-12), JMusicBot (**Apache-2.0**, last commit 2024-08), and libraries JDA (Apache-2.0), serenity and twilight (ISC), poise, hikari, lightbulb, Pycord, disnake, nextcord, discord-player (MIT), Discordeno (Apache-2.0).
> - **File-level copyleft:** RoboDanny is **MPL-2.0** (Danny is the discord.py author): copy whole files and keep them MPL; your other files can stay closed.
> - **Study only:** Modmail by modmail-dev (**AGPL-3.0**), Discord Tickets (**GPL-3.0**), AtlantaBot (**GPL-3.0**). **Source-available, not open source:** Zeppelin is **Elastic License 2.0** (you may not offer it as a hosted service to others). **Paid-licence trap:** `appujet/lavamusic` needs a paid licence for public bots. **Archived:** `LorittaBot/Loritta`, `discordjs/guide` (the old guide), `SudhanPlayz/Discord-MusicBot`.
> - **Best single repo per question:** "how does a big multi-feature bot organise 40 modules" → **YAGPDB** (one Go package per feature); "per-guild YAML config with plugins and a dashboard" → **Zeppelin** (read, ELv2); "a clean discord.py bot with Postgres, cogs and utils" → **RoboDanny**; "modmail" → **modmailbot** (MIT) to copy, Modmail (AGPL) to read; "tickets with transcripts" → **Discord Tickets** (read); "Java music bot with GUI" → **JMusicBot**.

## Use this note when
- You are about to build a full-featured bot and want to see how a real one with years of production history is laid out.
- You need a Discord library in Java, Rust, Deno/TypeScript or an alternative Python library and want to know which one is maintained.
- You need to know if code from a bot may be pasted into your paid or closed-source bot.

Read something else when:
- Step-by-step bot build → [[Discord Bots Build Guide]], [[Template - Discord Bot]], [[Template - discord.py Bot]], [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].
- Library-level references (discord.js monorepo, Sapphire, discord.py examples, Red) → [[Reference Repos - Backends and APIs]] section 7.
- Product view of top bots (MEE6, Dyno, Carl-bot) → [[Discord Bot Teardowns - What the Top Bots Do Right]].
- Things that went wrong for bots → [[Postmortems - Discord Bots and Platform Changes]].

## How an AI should use this note
- **Pick by feature, then by language.** Use the pattern index below to find the folder; open only that folder.
- **Licence before code.** MIT/Apache/ISC: copy with notice. MPL: whole files stay MPL. GPL/AGPL: read, close the tab, write your own. ELv2: read, never host it for others. Paid licence: don't touch.
- **Check the date of the last commit.** Discord's API moves (Components V2, app verification and intent rules, DAVE voice from 2026-03-01). A bot last touched in 2022–2024 shows architecture, not current API calls.
- **Map to current API.** Anything using message-content prefix commands, `discord.ext.menus` (last commit 2022-05-30) or v13-era discord.js must be ported to slash commands, components and current library versions (discord.js 14.28.1, discord.py 2.7.1 on 2026-12-01).
- **Cite** as `owner/repo` + path + date checked in a code comment or PR.

## Quick-pick table

All values checked on 2026-12-01 from the GitHub repo page and the default branch's commit feed.

| Need | Repo | Lang | Licence | Last commit |
|---|---|---|---|---|
| Multi-feature bot, 40+ feature packages, web dashboard | `botlabs-gg/yagpdb` | Go | MIT | 2026-11-30 |
| Moderation for large servers, per-guild config, dashboard | `ZeppelinBot/Zeppelin` | TypeScript | **Elastic License 2.0** | 2026-10-30 |
| Clean discord.py bot with Postgres and cogs | `Rapptz/RoboDanny` | Python | **MPL-2.0** | 2026-06-10 |
| Modmail (copyable) | `Dragory/modmailbot` | JavaScript | MIT | 2026-08-13 |
| Modmail (study; was `kyb3r/modmail`, redirects) | `modmail-dev/Modmail` | Python | **AGPL-3.0** | 2026-07-09 |
| Ticket bot with transcripts and HTTP API | `discord-tickets/bot` | JavaScript | **GPL-3.0** | 2026-11-13 |
| Self-hosted music bot, GUI, playlists | `jagrosh/MusicBot` | Java (JDA) | Apache-2.0 | 2024-08-12 |
| Community fun/events bot with tests and uv | `python-discord/sir-lancebot` | Python | MIT | 2026-09-01 |
| Bot + web dashboard (Express) | `Androz2091/AtlantaBot` | JavaScript | **GPL-3.0** | 2026-05-25 |
| Moderation/logging bot (dormant) | `gearbot/GearBot` | Python | MIT | 2024-12-15 |
| Music framework for discord.js | `Androz2091/discord-player` | TypeScript | MIT | 2026-11-25 |
| Sapphire example bots | `sapphiredev/examples` | TypeScript/JS | Unlicense | 2026-08-22 |
| Java library | `discord-jda/JDA` | Java | Apache-2.0 | 2026-09-20 |
| Rust library | `serenity-rs/serenity` | Rust | ISC | 2026-11-14 |
| Rust command framework on serenity | `serenity-rs/poise` | Rust | MIT | 2026-10-19 |
| Rust modular libraries (gateway, http, cache split) | `twilight-rs/twilight` | Rust | ISC | 2026-12-01 |
| Python library (not discord.py) | `hikari-py/hikari` | Python | MIT | 2026-11-30 |
| Command handler for hikari | `tandemdude/hikari-lightbulb` | Python | MIT | 2026-11-10 |
| discord.py forks | `Pycord-Development/pycord`, `DisnakeDev/disnake`, `nextcord/nextcord` | Python | MIT | 2026-12-01 / 2026-11-27 / 2026-08-21 |
| Node + Deno library, scalable REST/gateway split | `discordeno/discordeno` | TypeScript | Apache-2.0 | 2026-12-01 |
| Official API docs (source) | `discord/discord-api-docs` | Markdown | CC-BY-SA-4.0 | 2026-11-30 |
| Interaction signature helpers | `discord/discord-interactions-js` | JS | MIT | 2025-10-28 |
| **Archived / avoid** | `LorittaBot/Loritta` (archived), `discordjs/guide` (archived, "prior iteration"), `ItzSudhan/Discord-MusicBot` (archived; old name `SudhanPlayz/...` redirects), `appujet/lavamusic` (**paid licence for public bots**), `Rapptz/discord-ext-menus` (last commit 2022) | | | |

## Licence key for a paid, closed-source bot

| Licence | Copy into a paid closed bot? | What you must do |
|---|---|---|
| MIT, ISC, Unlicense | Yes | Keep the copyright and licence text (MIT/ISC); Unlicense needs nothing |
| Apache-2.0 | Yes | Keep LICENSE and NOTICE, mark changed files |
| MPL-2.0 (RoboDanny) | Yes, file by file | Copied MPL files and your edits to them stay MPL and their source must be available to anyone you distribute to |
| GPL-3.0 (Discord Tickets, AtlantaBot) | **No** if you distribute the bot; a hosted bot you never distribute is a grey zone but not worth it | Study, then write your own |
| AGPL-3.0 (Modmail) | **No**: AGPL covers network use, so even a hosted bot must offer its source to users | Study only |
| Elastic License 2.0 (Zeppelin) | **No** for a hosted service to others; ELv2 forbids providing the software as a managed service | Read for design; self-hosting for your own server is allowed by the licence text |
| Custom "paid licence for public bots" (lavamusic) | **No** without buying | Ignore it |
| No licence | **No** | All rights reserved |

A bot is usually hosted, not distributed. That makes GPL less dangerous than AGPL in practice, but a bot you sell for self-hosting (Docker image, zip) **is distributed**. Treat GPL as "study only" to keep options open. Background: [[Open Source, Closed Source and Licences]].

## 1. Complete bots (permissive)

### YAGPDB — `botlabs-gg/yagpdb`
- **URL:** https://github.com/botlabs-gg/yagpdb · **Licence:** MIT · **Last commit:** 2026-11-30 · Go modules (`go.mod`).
- **Layout (top-level, checked 2026-12-01):** one Go package per feature: `automod/` (plus `automod_legacy/`), `autorole/`, `customcommands/`, `moderation/`, `logs/`, `notifications/`, `reminders/`, `reputation/`, `rolecommands/`, `rss/`, `reddit/`, `youtube/`, `twitch/`, `streaming/`, `tickets/`, `verification/`, `timezonecompanion/`, `serverstats/`, `soundboard/`, `trivia/`, `rsvp/`, `antiphishing/`, `safebrowsing/`, `premium/`; shared code in `common/`, `bot/`, `commands/`, `lib/`; dashboard in `web/` and `frontend/`; entry points under `cmd/`; `yagpdb_docker/` for self-hosting; `breaking_changes.md`.
- **What to study:**
  - **Feature-as-plugin layout.** Each feature package registers its bot handlers, web routes and DB models. Copy the idea: a feature folder owns everything about the feature, so removing it is one delete.
  - **`customcommands/`:** `handle_text.go`, `handle_slashcommand.go`, `handle_reaction.go`, `handle_component.go`, `handle_contextmenu.go`, `handle_timed.go`, `interval.go`, `tmplextensions.go` (extra template functions), `schema.go`, `sqlboiler.toml`, with `_test.go` files. The best open reference for a **user-programmable command engine** with triggers (text, slash, reaction, component, interval) and a sandboxed template language with limits.
  - **`premium/`:** how a free bot gates premium features per server.
  - **`breaking_changes.md`:** a public log of behaviour changes for server admins. Copy the habit.
- **Watch out:** Go and `sqlboiler` code generation; the custom-command template engine runs user code, so its limits (execution time, output size, DB calls) are security controls, not niceties. Read with [[Discord Bot Security, Permissions and Abuse Prevention]].

### modmailbot — `Dragory/modmailbot`
- **URL:** https://github.com/Dragory/modmailbot · **Licence:** MIT · **Last commit:** 2026-08-13 · Node, Knex.
- **Layout (`src/`):** `bot.js`, `commands.js`, `cfg.js` (config with `config.example.ini`), `knex.js`/`knexConfig.js` (SQLite/MySQL via Knex), `data/` (threads and messages), `modules/` (features: close, snippets, logs, move, block, suspend...), `hooks/` and `pluginApi.js` + `plugins.js` (third-party plugins), `queue.js` (serialised processing), `formatters.js`; `docs/` for admins; `db/` for migrations; `modmailbot-pm2.json` for PM2.
- **What to study:** the **thread model** (one DM conversation = one staff channel), message relaying both ways, snippets (canned replies), a **plugin API with hooks** (`beforeNewThread`, etc.), and a simple serial queue to avoid races when two messages arrive at once.
- **Same author maintains Zeppelin** (below); modmailbot is the copyable one.

### Sir Lancebot — `python-discord/sir-lancebot`
- **URL:** https://github.com/python-discord/sir-lancebot · **Licence:** MIT · **Last commit:** 2026-09-01 · Python, `uv.lock`, Docker.
- **Layout:** `bot/exts/` grouped as `fun/`, `holidays/` (seasonal events), `events/`, `utilities/`, `avatar_modification/`, `core/`; `bot/resources/` (data files kept out of code), `bot/utils/`, `bot/constants.py` (all IDs and settings via env), `docker-compose.yml`, `.pre-commit-config.yaml`, `CONTRIBUTING.md`.
- **What to study:** **seasonal features switched on by date**, resources as data (JSON/YAML in `resources/`), a contributor-friendly structure that lets beginners add one extension without touching the core. A good model for any community or game-server bot that adds event commands every season.

### JMusicBot — `jagrosh/MusicBot`
- **URL:** https://github.com/jagrosh/MusicBot · **Licence:** Apache-2.0 · **Last commit:** 2024-08-12 · Java, Maven, JDA.
- **Layout (`src/main/java/com/jagrosh/jmusicbot/`):** `audio/` (player manager, queue handling), `commands/` (grouped admin/dj/general/music/owner), `queue/` (fair queue), `playlist/` (local playlist files), `settings/` (per-guild settings to JSON), `gui/` (Swing console window), `BotConfig.java`, `Listener.java`.
- **What to study:** a **self-hosted single-binary bot** for non-technical owners: config file with clear comments, a GUI window, per-guild DJ roles, a **fair queue** (round-robin by user so one person can't flood it).
- **Watch out:** last commit 2024-08. Since **2026-03-01 Discord requires DAVE (end-to-end encrypted) voice**; check whether its audio stack supports DAVE before running it ([[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]]). Streaming third-party music services raises legal problems regardless of code.

### GearBot — `gearbot/GearBot`
- **URL:** https://github.com/gearbot/GearBot · **Licence:** MIT · **Last commit:** 2024-12-15 (dormant).
- **Study:** logging design (message edits/deletes, member changes, configurable log channels per category), censoring rules, infraction history. Use for architecture only; APIs are dated.

### Sapphire example bots — `sapphiredev/examples`
- **Licence:** Unlicense · **Last commit:** 2026-08-22.
- **Study:** minimal bots in TypeScript and JavaScript (ESM and CJS) using `@sapphire/framework` 5.5.1. Start here before reading Skyra.

## 2. Complete bots to study only (copyleft or source-available)

### Zeppelin — `ZeppelinBot/Zeppelin`
- **URL:** https://github.com/ZeppelinBot/Zeppelin · **Licence:** **Elastic License 2.0** (`LICENSE.md`; GitHub shows "NOASSERTION") · **Last commit:** 2026-10-30.
- **Layout (checked):** pnpm workspace with `backend/` (bot + API), `dashboard/`, `shared/`, `config-checker/`, `presetup-configurator/`, `docs/`, `docker/`; root `AGENTS.md`, `CLAUDE.md`, `DEVELOPMENT.md`, `PRODUCTION.md`, `MANAGEMENT.md`, three compose files (`development`, `lightweight`, `standalone`).
- **`backend/src/plugins/`** has about 45 plugins, each a folder: `Automod/`, `Cases/`, `ModActions/`, `Mutes/`, `Logs/`, `Censor/`, `Spam/`, `Slowmode/`, `Starboard/`, `ReactionRoles/`, `RoleButtons/`, `Reminders/`, `Tags/`, `Counters/`, `CustomEvents/`, `Persist/` (re-apply roles on rejoin), `NameHistory/`, `MessageSaver/`, `Phisherman/` (phishing links), `GuildConfigReloader/`, `ContextMenus/`, `availablePlugins.ts`.
- **Other `backend/src/` files worth reading:** `configValidator.ts` and `exportSchemas.ts` (config validated against a schema and exported for the dashboard editor), `templateFormatter.ts` (+ test), `RegExpRunner.ts`/`regExpRunners.ts` (running admin-supplied regexes safely off the main thread with timeouts), `Queue.ts`, `rateLimitStats.ts`, `restCallStats.ts`, `profiler.ts`, `migrations/`.
- **Lessons:** per-guild **YAML config with schema validation and per-plugin overrides** (by role, channel, level), **safe user regex** (catastrophic backtracking is a real DoS vector), **cases** as the single source of truth for moderation actions, and running the same code for self-hosters with three compose profiles.
- **Licence note:** ELv2 lets you use and modify it but **not provide it to third parties as a hosted or managed service**, and you may not remove licence-key functionality or notices. Write your own code; the code sample below re-implements the config idea from scratch.

### Modmail — `modmail-dev/Modmail` (formerly `kyb3r/modmail`)
- **Licence:** AGPL-3.0 · **Last commit:** 2026-07-09 · Python, MongoDB.
- **Layout:** `bot.py`, `cogs/` (modmail, plugins, utility), `core/` (thread manager, config, models, paginator, time parsing), `plugins/` (a registry where third-party cogs are loaded from Git repos), `PRIVACY.md`, `app.json`/`Procfile` (Heroku era), `docker-compose.yml`.
- **Lessons:** loading **plugins from Git at runtime** is powerful and dangerous (it runs arbitrary code with the bot token); a privacy document for a bot that stores DMs. AGPL: never copy into a hosted closed bot.

### Discord Tickets — `discord-tickets/bot`
- **Licence:** GPL-3.0 · **Last commit:** 2026-11-13 · Node (Bun lockfile), Prisma-style schemas for `db/mysql`, `db/postgresql`, `db/sqlite`.
- **Layout (`src/`):** `commands/`, `buttons/`, `menus/`, `modals/`, `autocomplete/` (one folder per interaction type), `listeners/`, `routes/` (HTTP API for its dashboard), `schemas/`, `i18n/`, `lib/`, `stdin/` (console commands), `sentry-init.js`; `eggs/` (Pterodactyl panel eggs for hosting).
- **Lessons:** **interaction handlers split by component type**, the same schema on three databases, transcripts, feedback forms, per-category ticket settings. Pair with [[Discord Ticket and Support System Build]] to write your own.

### AtlantaBot — `Androz2091/AtlantaBot`
- **Licence:** GPL-3.0 · **Last commit:** 2026-05-25.
- **Lessons:** a multipurpose bot with an Express dashboard in the same repo; useful to see how a dashboard and bot share a database. Prefer [[Discord Bot Web Dashboard with OAuth2 Build]] for current OAuth2 flow.

### RoboDanny — `Rapptz/RoboDanny` (MPL-2.0: copy file by file)
- **Licence:** MPL-2.0 (`LICENSE.txt`) · **Last commit:** 2026-06-10 · discord.py, asyncpg (Postgres), `migrations/`.
- **Layout:** `bot.py`, `launcher.py` (logging setup, DB init, run), `cogs/` (`mod.py`, `tags.py`, `reminder.py`, `stars.py` (starboard), `stats.py`, `config.py`, `admin.py`, `api.py`, `poll.py`, `profile.py`, `buttons.py`, `emoji.py`, `todo.py`), `cogs/utils/` (`cache.py` with an LRU/TTL decorator, `checks.py`, `context.py` (custom `Context` subclass), `converters.py`, `flags.py`, `formats.py`, `fuzzy.py`, `paginator.py`, `time.py` (human time parsing), `translator.py`).
- **Lessons:** written by the discord.py author, so it uses the library as intended: a custom `Context`, typed converters, flags, and a reminder system backed by Postgres with a dispatcher that sleeps until the next due timer (the right way to do reminders; no polling every second).
- **MPL use:** you may copy `cogs/utils/time.py` into a closed bot if that file stays MPL-2.0 with its notice and you publish that file's source (including your changes).

## 3. Libraries for bots in other languages

| Library | When to choose it | Notes (2026-12-01) |
|---|---|---|
| **JDA** (`discord-jda/JDA`, Apache-2.0) | Java/Kotlin teams, Minecraft-server companion bots | Mature; JMusicBot uses it. Check its DAVE voice support before voice work |
| **serenity** (`serenity-rs/serenity`, ISC) + **poise** (`serenity-rs/poise`, MIT) | Rust bots wanting batteries included | crates.io: serenity 0.12.5, poise 0.7.1. Poise gives slash + prefix commands from one function, with edit tracking |
| **twilight** (`twilight-rs/twilight`, ISC) | Rust at large scale, when you want gateway, HTTP and cache as separate crates | Lower level than serenity; pairs with separate gateway processes ([[Discord Bot Architecture and Scaling]]) |
| **hikari** (`hikari-py/hikari`, MIT) + **lightbulb** (MIT) | Python bots that want a typed, lower-level library with REST-only mode | PyPI hikari 2.7.0 |
| **Pycord / disnake / nextcord** (MIT) | Existing projects already on them | All forks of discord.py from its 2021 pause; discord.py itself is active again (2.7.1). New Python bots: discord.py unless a fork feature is needed |
| **Discordeno** (`discordeno/discordeno`, Apache-2.0) | Node or Deno, very large bots needing REST and gateway in separate processes | `packages/`: `bot/`, `gateway/`, `rest/`, `types/`, `utils/` |
| **discord-player** (MIT) | Music features in discord.js | Check DAVE support and audio-source legality |

## 4. Pattern index: where to look for X

| You want to build… | Look at | Folder / file | Licence of that code |
|---|---|---|---|
| Feature folders that own handlers, routes and models | YAGPDB | top-level feature packages | MIT |
| User-programmable custom commands with triggers | YAGPDB | `customcommands/` | MIT |
| Per-guild YAML config, schema validation, overrides by role/channel | Zeppelin | `backend/src/configValidator.ts`, `plugins/*` | ELv2 (read only) |
| Running admin-supplied regex safely | Zeppelin | `RegExpRunner.ts`, `regExpRunners.ts` | ELv2 (read only) |
| Moderation cases as source of truth | Zeppelin `plugins/Cases/`; python-discord/bot `bot/exts/moderation` | | ELv2 / MIT |
| Reminders that sleep until due (no polling) | RoboDanny | `cogs/reminder.py` | MPL-2.0 |
| Human time parsing ("in 2h", "tomorrow 5pm") | RoboDanny | `cogs/utils/time.py` | MPL-2.0 |
| Starboard | RoboDanny `cogs/stars.py`; Zeppelin `plugins/Starboard/` | | MPL-2.0 / ELv2 |
| Modmail threads + plugin hooks | modmailbot | `src/data/`, `src/hooks/`, `src/pluginApi.js` | MIT |
| Ticket transcripts, per-category settings | Discord Tickets | `src/`, `db/*` | GPL-3.0 (read only) |
| Interaction handlers split by type | Discord Tickets | `src/buttons`, `src/menus`, `src/modals`, `src/autocomplete` | GPL-3.0 (read only) |
| Seasonal/event commands | Sir Lancebot | `bot/exts/holidays/`, `bot/resources/` | MIT |
| Fair music queue, DJ role | JMusicBot | `queue/`, `commands/dj/` | Apache-2.0 |
| Self-hosting via panel eggs | Discord Tickets | `eggs/` | GPL-3.0 (read only) |
| Separate REST and gateway processes | Discordeno `packages/rest`, `packages/gateway`; twilight | | Apache-2.0 / ISC |
| Re-apply roles when a member rejoins | Zeppelin | `plugins/Persist/` | ELv2 (read only) |

## How to use these references (quality bar)
- [ ] Licence checked on the repo page today; the file you copy has no different header.
- [ ] Last commit within 12 months, or you are copying an idea, not API calls.
- [ ] Ported to slash commands and components; no reliance on Message Content unless the feature truly needs it and you are ready for intent review ([[Discord Bots Build Guide]]).
- [ ] Permissions in your invite link are the minimum your features use; copy the feature, not their `Administrator` invite.
- [ ] Anything that runs admin input (regex, templates, custom commands) has time and size limits.
- [ ] Secrets (token, DB URL) come from env or a secret store; the repo's `.env.example` pattern copied, never a real value.
- [ ] `THIRD_PARTY_NOTICES` updated for MIT/Apache/ISC/MPL files.

## What great looks like (for a bot built from these references)
- [ ] Each feature is a folder (or cog/plugin) that can be disabled per guild.
- [ ] Per-guild config is validated against a schema on save, with clear error messages in the dashboard or `/config` command.
- [ ] Moderation actions write a **case** first, then act, then log; cases can be listed, edited and expire.
- [ ] Timed actions (mutes, reminders, temp bans) survive restarts because they are stored with a due time and re-scheduled on boot.
- [ ] Admin-supplied patterns and templates run with timeouts.
- [ ] A `breaking_changes`/changelog page tells server admins what changed (YAGPDB habit).
- [ ] Tests exist for parsers, permission checks and config validation ([[Testing Discord Bots]]).

## Worked example: a moderation bot for a 30k-member game community (TypeScript, closed source)
**Goal:** automod, cases, timed mutes, logs, per-server config editable by admins, sold as a hosted premium tier.

1. **Base:** [[Template - Discord Bot]] (discord.js 14) with Sapphire-style pieces ([[Reference Repos - Backends and APIs]]).
2. **Feature folders:** `src/features/automod`, `cases`, `mutes`, `logs`, `config`, each exporting `register(client)` and a config schema — the YAGPDB/Zeppelin idea, written from scratch.
3. **Config:** YAML per guild, validated with Zod (code below). The design is inspired by Zeppelin, but no ELv2 code is used, and the bot is hosted for others, which ELv2 would forbid.
4. **Cases:** schema modelled on python-discord/bot's infractions (MIT, copied with notice: field names and expiry logic).
5. **Timed mutes:** Discord timeouts (max 28 days) for short mutes; a `due_at` table plus a single scheduler that sleeps until the next due row (RoboDanny's dispatcher idea, re-implemented in TypeScript; nothing copied from the MPL file).
6. **Regex automod:** patterns run in a worker thread with a 50 ms budget (Zeppelin's lesson, own code).
7. **Licence audit:** no GPL/AGPL/ELv2 code in the repo; `THIRD_PARTY_NOTICES.md` lists python-discord/bot (MIT).

## Code: per-guild YAML config with plugin overrides (TypeScript)

Not run — check before use. Node 22+, `zod` 4.x (npm 4.6.7 on 2026-12-01), `yaml` 2.x. Written from scratch for this note; the override model is a common pattern, not copied from Zeppelin.

```ts
// src/config/guildConfig.ts
import { z } from "zod";
import { parse } from "yaml";

const Snowflake = z.string().regex(/^\d{17,20}$/, "must be a Discord ID");

// Each feature declares its own schema. Defaults make an empty config valid.
const AutomodSchema = z.object({
  enabled: z.boolean().default(false),
  maxMentions: z.number().int().min(1).max(50).default(8),
  blockedPatterns: z.array(z.string().max(200)).max(100).default([]),
  exemptRoles: z.array(Snowflake).default([]),
});

const LogsSchema = z.object({
  enabled: z.boolean().default(false),
  channels: z
    .object({
      messages: Snowflake.optional(),
      members: Snowflake.optional(),
      moderation: Snowflake.optional(),
    })
    .default({}),
});

const PluginSchemas = {
  automod: AutomodSchema,
  logs: LogsSchema,
} as const;
type PluginName = keyof typeof PluginSchemas;

// An override applies a partial config when its conditions match.
const OverrideSchema = z.object({
  roles: z.array(Snowflake).optional(),
  channels: z.array(Snowflake).optional(),
  config: z.record(z.string(), z.unknown()),
});

const GuildConfigSchema = z.object({
  prefixLanguage: z.enum(["en", "de", "es", "fr", "pt-BR"]).default("en"),
  plugins: z
    .object({
      automod: z.object({ config: z.unknown().optional(), overrides: z.array(OverrideSchema).default([]) }).optional(),
      logs: z.object({ config: z.unknown().optional(), overrides: z.array(OverrideSchema).default([]) }).optional(),
    })
    .default({}),
});

export type GuildConfig = z.infer<typeof GuildConfigSchema>;

export type ConfigError = { path: string; message: string };

/** Parse and validate YAML. Returns readable errors for the dashboard or a /config reply. */
export function loadGuildConfig(yamlText: string):
  | { ok: true; config: GuildConfig }
  | { ok: false; errors: ConfigError[] } {
  let raw: unknown;
  try {
    raw = parse(yamlText, { maxAliasCount: 50 }); // limit alias expansion (YAML bomb guard)
  } catch (e) {
    return { ok: false, errors: [{ path: "(root)", message: `YAML syntax: ${(e as Error).message}` }] };
  }
  const top = GuildConfigSchema.safeParse(raw ?? {});
  if (!top.success) return { ok: false, errors: toErrors(top.error) };

  // Validate each plugin's base config and every override's partial config.
  const errors: ConfigError[] = [];
  for (const name of Object.keys(PluginSchemas) as PluginName[]) {
    const p = top.data.plugins[name];
    if (!p) continue;
    const base = PluginSchemas[name].safeParse(p.config ?? {});
    if (!base.success) errors.push(...toErrors(base.error, `plugins.${name}.config`));
    p.overrides.forEach((o, i) => {
      const partial = PluginSchemas[name].partial().safeParse(o.config);
      if (!partial.success) errors.push(...toErrors(partial.error, `plugins.${name}.overrides[${i}].config`));
    });
  }
  return errors.length ? { ok: false, errors } : { ok: true, config: top.data };
}

/** Resolve the effective config for one plugin in one context (member roles + channel). */
export function effectivePluginConfig<N extends PluginName>(
  config: GuildConfig,
  plugin: N,
  ctx: { roleIds: readonly string[]; channelId: string },
): z.infer<(typeof PluginSchemas)[N]> {
  const p = config.plugins[plugin];
  const schema = PluginSchemas[plugin];
  let merged: Record<string, unknown> = { ...(schema.parse(p?.config ?? {}) as Record<string, unknown>) };
  for (const o of p?.overrides ?? []) {
    const roleMatch = !o.roles || o.roles.some((r) => ctx.roleIds.includes(r));
    const channelMatch = !o.channels || o.channels.includes(ctx.channelId);
    if (roleMatch && channelMatch) merged = { ...merged, ...o.config }; // later overrides win
  }
  return schema.parse(merged) as z.infer<(typeof PluginSchemas)[N]>;
}

function toErrors(err: z.ZodError, prefix = ""): ConfigError[] {
  return err.issues.map((i) => ({
    path: [prefix, ...i.path.map(String)].filter(Boolean).join("."),
    message: i.message,
  }));
}
```

Example config an admin might save:

```yaml
plugins:
  automod:
    config:
      enabled: true
      maxMentions: 6
      blockedPatterns: ["free\\s+nitro", "discord\\.gift/"]
    overrides:
      - roles: ["123456789012345678"]   # moderators
        config: { enabled: false }
  logs:
    config:
      enabled: true
      channels: { moderation: "234567890123456789" }
```

Store the YAML text per guild (Postgres `text` column), validate on save, cache the parsed object, and reload on change. Run `blockedPatterns` in a worker with a timeout; never on the main event loop.

## Second worked example: a self-hosted modmail bot in Python for a school robotics club
**Goal:** members DM the bot; staff answer in private channels; the club self-hosts on a small VPS. Free and open source under MIT.

1. **Model:** modmailbot (MIT) is the reference for the thread model and snippets; its plugin hooks are copied as an idea (Node to Python port, own code, credit in README).
2. **Library:** discord.py 2.7.1 with `app_commands` for staff commands ([[Template - discord.py Bot]]).
3. **Not used:** Modmail (AGPL) runtime Git plugin loading. Studying it shows why: loading arbitrary code from Git with the bot token is a supply-chain risk ([[Discord Bot Security, Permissions and Abuse Prevention]]).
4. **Storage:** SQLite with WAL; threads, messages, snippets; a retention job deletes closed threads after 90 days and the privacy notice says so (Modmail's `PRIVACY.md` shows that this is needed). UK/EU members' DMs are personal data ([[GDPR and Data Protection for Small Apps]]).
5. **Time parsing:** RoboDanny's `cogs/utils/time.py` (MPL-2.0) is copied unchanged into `third_party/robodanny_time.py` with its notice; the repo is MIT, the file stays MPL. That's allowed and simple because the whole project is open.
6. **Testing:** relay logic tested with fake message objects ([[Testing Discord Bots]]).

## Common AI mistakes when copying from reference code

| Mistake | Fix |
|---|---|
| Pasting Zeppelin code into a hosted bot | ELv2 forbids providing it as a service to others. Re-implement |
| Treating Modmail (AGPL) like MIT because "it's only a bot" | AGPL covers network use; hosted users are entitled to the source |
| Copying prefix-command handlers that read `message.content` | Use slash commands; Message Content is privileged ([[Discord Bots Build Guide]]) |
| Using `discord.ext.menus` or v13 discord.js examples | Use views/components (discord.py 2.x) and discord.js 14 builders |
| Using `appujet/lavamusic` as a base for a public bot | Its licence requires payment for public bots |
| Assuming JMusicBot or older music bots still connect to voice | DAVE has been required since 2026-03-01; check library support |
| Copying `Administrator` from a repo's invite URL | Request only the permissions your features use |
| Running admin regexes on the main thread | Worker + timeout; catastrophic backtracking freezes the bot |
| Loading plugins from arbitrary Git URLs | Pin, review and sign plugins, or don't support runtime loading |
| Using `kyb3r/modmail` links in docs | The repo moved to `modmail-dev/Modmail` (GitHub redirects) |

## FAQ
**Which complete bot is the best single read?** YAGPDB for overall structure (MIT, Go). If you write TypeScript, read Zeppelin for config design but don't copy it.

**Is RoboDanny safe to learn from for a closed bot?** Yes. MPL-2.0 is per file: copy a whole file, keep it MPL and publish that file's source. Your own files stay closed.

**Why are so many music bots dormant or archived?** Legal pressure on streaming third-party audio (Rythm and Groovy shut down in 2021) and the 2026 DAVE voice requirement. See [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]].

**Should a new Python bot use Pycord, disnake or nextcord?** Usually no. They forked during discord.py's 2021 pause; discord.py is active (2.7.1). Pick a fork only for a specific feature you need.

**Is hikari a better choice for big bots?** It offers a REST-only bot mode and a lower-level, typed API, which suits interaction-only or very large bots. Benchmarks for your workload decide; don't switch for hype.

**Can I run Zeppelin for my own server?** ELv2 allows use and modification; the restriction is offering it to third parties as a hosted or managed service. Read the full licence text before relying on this.

## Pitfalls
- **Architecture from old bots, API calls from new docs.** GearBot and JMusicBot show good structure with dated calls.
- **Repo moves:** `kyb3r/modmail` → `modmail-dev/Modmail`, `SudhanPlayz/Discord-MusicBot` → `ItzSudhan/Discord-MusicBot` (archived). Links still redirect, so it's easy to miss.
- **"NOASSERTION" on GitHub** means GitHub couldn't classify the licence: Zeppelin (ELv2), lavamusic (custom paid). Always open the file.
- **Database portability claims** (Discord Tickets ships MySQL, Postgres and SQLite schemas) cost test time; pick one database for a small bot.
- **Self-hosting docs drift:** Heroku-era files (`Procfile`, `app.json` in Modmail) are history; Heroku removed free dynos on 2022-11-28.

## Unverified / changes fast
- Last-commit dates are the newest commit on the default branch on 2026-12-01; a commit can be a dependency bump.
- JDA's, serenity's and hikari's DAVE voice status on 2026-12-01 was **not checked**; check before any voice feature.
- `Kwoth/nadekobot` on GitHub did not look like the canonical NadekoBot repository (the description differed and no licence file was found); NadekoBot's main home is reported to be GitLab — **unverified**, so it is not listed.
- TicketsBot (`TicketsBot/worker`) had no licence file detected and a last commit of 2025-02-23; not listed as a reference.
- Whether YAGPDB's hosted service and the open repo are fully in sync: **unverified**.

## Real-world references
- [[Discord Bot Teardowns - What the Top Bots Do Right]] — product lessons from MEE6, Dyno, Carl-bot and others (closed source).
- [[Discord Bot Dashboard and Website UI References]] — dashboards similar to YAGPDB's and Zeppelin's.
- [[Postmortems - Discord Bots and Platform Changes]] — what broke bots in practice.
- Discord developer docs source: https://github.com/discord/discord-api-docs (CC-BY-SA-4.0).

## Sources
- GitHub repo pages and `commits.atom` feeds for all repos listed, fetched 2026-12-01 (licence shown in the sidebar, archived banner, redirects for renamed repos).
- Licence files read 2026-12-01: `ZeppelinBot/Zeppelin/LICENSE.md` (Elastic License 2.0), `appujet/lavamusic/LICENSE` (LAVAMUSIC LICENSE 1.0: paid licence for public bots), `Rapptz/RoboDanny/LICENSE.txt` (MPL-2.0 per GitHub).
- Folder listings from GitHub tree pages on 2026-12-01: YAGPDB root and `customcommands/`, Zeppelin root, `backend/src/` and `backend/src/plugins/`, RoboDanny `cogs/` and `cogs/utils/`, modmailbot `src/`, Discord Tickets `src/` and `db/`, Modmail root, JMusicBot package, Sir Lancebot `bot/exts/`, Discordeno `packages/`.
- Registry versions 2026-12-01: npm `discord.js` 14.28.1, `@sapphire/framework` 5.5.1, `zod` 4.6.7; PyPI `discord.py` 2.7.1, `hikari` 2.7.0; crates.io `serenity` 0.12.5, `poise` 0.7.1.
- DAVE requirement date (2026-03-01) and Heroku free-tier end (2022-11-28): from [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]] and [[Platform Risk - Surviving API, Policy and Store Changes]].

## Related
- [[Reference Repos - Backends and APIs]] · [[Discord Bots Build Guide]] · [[Discord Bot Architecture and Scaling]] · [[Running a Large Sharded Discord Bot - Operations Runbook]]
- [[Discord Ticket and Support System Build]] · [[discord.py Full Build Walkthrough - Moderation, Verification and Anti-Raid Bot]] · [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Postmortems - Discord Bots and Platform Changes]] · [[Open Source, Closed Source and Licences]] · [[Reference Library MOC]]
