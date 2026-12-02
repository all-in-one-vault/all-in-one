---
created: 2026-11-28
updated: 2026-12-02
verified: 2026-11-28
tags: [buildkit, template, discord, discord-js, bot, typescript, node, docker]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete copy-paste discord.js 14.28 bot in strict TypeScript (ESM, Node 24): Zod-validated env, typed slash-command and button handler folders, guild/global command registration script, cooldowns, ephemeral error replies, a sample /roll and button-driven /poll, Vitest tests, graceful shutdown, Dockerfile and compose deploy."
use-when: ["starting a Discord bot in TypeScript", "an AI needs every file for a discord.js v14 bot with slash commands", "registering slash commands for a test guild vs globally", "handling buttons and component interactions by customId", "running a bot 24/7 in Docker on a VPS"]
stack: [discord-js, typescript, node, zod, vitest, docker, biome, pnpm]
level: beginner
---

# Template - Discord Bot

> [!summary] TL;DR
> - **Versions (npm, 2026-11-28):** `discord.js` `14.28.1` (Node `>=18`; run on Node 24 LTS), `tsx` `4.23.15` for dev, `typescript` `6.0.3`, `zod` `4.6.7`, `vitest` `5.1.2`, `@biomejs/biome` `2.6.9`.
> - **Shape:** `src/commands/*.ts` each export a `SlashCommand`; `src/components/*.ts` export button handlers matched by `customId` prefix; `src/events/*.ts` wire Discord events. Two barrel files list them, so adding a command is "new file + one line".
> - **Registration is separate from running:** `pnpm deploy:commands` pushes command JSON via REST. With `DISCORD_GUILD_ID` set it registers to that guild (instant); without it, globally.
> - **Intents:** only `Guilds`. Slash commands and buttons need no privileged intents. Don't ask for `MessageContent` unless you really read messages.
> - **Errors:** every handler runs inside one `try/catch` that replies ephemerally, so a bug never leaves "The application did not respond".

## Use this note when
- You want a slash-command bot running locally in 10 minutes and in Docker on a VPS the same day.
- An AI is writing the bot: give it this note and describe the commands; the scaffolding is fixed.

Read instead:
- Hosting choices, verification at 100 servers, privileged intents (the 2026-06-10 change), HTTP-only interactions, monetisation → [[Discord Bots Build Guide]].
- Other chat platforms → [[Telegram and Slack Bots Build Guide]] and [[Teams, WhatsApp Bots and Kick Streamer Tools Build Guide]].
- Streamer integrations → [[Streamer Tools Build Guide - Twitch and YouTube]].
- Docker/VPS detail → [[Deploying Backends Docker PaaS and VPS]] and [[Docker and Dev Containers for Local Development]].
- Storing data for real (polls, reminders) → [[Databases SQL Engines and NoSQL]].

## File tree

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```text
my-bot/
├─ .dockerignore
├─ .env.example
├─ .gitignore
├─ biome.json
├─ docker-compose.yml
├─ Dockerfile
├─ package.json
├─ pnpm-workspace.yaml
├─ tsconfig.json
├─ vitest.config.ts
└─ src/
   ├─ index.ts
   ├─ deploy-commands.ts
   ├─ env.ts
   ├─ logger.ts
   ├─ types.ts
   ├─ commands/
   │  ├─ index.ts
   │  ├─ ping.ts
   │  ├─ roll.ts
   │  └─ poll.ts
   ├─ components/
   │  ├─ index.ts
   │  └─ poll-vote.ts
   ├─ events/
   │  ├─ ready.ts
   │  └─ interaction-create.ts
   └─ lib/
      ├─ cooldowns.ts
      ├─ dice.ts
      ├─ dice.test.ts
      ├─ polls.ts
      └─ polls.test.ts
```

## Create, run, test, deploy

Not run — check before use.

```powershell
# 1. Discord side (once): https://discord.com/developers/applications → New Application
#    Bot tab → Reset Token (copy into .env, never commit) ; General → copy Application ID
#    Installation → Guild Install scopes: bot, applications.commands ; permissions: Send Messages, Embed Links
#    Open the install link and add the bot to your test server. Copy the server ID (Developer Mode → right-click server).

# 2. Project
mkdir my-bot; cd my-bot
pnpm init
pnpm add discord.js@^14.28.1 zod@^4.6.7
pnpm add -D typescript@^6.0.3 tsx@^4.23.15 @types/node@^24 vitest@^5.1.2 @biomejs/biome@^2.6.9
pnpm approve-builds esbuild       # pnpm 11+: lets esbuild's install script run (writes pnpm-workspace.yaml)
Copy-Item .env.example .env       # fill in token, client id, guild id

# 3. Register commands (re-run whenever command definitions change)
pnpm deploy:commands

# 4. Run
pnpm dev                          # tsx watch, restarts on save

# 5. Test + lint + build
pnpm test; pnpm check; pnpm build

# 6. Deploy on a VPS with Docker
docker compose up -d --build
docker compose logs -f bot
# global commands for production:
docker compose run --rm -e DISCORD_GUILD_ID= bot node dist/deploy-commands.js
```

## Config files

### package.json

Built with Node 26 on 2026-11-28 (pnpm 12.23.0 install, type-check, Biome check, tests and build passed).

```json
{
  "name": "my-bot",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "packageManager": "pnpm@12.23.0",
  "engines": {
    "node": ">=22.12.0"
  },
  "scripts": {
    "dev": "tsx watch --env-file=.env src/index.ts",
    "deploy:commands": "tsx --env-file=.env src/deploy-commands.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node --env-file-if-exists=.env dist/index.js",
    "test": "vitest run",
    "check": "biome check .",
    "fix": "biome check --write .",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "discord.js": "^14.28.1",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "@biomejs/biome": "^2.6.9",
    "@types/node": "^24.0.0",
    "tsx": "^4.23.15",
    "typescript": "^6.0.3",
    "vitest": "^5.1.2"
  }
}
```

`--env-file-if-exists` needs Node 22.9+; in Docker the env comes from compose, so the file is optional. `packageManager` makes Corepack (in the Docker image) use the same pnpm that wrote the lockfile.

### pnpm-workspace.yaml

