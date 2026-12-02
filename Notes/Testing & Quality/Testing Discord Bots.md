---
created: 2026-12-01
updated: 2026-12-01
tags: [testing, discord, bots, discord-js, discord-py, vitest, pytest, quality]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "How to test a Discord bot properly: keep command logic out of the gateway, unit-test handlers with fake interactions in discord.js 14 (Vitest) and discord.py 2.7 (pytest), validate command registration JSON against Discord's limits, test the 3-second acknowledge rule, permissions and role hierarchy, rate limits, persistence and time-based rewards, then a staging bot, a test guild and a scripted smoke checklist instead of forbidden self-bot automation."
use-when: ["writing tests for a discord.js, discord.py, Discord.Net or NetCord bot", "checking slash command definitions before deploying them", "testing moderation, economy, ticket or reminder features without a live Discord connection", "setting up a staging bot, test guild and release smoke test", "reviewing an AI-written bot that was never tested beyond 'it replied once'"]
stack: [typescript, discord-js, vitest, python, discord-py, pytest, csharp, netcord, discord-net, sqlite, postgres]
level: intermediate
verified: 2026-12-01
---

# Testing Discord Bots

A Discord bot is a backend service whose UI lives inside someone else's app. Most bugs come from four places: command logic (wrong maths, wrong permission checks), Discord's contract (limits, the 3-second acknowledgement window, ephemeral flags, custom-id lengths), shared state (two people claiming the same reward, the bot restarting mid-operation), and deployment (commands not registered, missing intents, missing channel permissions). Each has a cheap test. The live Discord connection is the one thing you cannot automate well, and you should not try: Discord's terms forbid automating user accounts ("self-bots"), and bots cannot invoke other bots' slash commands.

> [!summary] TL;DR
> - **Shape:** pure logic (no `discord.js`/`discord.py` imports) → handlers tested with **fake interactions** → registration JSON validated against Discord limits → persistence tests on a real SQLite/Postgres → **staging bot in a test guild** with a written smoke checklist. No self-bots.
> - Versions checked 2026-12-01: **discord.js 14.28.1** (npm), **discord.py 2.7.1** and **dpytest 0.7.0** (PyPI), **Discord.Net 3.20.2** and **NetCord 1.0.0-beta.30** (NuGet), **Vitest 5.1.2**, **pytest 9.2.0**, **pytest-asyncio 1.5.0**.
> - Test the **contract** in CI: names 1–32 lowercase, descriptions 1–100, ≤ 25 options and choices, `custom_id` ≤ 100, message content ≤ 2,000, embed totals ≤ 6,000. A failing deploy is cheaper as a failing test.
> - Test the **3-second rule**: any handler that awaits I/O must `deferReply` first. Assert call order with mocks.
> - Test **concurrency** for anything with money, items or cooldowns: 20 parallel `/daily` claims must pay once (atomic SQL, see [[Integration Tests with SQLite and Testcontainers]]).
> - Use a **separate application (token) for staging**, guild-scoped command registration for instant updates, and a smoke checklist run before every production deploy.

## Use this note when

