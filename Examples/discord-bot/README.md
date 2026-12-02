---
created: 2026-12-02
updated: 2026-12-02
tags: [examples, discord, discord-js]
source: claude-chat
cssclasses: [sec-buildkit]
type: example
summary: "Example project: Orbit Helper, a discord.js 14.28 TypeScript bot with Components V2 /poll, /remind (restart-safe) and /profile, unit-tested offline, with labelled HTML previews of its real message JSON."
use-when: ["you want a finished reference for a Components V2 bot", "checking how the Discord notes turn into real code"]
---

# Orbit Helper — Discord bot (example)

A small slash-command bot: **/poll** with live result bars and an "End poll" button, **/remind** that survives restarts, **/profile** cards, and **/ping**. Every message uses **Components V2** (containers, sections, separators, buttons). Part of the [[Examples Gallery]].

> [!warning] The images below are PREVIEWS, not Discord screenshots
> The bot was not connected to Discord. `scripts/build-preview.ts` takes the **exact JSON the bot's builders produce** and renders it in a Discord-like dark theme; every image carries a yellow PREVIEW label.

![Poll preview](screenshots/example-discord-poll.png)

| Closed poll | Reminder set (ephemeral) | Profile (ephemeral) |
|---|---|---|
| ![discord poll closed](screenshots/example-discord-poll-closed.png) | ![discord remind](screenshots/example-discord-remind.png) | ![discord profile](screenshots/example-discord-profile.png) |

Also: `screenshots/example-discord-remind-due.png`, `screenshots/example-discord-error.png`.

## Vault notes it follows
- [[Template - Discord Bot]] — the whole skeleton: Zod env, logger, `SlashCommand`/`ButtonHandler` types, command and button barrels, central `try/catch`, cooldowns, guild vs global registration, `pnpm-workspace.yaml` `allowBuilds`, Biome `preset`.
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] — CV2 builders and the `IsComponentsV2` flag, ephemeral vs public table (profile is ephemeral unless `share:true`), error copy "what happened + what to do", labelled buttons, thumbnail alt text, `allowedMentions` everywhere.
- [[Premium UI Polish Pass - Checklist per Platform]] (Discord list) — one accent colour, buttons disabled after a poll ends, expired views say so, autocomplete on `/remind in`.
- [[Discord Bots Build Guide]] — `Guilds` intent only, no privileged intents.

## Design decisions
- **Poll IDs are the interaction ID**, so button custom IDs (`poll:<id>:<option>`) work without fetching the message.
- **Reminders live in `data/reminders.json`** and a 30-second loop delivers due ones (the template's "never rely on a long setTimeout" rule). Max 25 pending per user; only the owner can cancel.
- **Builders are pure** (`src/lib/cards.ts`), so tests and the preview use the same code the bot runs.

## Run it
```bash
pnpm install                       # Node 22.12+; pnpm 12
cp .env.example .env               # token, application id, test guild id
pnpm deploy:commands               # registers /ping /poll /remind /profile
pnpm dev
pnpm test; pnpm check; pnpm typecheck; pnpm build
pnpm screenshots                   # rebuilds preview/index.html and the PNGs
```
Invite scopes: `bot applications.commands`; permissions: Send Messages, View Channel.

## Tested on 2026-12-02
Windows 11, Node 26.13.1, pnpm 12.23.0, discord.js 14.28.1, TypeScript 6.0.3, Vitest 5.1.2, Biome 2.6.9.
- `pnpm typecheck` and `pnpm build` clean; `pnpm check` (Biome) clean; **`pnpm test` 22/22 passed** (polls, duration parser, file-backed reminder store incl. reload after "restart", CV2 card JSON: flag, custom IDs, disabled buttons, alt text, < 4,000 chars).
- Ran `dist/index.js` with the placeholder `.env`: exits 1 with one line per bad variable. Loaded `dist/commands` offline: 4 commands build valid JSON; 3 button handlers registered.
- **Not tested:** anything against Discord (login, registration, replies, button clicks, reminder delivery, mobile client rendering). The previews show layout intent, not Discord's exact pixels.