pnpm 11+ stops the install with `ERR_PNPM_IGNORED_BUILDS` unless dependency install scripts are allowed. Only esbuild (pulled in by tsx and Vitest) needs one. This file works for a single package too; it is not a monorepo.

Built with Node 26 on 2026-11-28 (pnpm 12.23.0 install passed with it and failed without it).

```yaml
# pnpm 11+ blocks dependency install scripts unless allowed (`pnpm approve-builds` writes this).
allowBuilds:
  esbuild: true
```

### tsconfig.json

ESM with `NodeNext`: relative imports **must** end in `.js` (TypeScript maps them to the `.ts` source).

Built with Node 26 on 2026-11-28 (type-checked and built, start path ran locally).

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023"],
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "types": ["node"],
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "exactOptionalPropertyTypes": false,
    "verbatimModuleSyntax": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "sourceMap": true
  },
  "include": ["src"],
  "exclude": ["src/**/*.test.ts"]
}
```

### vitest.config.ts

Built with Node 26 on 2026-11-28 (tests passed).

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});
```

### biome.json

Built with Node 26 on 2026-11-28 (Biome check passed).

```json
{
  "$schema": "https://biomejs.dev/schemas/2.6.9/schema.json",
  "vcs": { "enabled": true, "clientKind": "git", "useIgnoreFile": true },
  "formatter": { "enabled": true, "indentStyle": "space", "lineWidth": 110 },
  "linter": { "enabled": true, "rules": { "preset": "recommended" } },
  "assist": { "actions": { "source": { "organizeImports": "on" } } }
}
```

### .env.example

Built with Node 26 on 2026-11-28 (ran locally: these placeholders fail env validation with a clear message, as intended).

```bash
# Bot tab → Reset Token. Treat like a password. Never commit .env.
DISCORD_TOKEN=YOUR_BOT_TOKEN
# General Information → Application ID
DISCORD_CLIENT_ID=YOUR_APPLICATION_ID
# Your test server ID. Leave empty to register commands globally.
DISCORD_GUILD_ID=YOUR_TEST_GUILD_ID
LOG_LEVEL=info
```

### .gitignore

Not run — check before use.

```text
node_modules/
dist/
.env
*.log
coverage/
```

### .dockerignore

Not run — check before use.

```text
node_modules
dist
.env
.git
coverage
```

### Dockerfile

Not run — check before use.

```dockerfile
# syntax=docker/dockerfile:1
FROM node:24-alpine AS base
RUN corepack enable
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY tsconfig.json ./
COPY src ./src
RUN pnpm build && pnpm prune --prod

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
USER node
CMD ["node", "--enable-source-maps", "dist/index.js"]
```

### docker-compose.yml

Not run — check before use.

```yaml
services:
  bot:
    build: .
    restart: unless-stopped
    env_file: .env
    environment:
      NODE_ENV: production
    logging:
      driver: json-file
      options: { max-size: "10m", max-file: "3" }
```

## Source files

### src/env.ts

Built with Node 26 on 2026-11-28 (ran locally: placeholder `.env` exits 1 with one line per bad variable; an empty `DISCORD_GUILD_ID` is accepted).

```ts
import { z } from "zod";

const Env = z.object({
  DISCORD_TOKEN: z.string().min(50, "DISCORD_TOKEN looks wrong"),
  DISCORD_CLIENT_ID: z.string().regex(/^\d{17,20}$/, "DISCORD_CLIENT_ID must be a snowflake"),
  DISCORD_GUILD_ID: z
    .string()
    .regex(/^\d{17,20}$/)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

const parsed = Env.safeParse(process.env);
if (!parsed.success) {
  console.error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
  process.exit(1);
}

export const env = parsed.data;
```

### src/logger.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
import { env } from "./env.js";

const order = { debug: 10, info: 20, warn: 30, error: 40 } as const;
type Level = keyof typeof order;

function log(level: Level, msg: string, extra?: unknown) {
  if (order[level] < order[env.LOG_LEVEL]) return;
  const line = { t: new Date().toISOString(), level, msg, ...(extra !== undefined ? { extra } : {}) };
  (level === "error" ? console.error : console.log)(JSON.stringify(line));
}

export const logger = {
  debug: (m: string, e?: unknown) => log("debug", m, e),
  info: (m: string, e?: unknown) => log("info", m, e),
  warn: (m: string, e?: unknown) => log("warn", m, e),
  error: (m: string, e?: unknown) =>
    log("error", m, e instanceof Error ? { message: e.message, stack: e.stack } : e),
};
```

Never log the token or full interaction objects (they include user data).

Because `logger.ts` imports `env.ts`, any module that imports the logger runs env validation (and `process.exit(1)` without a `.env`). Keep `lib/` files that you unit-test free of logger/env imports, or read `process.env.LOG_LEVEL` directly in the logger as the [[Examples Gallery]] bot does.

### src/types.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
import type {
  AutocompleteInteraction,
  ButtonInteraction,
  ChatInputCommandInteraction,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
} from "discord.js";

export interface SlashCommand {
  /** Any SlashCommandBuilder variant; only name + toJSON are needed. */
  data: { name: string; toJSON(): RESTPostAPIChatInputApplicationCommandsJSONBody };
  cooldownSeconds?: number;
  execute(interaction: ChatInputCommandInteraction): Promise<void>;
  autocomplete?(interaction: AutocompleteInteraction): Promise<void>;
}

export interface ButtonHandler {
  /** Matches interaction.customId === prefix or customId.startsWith(prefix + ":") */
  prefix: string;
  execute(interaction: ButtonInteraction, args: string[]): Promise<void>;
}
```

### src/lib/dice.ts

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed).

```ts
export type DiceSpec = { count: number; sides: number; modifier: number };

/** Parses "2d6+3", "d20", "4d8-1". Limits stop abuse (no 1000d1000). */
export function parseDice(input: string): DiceSpec | null {
  const m = /^\s*(\d{0,2})d(\d{1,3})\s*([+-]\s*\d{1,3})?\s*$/i.exec(input);
  if (!m) return null;
  const count = m[1] ? Number(m[1]) : 1;
  const sides = Number(m[2]);
  const modifier = m[3] ? Number(m[3].replace(/\s+/g, "")) : 0;
  if (count < 1 || count > 20 || sides < 2 || sides > 1000) return null;
  return { count, sides, modifier };
}

export function rollDice(
  spec: DiceSpec,
  rng: () => number = Math.random,
): { rolls: number[]; total: number } {
  const rolls = Array.from({ length: spec.count }, () => 1 + Math.floor(rng() * spec.sides));
  return { rolls, total: rolls.reduce((a, b) => a + b, 0) + spec.modifier };
}
```