- You are building or maintaining a Discord bot in TypeScript, Python or C# and want a test suite that catches real bugs.
- An AI assistant wrote the bot and you need to verify it (see "Make an AI agent prove its work" in [[Solo Developer Testing Strategy]]).
- You are about to deploy command changes and want them checked first.
- **Read instead:** building the bot → [[Discord Bots Build Guide]] and [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]]; starter projects → [[Template - Discord Bot]] and [[Template - discord.py Bot]]; abuse and permission design → [[Discord Bot Security, Permissions and Abuse Prevention]]; load and sharding → [[Load and Soak Testing for Backends]] and [[Discord Bot Architecture and Scaling]]; message and component design → [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

## 1. What breaks in Discord bots

| Failure | Typical cause | Cheapest test |
|---|---|---|
| "The application did not respond" | Slow I/O before replying; exception before reply | Handler unit test asserting `deferReply` before I/O; error-path test |
| Command deploy rejected | Uppercase name, 101-char description, 26 choices | Registration JSON validator in CI |
| Wrong person can run a mod command | Permission check missing or checks the wrong member | Handler test with a member lacking permissions |
| Bot can't act on a role | Role hierarchy (bot's top role below target) | Pure function test for hierarchy rules |
| Double rewards / duplicated items | Read-modify-write race | Concurrent claim test on a real DB |
| Daily reward resets at the wrong time | Time zones, DST, `Date.now()` in logic | Fake clock tests across midnight and DST |
| Message fails to send | Content > 2,000 chars, embed > 6,000, empty field value | Builder tests with long inputs |
| Buttons stop working after restart | In-memory collectors | Persistent `custom_id` routing test |
| Works in dev, silent in prod | Missing privileged intent (Message Content), missing channel permission | Startup self-check + smoke checklist |
| Crash loop on one bad guild config | Unvalidated JSON from the dashboard | Schema validation tests (Zod / Pydantic) |
| Rate limited (429) | Bulk role edits, loops of messages | Queue tests; never loop REST calls without a limiter |

## 2. The test shape

```mermaid
flowchart TB
    L[Pure logic: cooldowns, economy maths, parsing, permissions rules] -->|most tests| U[Unit tests, no Discord library]
    H[Command handlers] -->|fake interaction| HT[Handler tests]
    R[Command definitions] -->|toJSON| V[Registration validator + snapshot]
    D[(Database)] --> IT[Integration tests on real SQLite/Postgres]
    S[Staging bot + test guild] --> SM[Smoke checklist, by hand, before each deploy]
```

Rough split for a typical community bot: 60% pure logic, 25% handlers, 10% persistence, 5% registration. The staging smoke run is manual and short (10–15 minutes).

### Structure your code so it can be tested

```
src/
  domain/          # no discord imports: cooldowns.ts, economy.ts, permissions.ts, parse-duration.ts
  services/        # DB access, external APIs, behind interfaces
  commands/        # thin: read options, call domain/services, format reply
  discord/         # client setup, router, registration
tests/
  domain/*.test.ts
  commands/*.test.ts
  registration.test.ts
  db/*.test.ts
```

Handlers receive their dependencies (`db`, `clock`, `logger`) as parameters or from a small container, so tests pass fakes.

## 3. Discord contract limits to test (check against current docs)

| Thing | Limit | Source status |
|---|---|---|
| Slash command name / option name | 1–32 chars, lowercase, letters/digits/`-`/`_` (Unicode letters allowed) | Discord API docs (not re-fetched 2026-12-01) |
| Command / option description | 1–100 chars | Same |
| Options per command | 25 | Same |
| Choices per option | 25 | Same |
| Autocomplete results | 25 | Same |
| Global chat-input commands per app | 100 (**unverified** current value) | Same |
| Message content | 2,000 chars | Same |
| Embeds per message | 10 | Same |
| Embed title / description / fields / field name / field value / footer / author | 256 / 4,096 / 25 / 256 / 1,024 / 2,048 / 256 | Same |
| Total characters across all embeds in a message | 6,000 | Same |
| `custom_id` | 1–100 chars | Same |
| Button label | 80 chars | Same |
| Select menu options | 25 | Same |
| Interaction initial response | within **3 seconds** | Same |
| Interaction token for follow-ups | **15 minutes** | Same |

Components V2 (layout components) have their own limits on total components per message (**unverified**: 40); check [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

## 4. TypeScript: discord.js 14 + Vitest

Ran on 2026-12-01 with discord.js 14.28.1, Vitest 5.1.2 and Node 26.13.1 (Windows): 5 tests passed (registration validator on the real builders, handler permission check, defer-before-I/O order, long-reason truncation, cooldown boundary). The type declarations in that version mark `setDMPermission` as deprecated, so the example uses `setContexts(InteractionContextType.Guild)`. Vitest strips types without checking them; run `tsc --noEmit` in CI as well.

### 4.1 Domain logic and a thin command

```ts
// src/domain/cooldown.ts — no Discord imports
export function cooldownLeftMs(lastUsedMs: number | undefined, nowMs: number, cooldownMs: number): number {
  if (lastUsedMs === undefined) return 0;
  return Math.max(0, lastUsedMs + cooldownMs - nowMs);
}

export function truncate(text: string, max: number): string {
  return text.length <= max ? text : text.slice(0, max - 1) + "…";
}
```

```ts
// src/commands/warn.ts
import {
  SlashCommandBuilder, PermissionFlagsBits, MessageFlags, InteractionContextType,
  type ChatInputCommandInteraction,
} from "discord.js";
import { truncate } from "../domain/cooldown.js";

export interface WarnStore {
  addWarning(guildId: string, userId: string, moderatorId: string, reason: string): Promise<number>; // returns total
}

export const data = new SlashCommandBuilder()
  .setName("warn")
  .setDescription("Warn a member and record it")
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
  .setContexts(InteractionContextType.Guild)          // setDMPermission is deprecated in 14.28
  .addUserOption((o) => o.setName("member").setDescription("Who to warn").setRequired(true))
  .addStringOption((o) => o.setName("reason").setDescription("Why").setRequired(true).setMaxLength(500));

export async function execute(i: ChatInputCommandInteraction, store: WarnStore): Promise<void> {
  // Default member permissions can be overridden by server admins, so check again at run time.
  if (!i.inGuild() || !i.memberPermissions?.has(PermissionFlagsBits.ModerateMembers)) {
    await i.reply({ content: "You need the Moderate Members permission.", flags: MessageFlags.Ephemeral });
    return;
  }
  const target = i.options.getUser("member", true);
  const reason = i.options.getString("reason", true);
  if (target.id === i.user.id) {
    await i.reply({ content: "You can't warn yourself.", flags: MessageFlags.Ephemeral });
    return;
  }
  await i.deferReply({ flags: MessageFlags.Ephemeral });           // before any I/O
  const total = await store.addWarning(i.guildId, target.id, i.user.id, reason);
  await i.editReply(truncate(`Warned <@${target.id}> (${total} total). Reason: ${reason}`, 2000));
}
```

### 4.2 Fake interaction helper

```ts
// tests/fakes.ts — a minimal stand-in. Only implement what handlers use.
import { vi } from "vitest";
import { PermissionsBitField, type ChatInputCommandInteraction } from "discord.js";

export function fakeInteraction(opts: {
  userId?: string; guildId?: string | null; perms?: bigint[];
  users?: Record<string, { id: string }>; strings?: Record<string, string>;
}) {
  const replies: unknown[] = [];
  const i = {
    user: { id: opts.userId ?? "100" },
    guildId: opts.guildId === undefined ? "900" : opts.guildId,
    inGuild() { return this.guildId !== null; },
    memberPermissions: new PermissionsBitField(opts.perms ?? []),
    options: {
      getUser: (name: string, required?: boolean) => {
        const u = opts.users?.[name];
        if (!u && required) throw new Error(`missing user option ${name}`);
        return u ?? null;
      },
      getString: (name: string, required?: boolean) => {
        const s = opts.strings?.[name];
        if (s === undefined && required) throw new Error(`missing string option ${name}`);
        return s ?? null;
      },
    },
    reply: vi.fn(async (r: unknown) => { replies.push(r); }),
    deferReply: vi.fn(async () => {}),
    editReply: vi.fn(async (r: unknown) => { replies.push(r); }),
    followUp: vi.fn(async (r: unknown) => { replies.push(r); }),
  };
  return { i: i as unknown as ChatInputCommandInteraction, raw: i, replies };
}
```

### 4.3 Handler tests

```ts
// tests/commands/warn.test.ts
import { describe, it, expect, vi } from "vitest";
import { PermissionFlagsBits } from "discord.js";
import { execute } from "../../src/commands/warn.js";
import { fakeInteraction } from "../fakes.js";
import { cooldownLeftMs } from "../../src/domain/cooldown.js";

describe("/warn", () => {
  it("refuses members without Moderate Members", async () => {
    const store = { addWarning: vi.fn() };
    const { i, raw } = fakeInteraction({ perms: [], users: { member: { id: "200" } }, strings: { reason: "spam" } });
    await execute(i, store);
    expect(store.addWarning).not.toHaveBeenCalled();
    expect(raw.reply).toHaveBeenCalledWith(expect.objectContaining({ content: expect.stringContaining("Moderate Members") }));
  });

  it("defers before touching the database", async () => {
    const store = { addWarning: vi.fn(async () => 3) };
    const { i, raw } = fakeInteraction({
      perms: [PermissionFlagsBits.ModerateMembers], users: { member: { id: "200" } }, strings: { reason: "spam" },
    });
    await execute(i, store);
    expect(raw.deferReply.mock.invocationCallOrder[0])
      .toBeLessThan(store.addWarning.mock.invocationCallOrder[0]);
    expect(raw.editReply).toHaveBeenCalledWith(expect.stringContaining("3 total"));
  });

  it("keeps the reply under 2,000 characters", async () => {
    const store = { addWarning: vi.fn(async () => 1) };
    const { i, raw } = fakeInteraction({
      perms: [PermissionFlagsBits.ModerateMembers], users: { member: { id: "200" } }, strings: { reason: "x".repeat(5000) },
    });
    await execute(i, store);
    const text = raw.editReply.mock.calls[0][0] as string;
    expect(text.length).toBeLessThanOrEqual(2000);
  });
});

describe("cooldownLeftMs", () => {
  it("is zero exactly at the boundary", () => {
    expect(cooldownLeftMs(0, 60_000, 60_000)).toBe(0);
    expect(cooldownLeftMs(0, 59_999, 60_000)).toBe(1);
  });
});
```

### 4.4 Registration validator (runs on the real builders)

```ts
// tests/registration.test.ts — validate every command's JSON before it reaches Discord.
import { describe, it, expect } from "vitest";
import * as warn from "../src/commands/warn.js";

const commands = [warn.data];   // import all command modules here (or glob them)
const NAME = /^[-_\p{L}\p{N}]{1,32}$/u;

type Opt = { name: string; description?: string; choices?: unknown[]; options?: Opt[] };

function check(o: Opt, path: string, errors: string[]) {
  if (!NAME.test(o.name) || o.name !== o.name.toLowerCase()) errors.push(`${path}: bad name "${o.name}"`);
  if (o.description !== undefined && (o.description.length < 1 || o.description.length > 100))
    errors.push(`${path}: description length ${o.description.length}`);
  if ((o.choices?.length ?? 0) > 25) errors.push(`${path}: ${o.choices!.length} choices`);
  if ((o.options?.length ?? 0) > 25) errors.push(`${path}: ${o.options!.length} options`);
  for (const sub of o.options ?? []) check(sub, `${path}.${sub.name}`, errors);
}

describe("command registration", () => {
  it("every command passes Discord's limits", () => {
    const errors: string[] = [];
    const names = new Set<string>();
    for (const c of commands) {
      const json = c.toJSON() as unknown as Opt;
      if (names.has(json.name)) errors.push(`duplicate command ${json.name}`);
      names.add(json.name);
      check(json, json.name, errors);
    }
    expect(errors).toEqual([]);
  });
});
```

Also snapshot the full JSON (`expect(commands.map(c => c.toJSON())).toMatchSnapshot()`) so any change to what you deploy shows up in review ([[Snapshot Testing with Verify]] covers Vitest snapshots).

## 5. Python: discord.py 2.7 + pytest

Ran on 2026-12-01 with discord.py 2.7.1, pytest 9.2.0 and pytest-asyncio 1.5.0 on Python 3.15.0 (Windows): 4 tests passed (first claim, cooldown refusal with the time left, 20 concurrent claims paying once, and the callback test through the real `app_commands` command object).

### 5.1 A cog with injected clock and store

```python
# bot/daily.py
import asyncio
import sqlite3
import time
from dataclasses import dataclass
from typing import Callable

import discord
from discord import app_commands
from discord.ext import commands

DAY = 24 * 60 * 60
REWARD = 100

@dataclass
class ClaimResult:
    paid: bool
    balance: int
    wait_seconds: int = 0

class DailyStore:
    """SQLite store. One UPDATE decides the claim atomically, so concurrent claims pay once."""
    def __init__(self, path: str = ":memory:"):
        self.db = sqlite3.connect(path, check_same_thread=False, isolation_level=None)
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.execute("""CREATE TABLE IF NOT EXISTS wallets(
            guild_id INTEGER, user_id INTEGER, balance INTEGER NOT NULL DEFAULT 0,
            last_claim INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (guild_id, user_id))""")
        self.lock = asyncio.Lock()

    async def claim(self, guild_id: int, user_id: int, now: int) -> ClaimResult:
        async with self.lock:   # one writer for this connection; the SQL is also atomic on its own
            return await asyncio.to_thread(self._claim, guild_id, user_id, now)

    def _claim(self, guild_id: int, user_id: int, now: int) -> ClaimResult:
        self.db.execute("INSERT OR IGNORE INTO wallets(guild_id, user_id) VALUES (?, ?)", (guild_id, user_id))
        cur = self.db.execute(
            """UPDATE wallets SET balance = balance + ?, last_claim = ?
               WHERE guild_id = ? AND user_id = ? AND last_claim <= ?""",
            (REWARD, now, guild_id, user_id, now - DAY))
        bal, last = self.db.execute(
            "SELECT balance, last_claim FROM wallets WHERE guild_id = ? AND user_id = ?",
            (guild_id, user_id)).fetchone()
        if cur.rowcount == 1:
            return ClaimResult(True, bal)
        return ClaimResult(False, bal, wait_seconds=max(0, last + DAY - now))

class Daily(commands.Cog):
    def __init__(self, store: DailyStore, clock: Callable[[], float] = time.time):
        self.store = store
        self.clock = clock

    @app_commands.command(name="daily", description="Claim your daily coins")
    @app_commands.guild_only()
    async def daily(self, interaction: discord.Interaction) -> None:
        result = await self.store.claim(interaction.guild_id, interaction.user.id, int(self.clock()))
        if result.paid:
            await interaction.response.send_message(f"+{REWARD} coins. Balance: {result.balance}")
        else:
            hours, rem = divmod(result.wait_seconds, 3600)
            await interaction.response.send_message(
                f"Already claimed. Try again in {hours}h {rem // 60}m.", ephemeral=True)
```

### 5.2 Tests

```python
# tests/test_daily.py
import asyncio
from unittest.mock import AsyncMock, MagicMock

import pytest

from bot.daily import DAY, REWARD, Daily, DailyStore

def fake_interaction(guild_id=1, user_id=42):
    i = MagicMock()
    i.guild_id = guild_id
    i.user.id = user_id
    i.response.send_message = AsyncMock()
    return i

@pytest.mark.asyncio
async def test_first_claim_pays():
    store = DailyStore()
    r = await store.claim(1, 42, now=10 * DAY)
    assert r.paid and r.balance == REWARD

@pytest.mark.asyncio
async def test_second_claim_same_day_is_refused_with_wait_time():
    store = DailyStore()
    await store.claim(1, 42, now=10 * DAY)
    r = await store.claim(1, 42, now=10 * DAY + 3600)
    assert not r.paid and r.wait_seconds == DAY - 3600

@pytest.mark.asyncio
async def test_concurrent_claims_pay_once():
    store = DailyStore()
    results = await asyncio.gather(*(store.claim(1, 42, now=10 * DAY) for _ in range(20)))
    assert sum(r.paid for r in results) == 1
    assert results[-1].balance == REWARD

@pytest.mark.asyncio
async def test_slash_callback_replies_ephemeral_when_on_cooldown():
    store = DailyStore()
    now = [10 * DAY]
    cog = Daily(store, clock=lambda: now[0])
    first = fake_interaction()
    await cog.daily.callback(cog, first)       # call the real command's callback
    second = fake_interaction()
    now[0] += 60
    await cog.daily.callback(cog, second)
    args, kwargs = second.response.send_message.call_args
    assert "Already claimed" in args[0] and kwargs.get("ephemeral") is True
```

Notes:

- `cog.daily` is an `app_commands.Command`; `.callback` is your original coroutine. Calling it skips Discord's checks (`guild_only`, permission decorators), so test those decorators separately (inspect `cog.daily.guild_only` / `default_permissions`) or through the error handler.
- For prefix (`!`) commands, **dpytest 0.7.0** drives a fake gateway and lets you assert on sent messages (`dpytest.message("!ping")`, `dpytest.verify().message().content("pong")`). Its slash-command support is limited (**unverified** in 0.7.0); prefer direct callback tests for app commands.
- pytest-asyncio 1.5 warns when `asyncio_default_fixture_loop_scope` is unset; add `asyncio_default_fixture_loop_scope = "function"` under `[tool.pytest.ini_options]` in `pyproject.toml`.
- In-memory SQLite is fine for logic; run the same tests against Postgres with Testcontainers when production uses Postgres ([[Integration Tests with SQLite and Testcontainers]]).

## 6. C#: NetCord or Discord.Net

The same rules apply: keep handlers thin, put logic in services, and test services with xUnit v3 ([[Unit Testing in .NET]]). Both libraries' interaction types are hard to construct in tests, so define your own small interface (`IReplyTarget` with `ReplyAsync`, `DeferAsync`, `EditAsync`) and adapt the library type in production. NetCord is still pre-1.0 (1.0.0-beta.30 on NuGet, 2026-12-01): pin the exact version and re-run tests on every bump.

## 7. Things worth a dedicated test

| Area | Test |
|---|---|
| Permissions | Member without the permission; admin override; command used in DMs when `guild_only` |
| Role hierarchy | Pure function: `canManage(botTopRolePosition, targetRolePosition)`; bot cannot assign a role at or above its own |
| Persistent components | `custom_id` encodes action + id (`ticket:close:123`); router parses it after a restart; ids ≤ 100 chars |
| Modals | Validation of submitted values; empty optional fields |
| Time | Fake clock across midnight UTC, DST change in the guild's configured time zone, leap day |
| Scheduling | Reminders due while the bot was offline fire once after restart |
| Rate limits | Bulk operations go through a queue with a concurrency cap; test the queue with a fake REST client that returns 429 + `retry_after` |
| Localisation | Every locale has every key; long translations still fit limits |
| Config | Per-guild settings validated with a schema; invalid JSON from the dashboard is rejected, not crashed on |
| Sharding | Pure function that maps `guild_id` to shard: `(guild_id >> 22) % shard_count` |
| Error path | Handler that throws still sends an ephemeral "Something went wrong" and logs with the interaction id |

## 8. Staging bot, test guild and smoke checklist

- **Separate application** in the Developer Portal for staging, with its own token stored in your secret manager (never in the repo). Same code, different env.
- **Test guild** with: a channel the bot cannot see, a role above the bot, a member without permissions (an alt account you control, used by hand only), threads, a forum channel, and a voice channel if relevant.
- **Register commands per guild** in staging (instant), globally in production.
- **Startup self-check** log line: intents enabled, number of guilds, commands registered, DB reachable, missing permissions per configured channel.

Smoke checklist (10–15 minutes, before every production deploy; copy into [[Beta Testing and Manual QA]] format):

- [ ] Every slash command appears with the right description and options.
- [ ] Each command's happy path works in a text channel and a thread.
- [ ] A member without permissions gets a polite ephemeral refusal.
- [ ] Buttons and selects from a message sent **before** the deploy still work.
- [ ] Long input (2,000-char reason, emoji, RTL text) does not crash.
- [ ] The bot handles a channel it cannot post in (clear error, no crash loop).
- [ ] Restart the bot mid-operation (reminder pending, ticket open): state survives.
- [ ] Logs show no unhandled rejections or tracebacks during the run.

## What great looks like

- [ ] Domain logic has no Discord imports and most of the tests.
- [ ] Every command handler has a fake-interaction test for: happy path, missing permission, bad input, error path.
- [ ] Registration JSON validated and snapshotted in CI.
- [ ] I/O happens only after `deferReply`; asserted in tests.
- [ ] Concurrency test for every reward, purchase or inventory change.
- [ ] Fake clock for all time-based features.
- [ ] Persistent component routing tested across a simulated restart.
- [ ] Staging application + test guild + smoke checklist before each deploy.
- [ ] No self-bot automation; no tests against production guilds.
- [ ] CI runs on every PR ([[Solo Developer Testing Strategy]] has the GitHub Actions job).

## Worked example 1: a TypeScript moderation bot (`/warn`, `/timeout`, ticket buttons)

The bot from section 4 grows a `/timeout` command and ticket buttons. Tests added, in order of value:

1. `domain/duration.ts` parses "10m", "2h", "1d"; property test that `format(parse(x)) === x` for valid inputs and rejection above Discord's 28-day timeout maximum (**unverified** current maximum; check docs) using fast-check ([[Property-Based Testing and Fuzzing]]).
2. `domain/hierarchy.ts` with a table test: moderator role position vs target, bot position vs target, owner target always refused.
3. `/timeout` handler: refuses self, refuses bots, refuses when the target outranks the bot, defers before the API call, and reports Discord API errors (50013 Missing Permissions) as a readable message. The `GuildMember.timeout` call is behind a `ModerationApi` interface so the test can make it throw a fake `DiscordAPIError` shape.
4. Ticket buttons: `custom_id` format `ticket:close:<ticketId>`; a router test feeds a fake `ButtonInteraction` with that id and asserts the ticket service received `close(ticketId)`; a second test feeds `ticket:close:` + 200 chars and asserts it is rejected.
5. Registration validator covers the new commands automatically.

CI: `vitest run` (unit + handlers) on every PR, Postgres integration tests via Testcontainers on main, then deploy to staging, smoke checklist, then production.

## Worked example 2: a Python economy bot (daily rewards, shop, leaderboard)

The `/daily` cog from section 5 is part of an economy bot with a shop and a leaderboard. The risky parts are money and time.

| Risk | Test |
|---|---|
| Double claim | `test_concurrent_claims_pay_once` (20 parallel claims) |
| Buying with insufficient balance under concurrency | 10 parallel `buy(item, price=60)` with balance 100 → exactly 1 succeeds; balance never negative (`CHECK (balance >= 0)` in SQL) |
| Streak bonus across DST | Guild time zone `Europe/London`; claims at 23:30 before and 00:30 after the October change count as consecutive days |
| Leaderboard ties and pagination | 26 users with equal balances: stable order, pages of 10, last page 6 |
| Shop item list exceeds 25 select options | Pagination or autocomplete; test 30 items |
| Admin "give coins" abuse | Only users with Manage Server; amounts capped; audit row written |

For a bot with Roblox or game-server integration (linking accounts, granting in-game items), add contract tests for the webhook or API between bot and game ([[Contract Testing Between App and Your Own API]]) and an idempotency test: the same grant request twice must grant once.

## Common AI mistakes

| AI-generated mistake | Why it is wrong | Fix |
|---|---|---|
| "Tested" by running the bot and typing one command | Misses permissions, concurrency, limits, errors | Unit + handler + registration tests |
| Tests call Discord's real API with a token in CI | Flaky, leaks tokens, risks bans | Fakes; staging bot by hand |
| Suggests a self-bot or user-token automation for E2E tests | Against Discord's terms; account bans | Staging bot + manual smoke |
| Uses `ephemeral: true` in new discord.js code | Deprecated in favour of `flags: MessageFlags.Ephemeral` in recent 14.x (**unverified** exact version) | Use flags |
| `await db...` before `deferReply` | "Application did not respond" under load | Defer first; test order |
| Read-then-write balance in two queries | Double spending | Single atomic UPDATE with condition |
| `Date.now()` / `time.time()` inside logic | Untestable time bugs | Inject a clock |
| Collectors for buttons | Break after restart | Persistent `custom_id` routing |
| Mocks every Discord type deeply | Brittle tests that test the mocks | Thin handlers, own interfaces, fake only what is used |
| Ignores the registration JSON | Deploy fails or silently drops commands | Validator + snapshot |

## FAQ

**Can I run end-to-end tests against Discord automatically?** Not with user accounts (self-bots are against Discord's terms). You can script your **own bot** to post and read messages in a test channel for message-based features, but slash commands and buttons need a human. Keep the manual smoke short.

**Should I mock discord.js or use a library like discord.js-mock?** Community mocking libraries exist but lag behind releases (**unverified** maintenance status). A hand-written fake with only the fields your handlers use is more stable.

**How do I test intents and permissions at startup?** Write a startup check that logs which privileged intents are enabled and which configured channels the bot cannot send to; test the check's pure logic, and read its output in the smoke run.

**What about load?** Most bots are I/O-bound; test your queue and database under concurrency. For large bots, see [[Discord Bot Architecture and Scaling]] and [[Load and Soak Testing for Backends]] (spike-testing a bot backend).

**How do I keep test data realistic?** Use builders for guilds, members and roles ([[Test Data - Builders, Factories, Fixtures and Seeding]]).

## Pitfalls

| Pitfall | Fix |
|---|---|
| Global command registration in tests or staging | Guild-scoped registration with the staging app |
| Snowflake ids as JavaScript numbers | Keep them as strings; test with ids above 2^53 |
| Tests share one in-memory DB and pollute each other | New store per test or transaction rollback |
| Fake interaction drifts from the real API | Type the fake against the library types (`as unknown as` only at the boundary) and update on upgrades |
| Time-zone tests pass on the developer machine only | Set `TZ=UTC` in CI and test zones explicitly |
| Token committed in a test fixture | Secret scanning in CI ([[Git Conventions and Templates]]) |

## Unverified / changes fast

- Versions read from npm, PyPI and NuGet on 2026-12-01: discord.js 14.28.1, discord.py 2.7.1, dpytest 0.7.0, Discord.Net 3.20.2, NetCord 1.0.0-beta.30, Vitest 5.1.2, pytest-asyncio 1.5.0.
- Discord limits in section 3 are from the API documentation as remembered and used across this vault, not re-fetched on 2026-12-01; global command count, Components V2 totals and the timeout maximum especially.
- discord.js version where `ephemeral` was deprecated; dpytest slash-command support; discord.js mocking libraries' status.

## Real-world references

- Bot structure and commands: [[Discord Bots Build Guide]], [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]], [[Discord Bot Teardowns - What the Top Bots Do Right]].
- Starters with test setups: [[Template - Discord Bot]], [[Template - discord.py Bot]].
- Bug patterns: [[Errors and Fixes - TypeScript, Node and Web Builds]].
- Process: [[Solo Developer Testing Strategy]] (Discord example), [[Definition of Done Checklists per App Type]].

## Sources

- discord.js on npm (14.28.1): https://www.npmjs.com/package/discord.js — checked 2026-12-01.
- discord.py on PyPI (2.7.1) and docs for `app_commands.Command.callback`: https://pypi.org/project/discord.py/ , https://discordpy.readthedocs.io — version checked 2026-12-01; callback behaviour confirmed by running the test.
- dpytest on PyPI (0.7.0): https://pypi.org/project/dpytest/ — checked 2026-12-01.
- Discord developer docs (application commands, message limits, interactions): https://discord.com/developers/docs — not re-fetched.
- Discord Developer Terms and self-bot policy: https://support.discord.com — not re-fetched.

## Related

- [[Solo Developer Testing Strategy]] · [[Testing TypeScript, Python and Rust Code]] · [[Unit Testing in .NET]]
- [[Integration Tests with SQLite and Testcontainers]] · [[Test Doubles Mocking and OS Seams]]
- [[Test Data - Builders, Factories, Fixtures and Seeding]] · [[Fault Injection and Resilience Testing]]
- [[Discord Bots Build Guide]] · [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Beta Testing and Manual QA]] · [[Testing & Quality MOC]]