### src/lib/dice.test.ts

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed).

```ts
import { describe, expect, it } from "vitest";
import { parseDice, rollDice } from "./dice.js";

describe("dice", () => {
  it("parses common forms", () => {
    expect(parseDice("2d6+3")).toEqual({ count: 2, sides: 6, modifier: 3 });
    expect(parseDice("d20")).toEqual({ count: 1, sides: 20, modifier: 0 });
    expect(parseDice("4d8 - 1")).toEqual({ count: 4, sides: 8, modifier: -1 });
  });

  it("rejects silly or malformed input", () => {
    expect(parseDice("99d6")).toBeNull();
    expect(parseDice("1d1")).toBeNull();
    expect(parseDice("hello")).toBeNull();
  });

  it("rolls deterministically with a fixed rng", () => {
    expect(rollDice({ count: 3, sides: 6, modifier: 1 }, () => 0.999)).toEqual({
      rolls: [6, 6, 6],
      total: 19,
    });
  });
});
```

### src/lib/polls.ts

In-memory poll state. Lost on restart; move to SQLite/Postgres for real use.

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed).

```ts
export type Poll = {
  question: string;
  options: string[];
  votes: Map<string, number>; // userId → option index
  endsAt: number;
};

const polls = new Map<string, Poll>(); // key: message id
const MAX_POLLS = 500;

export function createPoll(messageId: string, question: string, options: string[], minutes: number): Poll {
  if (polls.size >= MAX_POLLS) {
    const oldest = polls.keys().next().value;
    if (oldest) polls.delete(oldest);
  }
  const poll: Poll = { question, options, votes: new Map(), endsAt: Date.now() + minutes * 60_000 };
  polls.set(messageId, poll);
  return poll;
}

export function getPoll(messageId: string): Poll | undefined {
  return polls.get(messageId);
}

/** Records or changes a vote. Returns false if the poll is closed or the option is invalid. */
export function vote(poll: Poll, userId: string, option: number, now = Date.now()): boolean {
  if (now > poll.endsAt) return false;
  if (!Number.isInteger(option) || option < 0 || option >= poll.options.length) return false;
  poll.votes.set(userId, option);
  return true;
}

export function tally(poll: Poll): number[] {
  const counts = poll.options.map(() => 0);
  for (const idx of poll.votes.values()) counts[idx] = (counts[idx] ?? 0) + 1;
  return counts;
}

export function renderPoll(poll: Poll): string {
  const counts = tally(poll);
  const total = counts.reduce((a, b) => a + b, 0);
  const lines = poll.options.map((opt, i) => {
    const n = counts[i] ?? 0;
    const pct = total ? Math.round((n / total) * 100) : 0;
    const bar = "█".repeat(Math.round(pct / 10)).padEnd(10, "░");
    return `**${i + 1}. ${opt}**\n${bar} ${n} (${pct}%)`;
  });
  return `📊 **${poll.question}**\n\n${lines.join("\n")}\n\nCloses <t:${Math.floor(poll.endsAt / 1000)}:R>`;
}
```

### src/lib/polls.test.ts

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed).

```ts
import { describe, expect, it } from "vitest";
import { createPoll, tally, vote } from "./polls.js";

describe("polls", () => {
  it("counts one vote per user and allows changing it", () => {
    const p = createPoll("m1", "Pizza?", ["Yes", "No"], 10);
    vote(p, "u1", 0);
    vote(p, "u2", 0);
    vote(p, "u1", 1);
    expect(tally(p)).toEqual([1, 1]);
  });

  it("rejects invalid options and closed polls", () => {
    const p = createPoll("m2", "Q", ["A", "B"], 1);
    expect(vote(p, "u1", 5)).toBe(false);
    expect(vote(p, "u1", 0, p.endsAt + 1)).toBe(false);
  });
});
```

### src/lib/cooldowns.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
const lastUse = new Map<string, number>(); // `${command}:${userId}` → timestamp

/** Returns seconds left, or 0 if the user may run the command now (and records the use). */
export function checkCooldown(command: string, userId: string, seconds: number, now = Date.now()): number {
  if (seconds <= 0) return 0;
  const key = `${command}:${userId}`;
  const last = lastUse.get(key) ?? 0;
  const left = last + seconds * 1000 - now;
  if (left > 0) return Math.ceil(left / 1000);
  lastUse.set(key, now);
  return 0;
}
```

### src/commands/ping.ts

Built with Node 26 on 2026-11-28 (type-checked and built; loaded offline and `toJSON()` built the command JSON; not run against Discord).

```ts
import { MessageFlags, SlashCommandBuilder } from "discord.js";
import type { SlashCommand } from "../types.js";

export const ping: SlashCommand = {
  data: new SlashCommandBuilder().setName("ping").setDescription("Check the bot is alive"),
  cooldownSeconds: 3,
  async execute(interaction) {
    const sent = Date.now();
    await interaction.reply({ content: "Pinging…", flags: MessageFlags.Ephemeral });
    const roundTrip = Date.now() - sent;
    await interaction.editReply(
      `Pong! Round trip ${roundTrip} ms, gateway ${Math.round(interaction.client.ws.ping)} ms.`,
    );
  },
};
```

### src/commands/roll.ts

Built with Node 26 on 2026-11-28 (type-checked and built; loaded offline and `toJSON()` built the command JSON; not run against Discord).

```ts
import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { parseDice, rollDice } from "../lib/dice.js";
import type { SlashCommand } from "../types.js";

export const roll: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("roll")
    .setDescription("Roll dice, e.g. 2d6+3")
    .addStringOption((o) =>
      o
        .setName("dice")
        .setDescription("Dice notation like d20 or 2d6+3")
        .setRequired(true)
        .setMaxLength(12)
        .setAutocomplete(true),
    ),
  cooldownSeconds: 2,
  async execute(interaction) {
    const input = interaction.options.getString("dice", true);
    const spec = parseDice(input);
    if (!spec) {
      await interaction.reply({
        content: "Try something like `d20` or `2d6+3` (max 20 dice, 1000 sides).",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    const { rolls, total } = rollDice(spec);
    const mod = spec.modifier ? ` ${spec.modifier > 0 ? "+" : "-"} ${Math.abs(spec.modifier)}` : "";
    await interaction.reply(`🎲 **${input}** → [${rolls.join(", ")}]${mod} = **${total}**`);
  },
  async autocomplete(interaction) {
    const focused = interaction.options.getFocused().toLowerCase();
    const choices = ["d20", "d6", "2d6", "d100", "4d6", "d20+5"].filter((c) => c.startsWith(focused));
    await interaction.respond(choices.slice(0, 25).map((c) => ({ name: c, value: c })));
  },
};
```

### src/commands/poll.ts

Built with Node 26 on 2026-11-28 (type-checked and built; loaded offline and `toJSON()` built the command JSON; not run against Discord).

```ts
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  InteractionContextType,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { createPoll, renderPoll } from "../lib/polls.js";
import type { SlashCommand } from "../types.js";

export const poll: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("poll")
    .setDescription("Start a quick button poll")
    .setContexts(InteractionContextType.Guild)
    .addStringOption((o) =>
      o.setName("question").setDescription("What are we voting on?").setRequired(true).setMaxLength(200),
    )
    .addStringOption((o) =>
      o
        .setName("options")
        .setDescription("2–5 options separated by |, e.g. Yes | No | Maybe")
        .setRequired(true)
        .setMaxLength(400),
    )
    .addIntegerOption((o) =>
      o.setName("minutes").setDescription("How long it stays open").setMinValue(1).setMaxValue(1440),
    ),
  cooldownSeconds: 30,
  async execute(interaction) {
    const question = interaction.options.getString("question", true);
    const options = interaction.options
      .getString("options", true)
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5);
    const minutes = interaction.options.getInteger("minutes") ?? 60;

    if (options.length < 2) {
      await interaction.reply({
        content: "Give at least two options separated by `|`.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      options.map((label, i) =>
        new ButtonBuilder()
          .setCustomId(`poll:${i}`)
          .setLabel(label.slice(0, 80))
          .setStyle(ButtonStyle.Secondary),
      ),
    );

    // Reply first, then key the poll by the reply's message id.
    const response = await interaction.reply({
      content: "Creating poll…",
      components: [row],
      withResponse: true,
    });
    const message = response.resource?.message;
    if (!message) return;
    const p = createPoll(message.id, question, options, minutes);
    await interaction.editReply({ content: renderPoll(p), allowedMentions: { parse: [] } });
  },
};
```

`allowedMentions: { parse: [] }` stops users pinging `@everyone` through poll text.

### src/commands/index.ts

Built with Node 26 on 2026-11-28 (type-checked and built; loaded offline and `toJSON()` built the command JSON; not run against Discord).

```ts
import type { SlashCommand } from "../types.js";
import { ping } from "./ping.js";
import { poll } from "./poll.js";
import { roll } from "./roll.js";

export const commands: SlashCommand[] = [ping, roll, poll];
export const commandMap = new Map(commands.map((c) => [c.data.name, c]));
```

### src/components/poll-vote.ts

Built with Node 26 on 2026-11-28 (type-checked and built; loaded offline; not run against Discord).

```ts
import { MessageFlags } from "discord.js";
import { getPoll, renderPoll, vote } from "../lib/polls.js";
import type { ButtonHandler } from "../types.js";

export const pollVote: ButtonHandler = {
  prefix: "poll",
  async execute(interaction, [indexText]) {
    const poll = getPoll(interaction.message.id);
    if (!poll) {
      await interaction.reply({
        content: "This poll has expired (or the bot restarted).",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (!vote(poll, interaction.user.id, Number(indexText))) {
      await interaction.reply({ content: "Voting is closed.", flags: MessageFlags.Ephemeral });
      return;
    }
    await interaction.update({ content: renderPoll(poll), allowedMentions: { parse: [] } });
  },
};
```

### src/components/index.ts

Built with Node 26 on 2026-11-28 (type-checked and built; loaded offline, `poll` handler registered; not run against Discord).

```ts
import type { ButtonHandler } from "../types.js";
import { pollVote } from "./poll-vote.js";

export const buttonHandlers: ButtonHandler[] = [pollVote];
export const buttonMap = new Map(buttonHandlers.map((h) => [h.prefix, h]));
```

### src/events/ready.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
import { ActivityType, type Client, Events } from "discord.js";
import { logger } from "../logger.js";

export function registerReady(client: Client): void {
  client.once(Events.ClientReady, (c) => {
    logger.info("ready", { user: c.user.tag, guilds: c.guilds.cache.size });
    c.user.setActivity({ name: "/roll and /poll", type: ActivityType.Listening });
  });
}
```

### src/events/interaction-create.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
import { type Client, Events, type Interaction, MessageFlags } from "discord.js";
import { commandMap } from "../commands/index.js";
import { buttonMap } from "../components/index.js";
import { checkCooldown } from "../lib/cooldowns.js";
import { logger } from "../logger.js";

async function replyError(interaction: Interaction, text: string) {
  if (!interaction.isRepliable()) return;
  const payload = { content: text, flags: MessageFlags.Ephemeral } as const;
  if (interaction.replied || interaction.deferred) await interaction.followUp(payload).catch(() => {});
  else await interaction.reply(payload).catch(() => {});
}

export function registerInteractionCreate(client: Client): void {
  client.on(Events.InteractionCreate, async (interaction) => {
    try {
      if (interaction.isChatInputCommand()) {
        const command = commandMap.get(interaction.commandName);
        if (!command) return replyError(interaction, "Unknown command. It may have been removed.");

        const wait = checkCooldown(command.data.name, interaction.user.id, command.cooldownSeconds ?? 0);
        if (wait > 0) return replyError(interaction, `Slow down: try again in ${wait}s.`);

        await command.execute(interaction);
        return;
      }

      if (interaction.isAutocomplete()) {
        await commandMap.get(interaction.commandName)?.autocomplete?.(interaction);
        return;
      }

      if (interaction.isButton()) {
        const [prefix = "", ...args] = interaction.customId.split(":");
        const handler = buttonMap.get(prefix);
        if (!handler) return replyError(interaction, "This button no longer works.");
        await handler.execute(interaction, args);
      }
    } catch (err) {
      logger.error("interaction failed", err);
      await replyError(interaction, "Something went wrong. It has been logged.");
    }
  });
}
```

### src/index.ts

Built with Node 26 on 2026-11-28 (ran locally with a placeholder `.env`: every import loads and env validation stops it before login; Discord login not run). Edited 2026-12-01: the unused `partials: [Partials.Channel]` line and its import were removed after that run; the edited file was not re-run.

```ts
import { Client, GatewayIntentBits } from "discord.js";
import { env } from "./env.js";
import { registerInteractionCreate } from "./events/interaction-create.js";
import { registerReady } from "./events/ready.js";
import { logger } from "./logger.js";

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
  allowedMentions: { parse: ["users"], repliedUser: false },
});

registerReady(client);
registerInteractionCreate(client);

client.on("error", (e) => logger.error("client error", e));
client.on("warn", (m) => logger.warn(m));
process.on("unhandledRejection", (e) => logger.error("unhandled rejection", e));

async function shutdown(signal: string) {
  logger.info("shutting down", { signal });
  await client.destroy();
  process.exit(0);
}
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

await client.login(env.DISCORD_TOKEN);
```

No `partials` are set: `Partials.Channel` only matters for receiving DM message events (`DirectMessages` intent), which this slash-command bot doesn't use. Add it back only if you add DM message handling.

### src/deploy-commands.ts

Built with Node 26 on 2026-11-28 (type-checked and built; not run, so no commands were registered).

```ts
import { REST, Routes } from "discord.js";
import { commands } from "./commands/index.js";
import { env } from "./env.js";

const body = commands.map((c) => c.data.toJSON());
const rest = new REST().setToken(env.DISCORD_TOKEN);

if (env.DISCORD_GUILD_ID) {
  await rest.put(Routes.applicationGuildCommands(env.DISCORD_CLIENT_ID, env.DISCORD_GUILD_ID), { body });
  console.log(`Registered ${body.length} commands to guild ${env.DISCORD_GUILD_ID} (instant).`);
} else {
  await rest.put(Routes.applicationCommands(env.DISCORD_CLIENT_ID), { body });
  console.log(`Registered ${body.length} global commands (can take a while to appear in every client).`);
}
```

`put` **replaces** the whole set, so deleting a command from `commands/index.ts` and re-running removes it from Discord. If you registered both guild and global copies during development, clear the guild set with `{ body: [] }` or users see each command twice.

## How to extend

1. **New slash command:** create `src/commands/<name>.ts` exporting a `SlashCommand` → add it to `commands/index.ts` → `pnpm deploy:commands` → restart.
2. **Subcommands:** `.addSubcommand((s) => s.setName("add")...)` and switch on `interaction.options.getSubcommand()`.
3. **Slow work (> 3 s):** call `await interaction.deferReply()` first, then `editReply` later. Discord gives 3 seconds for the first response and 15 minutes for follow-ups.
4. **Select menus / modals:** add `isStringSelectMenu()` / `isModalSubmit()` branches in `interaction-create.ts` with their own handler maps, same `customId` prefix scheme.
5. **Permissions:** `.setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)` on admin commands, and still check in code.
6. **Persistence:** replace `lib/polls.ts` Maps with SQLite (`better-sqlite3`) or Postgres + Drizzle (see [[Template - Next.js SaaS App]] for the Drizzle pattern). Reload open polls on `ClientReady`.
7. **Scheduled tasks** (daily posts, reminders): store due times in the DB and poll every minute; never rely on long `setTimeout`s surviving a restart ([[Background Jobs and Queues]]).
8. **Many servers (2,500+):** discord.js needs sharding (`ShardingManager`); also see verification and intent rules in [[Discord Bots Build Guide]].
9. **AI-powered replies:** call the model from the command handler with `deferReply` first ([[Claude API from TypeScript]]).

## Checklist
- [ ] Token only in `.env` / host secrets; `.env` in `.gitignore`; token reset if it ever leaked
- [ ] Only the `Guilds` intent (plus anything you can justify)
- [ ] `pnpm deploy:commands` run for the right target (guild for dev, global for prod)
- [ ] Every handler is inside the `try/catch` path and replies within 3 seconds (or defers)
- [ ] User-supplied text sent with `allowedMentions: { parse: [] }`
- [ ] Bot role permissions are the minimum needed (no Administrator)
- [ ] `pnpm test`, `pnpm check`, `pnpm build` green
- [ ] Container restarts on crash (`restart: unless-stopped`); logs rotate
- [ ] Privacy policy and terms URLs set in the Developer Portal before verification

## Build check (2026-11-28)
- **Tools:** Node 26.13.1, npm 11.20.0, pnpm 12.23.0 (`npx pnpm@12.23.0`), TypeScript 6.0.3, discord.js 14.28.1 (@discordjs/builders 1.15.0), zod 4.6.7, Vitest 5.1.2, Biome 2.6.9, tsx 4.23.15, @types/node 24.19.4. Docker is not installed.
- **Commands:** `pnpm install`, then `pnpm install --frozen-lockfile` from a clean folder; `pnpm typecheck`; `pnpm check`; `pnpm test`; `pnpm build`. Then `node --env-file-if-exists=.env dist/index.js` and `tsx --env-file=.env src/index.ts` with `.env` copied from `.env.example`. An offline script imported `dist/commands` and `dist/components` and called `toJSON()`. Finally `pnpm prune --prod` and a start, to copy the Docker runner stage.
- **Results:** type-check and build pass. 5 of 5 tests pass. Biome is clean after the fixes below. With the placeholder `.env` the bot exits with code 1 and prints `Invalid environment:` plus one line per bad variable. An empty `DISCORD_GUILD_ID` is accepted. The JSON for `/ping`, `/roll` and `/poll` builds offline (`/poll` has `contexts: [0]`, guild only), and the `poll` button handler is registered. With only production dependencies (discord.js, zod) installed, the bot still starts and stops at the env check.
- **Changes:**
  - Added `pnpm-workspace.yaml` with `allowBuilds`. Without it, pnpm 12 stops the install with `ERR_PNPM_IGNORED_BUILDS` (esbuild). The Dockerfile now copies this file too.
  - Added `"packageManager": "pnpm@12.23.0"`. pnpm 12 records it in the lockfile, and Corepack in the image needs it to pick a matching pnpm.
  - `biome.json`: changed `"recommended": true` to `"preset": "recommended"`, because 2.6.9 deprecates the old key. `biome migrate` suggested `"preset": "none"` here, which turns the rules off, so don't accept that.
  - Reformatted lines over 110 characters in `logger.ts`, `dice.ts`, `dice.test.ts`, `ping.ts`, `roll.ts`, `poll.ts`, `poll-vote.ts` and `package.json` to match `biome check`. The logic is unchanged.
  - `/poll`: changed `.setDMPermission(false)` to `.setContexts(InteractionContextType.Guild)`, because the builders typings mark the old method as deprecated.
  - The discord.js 14.28.1 typings confirm that `fetchReply` and `ephemeral` are deprecated. `withResponse` and `flags: MessageFlags.Ephemeral`, which the note already used, are the replacements.
- **Still unverified:** login, replies, buttons and autocomplete against Discord. No real token was used and `deploy:commands` was not run, so nothing was registered. Also unverified: `pnpm dev` watch mode, graceful shutdown, the Docker image and compose (no Docker here), and whether Corepack in `node:24-alpine` can fetch pnpm 12.23.0.

## Worked example
**Extend this template with a real feature: `/redeem` — buyers of your app enter their licence key and get a "Supporter" role** in your support server. It's the common pattern for a paid desktop app with a Discord community: verified buyers get a private help channel and beta builds. It touches every part of the template: a new command, env validation, persistence that survives restarts, permissions, an outside HTTP call within Discord's 3-second rule, and tests for the pure logic.

Decisions: the key is checked against your licence API (for example the `/v1/licences` endpoints added in [[Template - ASP.NET Core API]]'s worked example, plus a read-only `POST /v1/licences/verify` that doesn't use a seat); one key can be claimed by **one** Discord account; the bot stores only a SHA-256 of the key, never the key itself; replies are ephemeral so keys never show in the channel.

**Step 1 — env.** Add three variables to the `Env` object (in a new block; the existing `env.ts` stays as it is until you paste them in):

Not run — check before use.
```ts
// add inside z.object({ ... }) in src/env.ts
LICENCE_API_URL: z.url(),                                    // e.g. https://api.example.com
SUPPORTER_ROLE_ID: z.string().regex(/^\d{17,20}$/),
DATA_DIR: z.string().default("./data"),                      // mounted as a volume in Docker
```
and in `.env.example`: `LICENCE_API_URL=https://api.example.com`, `SUPPORTER_ROLE_ID=000000000000000000`, `DATA_DIR=./data`.

**Step 2 — persistence with `node:sqlite`.** Node 24 ships a built-in SQLite module, so there's no native build step (unlike `better-sqlite3`) and nothing to allow in `pnpm-workspace.yaml`. It still prints an "experimental" warning on some Node versions **(unverified for 24.x LTS)**.

Not run — check before use.
```ts
// src/lib/claims.ts
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export interface ClaimStore {
  ownerOf(keyHash: string): string | undefined;
  claim(keyHash: string, userId: string, now: number): void;
}

export function openClaimStore(dataDir: string): ClaimStore {
  mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(join(dataDir, "bot.db"));
  db.exec(`CREATE TABLE IF NOT EXISTS claims (
             key_hash TEXT PRIMARY KEY,
             user_id  TEXT NOT NULL,
             claimed_at INTEGER NOT NULL)`);
  const find = db.prepare("SELECT user_id FROM claims WHERE key_hash = ?");
  const insert = db.prepare("INSERT INTO claims (key_hash, user_id, claimed_at) VALUES (?, ?, ?)");
  return {
    ownerOf: (h) => (find.get(h) as { user_id: string } | undefined)?.user_id,
    claim: (h, u, now) => void insert.run(h, u, now),
  };
}
```

**Step 3 — pure redeem logic (testable without Discord).**

Not run — check before use.
```ts
// src/lib/redeem.ts
import { createHash } from "node:crypto";
import type { ClaimStore } from "./claims.js";

export type Verify = (key: string, signal: AbortSignal) => Promise<boolean>;
export type RedeemResult = "granted" | "already-yours" | "claimed-by-other" | "invalid" | "unavailable";

export function normaliseKey(input: string): string | null {
  const k = input.toUpperCase().replace(/[\s-]/g, "");
  return /^[0-9A-Z]{20,40}$/.test(k) ? k : null;
}

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

export async function redeem(
  rawKey: string, userId: string, store: ClaimStore, verify: Verify, now = Date.now(),
): Promise<RedeemResult> {
  const key = normaliseKey(rawKey);
  if (!key) return "invalid";
  const hash = hashKey(key);

  const owner = store.ownerOf(hash);
  if (owner === userId) return "already-yours";
  if (owner) return "claimed-by-other";

  try {
    const ok = await verify(key, AbortSignal.timeout(2_000));   // stay inside Discord's window
    if (!ok) return "invalid";
  } catch {
    return "unavailable";                                        // API down or slow: don't punish the user
  }
  store.claim(hash, userId, now);
  return "granted";
}

/** Real verifier: POST the key to your licence API. */
export function httpVerifier(baseUrl: string): Verify {
  return async (key, signal) => {
    const res = await fetch(new URL("/v1/licences/verify", baseUrl), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key, product: "mytray" }),
      signal,
    });
    if (res.status === 403 || res.status === 404) return false;
    if (!res.ok) throw new Error(`licence API ${res.status}`);
    return true;
  };
}
```

**Step 4 — the command.** It defers first (the API call plus a role change can take more than 3 s), checks it's in a guild, and gives the role.

Not run — check before use.
```ts
// src/commands/redeem.ts
import { InteractionContextType, MessageFlags, SlashCommandBuilder } from "discord.js";
import { env } from "../env.js";
import { openClaimStore } from "../lib/claims.js";
import { httpVerifier, redeem, type RedeemResult } from "../lib/redeem.js";
import { logger } from "../logger.js";
import type { SlashCommand } from "../types.js";

const store = openClaimStore(env.DATA_DIR);
const verify = httpVerifier(env.LICENCE_API_URL);

const messages: Record<RedeemResult, string> = {
  granted: "Thanks for buying! You now have the Supporter role.",
  "already-yours": "This key is already linked to you. Role refreshed.",
  "claimed-by-other": "This key is already linked to another Discord account. Contact support if that wasn't you.",
  invalid: "That key isn't valid. Check for typos (the dashes don't matter).",
  unavailable: "The licence server didn't answer. Please try again in a minute.",
};

export const redeemCommand: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("redeem")
    .setDescription("Link your licence key to get the Supporter role")
    .setContexts(InteractionContextType.Guild)
    .addStringOption((o) =>
      o.setName("key").setDescription("Your licence key, e.g. MYTRAY-XXXXX-XXXXX-…").setRequired(true).setMaxLength(64),
    ),
  cooldownSeconds: 20,   // with the API's own per-IP limit, stops key guessing
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    if (!interaction.inCachedGuild()) {
      await interaction.editReply("Use this inside the support server.");
      return;
    }
    const result = await redeem(interaction.options.getString("key", true), interaction.user.id, store, verify);
    if (result === "granted" || result === "already-yours") {
      await interaction.member.roles.add(env.SUPPORTER_ROLE_ID, "Licence redeemed");
    }
    logger.info("redeem", { user: interaction.user.id, result });   // never log the key
    await interaction.editReply(messages[result]);
  },
};
```
Then add `redeemCommand` to `src/commands/index.ts` (`[ping, roll, poll, redeemCommand]`), run `pnpm deploy:commands`, and restart.

**Step 5 — Discord setup.** In Server Settings → Roles, put the bot's role **above** "Supporter" (a bot can only assign roles below its own) and give it `Manage Roles`. No privileged intent is needed: the interaction carries the member. In Docker, add a volume so the claims survive rebuilds: `volumes: ["./data:/app/data"]` and `DATA_DIR=/app/data` in compose.

**Step 6 — tests.**

Not run — check before use.
```ts
// src/lib/redeem.test.ts
import { describe, expect, it } from "vitest";
import type { ClaimStore } from "./claims.js";
import { hashKey, normaliseKey, redeem } from "./redeem.js";

function memoryStore(): ClaimStore {
  const m = new Map<string, string>();
  return { ownerOf: (h) => m.get(h), claim: (h, u) => void m.set(h, u) };
}
const KEY = "MYTRAY-7K2QD-0X9VM-RT4PH-N8C3W";
const yes = async () => true;

describe("redeem", () => {
  it("grants once, then says already-yours for the same user", async () => {
    const s = memoryStore();
    expect(await redeem(KEY, "u1", s, yes)).toBe("granted");
    expect(await redeem(KEY.toLowerCase(), "u1", s, yes)).toBe("already-yours");
  });

  it("refuses a key another account already claimed", async () => {
    const s = memoryStore();
    await redeem(KEY, "u1", s, yes);
    expect(await redeem(KEY, "u2", s, yes)).toBe("claimed-by-other");
  });

  it("maps a slow or failing API to unavailable and stores nothing", async () => {
    const s = memoryStore();
    const boom = async () => { throw new Error("down"); };
    expect(await redeem(KEY, "u1", s, boom)).toBe("unavailable");
    expect(s.ownerOf(hashKey(normaliseKey(KEY)!))).toBeUndefined();
  });

  it("rejects junk without calling the API", async () => {
    let called = false;
    expect(await redeem("hello", "u1", memoryStore(), async () => ((called = true), true))).toBe("invalid");
    expect(called).toBe(false);
  });
});
```

**Watch for:** refunds — when the payment provider sends a refund webhook, your API should revoke the licence and the bot should remove the role (poll a `/revoked-since` endpoint every 10 minutes, or have the API call a small bot HTTP endpoint); and GDPR — the `claims` table links a Discord id to a purchase, so list it in your privacy policy and delete rows on request ([[GDPR and Data Protection for Small Apps]]).

## What great looks like
Added 2026-12-01; not part of the 2026-11-28 build check.

- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build` pass in CI; the command registration script runs in CI against nothing (dry run) or only on release.
- [ ] `Guilds` is the only intent unless a feature needs more, and the README says which feature needs each extra intent.
- [ ] Every interaction is acknowledged within 3 seconds; anything slow calls `deferReply()` first.
- [ ] Every handler runs inside the central `try/catch`; users get one ephemeral sentence, logs get the stack and the interaction id.
- [ ] `allowedMentions: { parse: [] }` on the client, so user-supplied text can never ping `@everyone` or roles.
- [ ] Commands have descriptions, option descriptions, sensible `setDefaultMemberPermissions`, and a runtime permission check on destructive actions.
- [ ] State that matters (polls, reminders, settings) is in a database, not in memory, and survives a restart.
- [ ] Token only in env / secret store; `.env` git-ignored; token rotation steps documented.
- [ ] Graceful shutdown destroys the client and closes the database on SIGTERM.
- [ ] Python alternative considered: [[Template - discord.py Bot]] if the team or backend is Python.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Registering commands on every `ready` event | Rate limits, slow global propagation, duplicate commands | Separate `deploy:commands` script; guild for dev, global on release |
| `GatewayIntentBits.MessageContent` / all intents "just in case" | Needs approval at scale; collects data you do not need | `Guilds` only; add per feature |
| discord.js v13 snippets (`MessageEmbed`, `Intents.FLAGS`, `client.on('message')`) | Do not compile on v14 | `EmbedBuilder`, `GatewayIntentBits`, `interactionCreate` |
| `interaction.reply` after `deferReply` | "InteractionAlreadyReplied" | `editReply` / `followUp` after a defer |
| Button `customId` without a prefix or state | Collisions, cannot route after restart | `prefix:entityId` matched in `components/` |
| `setDefaultMemberPermissions` as the only check | Server admins can override it | Check `memberPermissions` at runtime too |
| Storing poll votes in a `Map` | Lost on restart, double votes across shards | Database with a unique `(poll, user)` key |
| Logging `interaction` objects | Huge logs, may include user data | Log ids and command names only |
| `process.on('uncaughtException', () => {})` | Swallows real crashes | Log and exit; let the supervisor restart |

## Pitfalls
| Problem | Fix |
|---|---|
| `ERR_PNPM_IGNORED_BUILDS` on install (pnpm 11+) | Keep `allowBuilds: { esbuild: true }` in `pnpm-workspace.yaml` (or run `pnpm approve-builds esbuild`). |
| `setDMPermission` deprecated | Use `.setContexts(InteractionContextType.Guild)` (done). |
| "The application did not respond" | Handler threw before replying, or took > 3 s. Use the central `try/catch` and `deferReply()` for slow work. |
| Commands don't appear | `deploy:commands` not run, wrong `DISCORD_CLIENT_ID`, bot invited without `applications.commands` scope, or global commands still propagating. Use a guild ID while developing. |
| Every command shows twice | Registered both globally and to the guild. Clear one set with an empty `body`. |
| `Used disallowed intents` on login | Requested a privileged intent (MessageContent, GuildMembers, GuildPresences) not enabled in the portal. Remove it or enable it. |
| `ERR_MODULE_NOT_FOUND` for `./commands/index` | ESM + NodeNext needs `.js` on relative imports. |
| `Interaction has already been acknowledged` | Replied twice. Use `editReply`/`followUp` after the first `reply`/`deferReply`. |
| Buttons stop working after restart | State was in memory. Persist it, or make `customId` carry everything the handler needs. |
| `ephemeral: true` deprecation warning | Use `flags: MessageFlags.Ephemeral` (done). |
| `fetchReply` deprecation warning | Use `withResponse: true` and read `response.resource?.message` (done). |
| Rate-limited (429) | discord.js queues REST calls; avoid loops that edit messages many times per second. |

## FAQ
**Why discord.js and not Discord.Net (C#)?**
discord.js has the biggest community, the fastest updates when Discord changes the API, and the most examples. If the bot must share code with your .NET apps, Discord.Net or NetCord are fine; the shape (commands folder, central handler, registration script) carries over. See [[Discord Bots Build Guide]].

**Guild or global commands?**
Guild while developing (updates appear instantly); global for production (one registration for every server). Never both at once, or every command shows twice.

**Do I need the Message Content intent?**
No, not for slash commands, buttons, select menus or modals. It's privileged, needs justification at verification, and most bots don't need it.

**Where should I host it?**
A small VPS with Docker (the compose file here) is the cheapest always-on option; a PaaS with a worker process also works. Free tiers that sleep will drop the gateway connection. See [[Deploying Backends Docker PaaS and VPS]].

**How do I store data that survives restarts?**
SQLite on a mounted volume is enough for one bot process — the [[#Worked example]] uses Node's built-in `node:sqlite`. Move to Postgres when you shard or run more than one process.

**Why do I get "The application did not respond"?**
The first reply didn't arrive within 3 seconds. Call `deferReply()` before slow work (API calls, DB, AI), then `editReply()`.

**How do I keep the token safe?**
Only in `.env` locally and the host's secret store in production; never in Git, logs or screenshots. If it leaks, reset it in the Developer Portal at once — GitHub secret scanning also reports Discord tokens to Discord, which may reset them for you **(unverified)**.

**Can the bot sell things?**
Discord has its own monetisation (premium apps/SKUs) with its own rules and fees; or sell outside Discord and link purchases as in the worked example. Fees, eligibility, the price-parity rule and entitlement code: [[Discord Bot Monetisation and Growth]]. Current policy: [[Discord Bots Build Guide]] and [[Platform Policies and Guidelines Directory]].

## Unverified / changes fast
- `withResponse` / `response.resource?.message` and `flags: MessageFlags.Ephemeral` type-check against 14.28.1, but their runtime behaviour against Discord is **unverified** (not run with a real token).
- `npm view typescript` returned 7.0.2 as `latest` during the build check. `^6.0.3` stays on 6.0.3; TypeScript 7 is **untested** here.
- Discord's privileged-intent and verification thresholds change; current rules in [[Discord Bots Build Guide]].
- discord.js v15 status: not on npm `latest` as of 2026-11-28 (latest is 14.28.1).

## Real-world references
- [[Reference Repos - Backends and APIs]] — bot and API backends to compare structure and persistence with.
- [[Platform Policies and Guidelines Directory]] — Discord Developer Terms and Developer Policy links.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — token leaks and why the bot stores only key hashes.
- [[Blogs, Newsletters and Communities]] — where Discord API changes get announced and discussed.
- https://discord.js.org/docs — discord.js API reference (builders, interactions, `MessageFlags`).
- https://discordjs.guide/ — official guide: command handling, deployment, buttons, modals.
- https://discord.com/developers/docs/interactions/receiving-and-responding — response deadlines and interaction tokens.
- https://nodejs.org/api/sqlite.html — `node:sqlite` `DatabaseSync` used in the worked example.

## Sources
- `npm view` on 2026-11-28 — discord.js 14.28.1 (Node `>=18`), @discordjs/rest 2.6.3, tsx 4.23.15, typescript 6.0.3, zod 4.6.7, vitest 5.1.2, @biomejs/biome 2.6.9
- https://discordjs.guide/creating-your-bot/command-deployment.html — REST `put` to guild vs global routes (from knowledge, **unverified** this month)
- https://discord.com/developers/docs/interactions/receiving-and-responding — 3-second initial response, 15-minute token (from knowledge)

## Related
- [[Discord Bots Build Guide]] · [[Telegram and Slack Bots Build Guide]] · [[Teams, WhatsApp Bots and Kick Streamer Tools Build Guide]]
- [[Deploying Backends Docker PaaS and VPS]] · [[Docker and Dev Containers for Local Development]] · [[Observability Logs Metrics Traces and Uptime]]
- [[TypeScript Essentials for Apps]] · [[JavaScript Runtimes - Node, Bun and Deno]] · [[Cookbook - TypeScript and Node Everyday Tasks]]
- [[Claude API from TypeScript]] · [[Background Jobs and Queues]] · [[Template - TypeScript Monorepo]]
- [[Template - Discord Activity]] — a web app or game inside Discord (Embedded App SDK + WebSocket rooms)
