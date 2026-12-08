---
created: 2026-12-01
updated: 2026-12-01
tags: [software, app-types, discord, discord-py, python, moderation, verification, anti-raid, automod]
source: claude-chat
cssclasses: [sec-apptypes]
type: walkthrough
summary: "File-by-file discord.py 2.7.1 build of a moderation and server-security bot (mypy --strict clean, pytest passing): numbered mod cases with hierarchy checks (warn, timeout, kick, ban, unban, purge), Components V2 mod-log cards, a persistent verification gate with an emoji challenge and manual review for new accounts, a weighted join-velocity raid detector with one-click lockdown (verification level plus Discord's invites-paused incident action) and clean restore, native AutoMod rule setup, aiosqlite storage, and tests."
use-when: ["building a moderation or server-security bot in Python", "adding a verification gate or new-account review to a Discord server", "detecting raids and locking a server down from a bot", "setting up native AutoMod rules from discord.py", "needing a complete discord.py 2.7 example larger than a template"]
stack: [python, discord-py, aiosqlite, pydantic-settings, pytest, mypy, components-v2]
level: intermediate
verified: 2026-12-01
---

# discord.py Full Build Walkthrough - Moderation, Verification and Anti-Raid Bot

> [!summary] TL;DR
> - **What you get:** "Gatekeeper", a complete discord.py **2.7.1** bot: `/warn`, `/timeout`, `/untimeout`, `/kick`, `/ban`, `/unban`, `/purge`, `/cases` with per-server case numbers; mod-log cards in Components V2 (`LayoutView`); a verification panel whose button survives restarts (`DynamicItem`); new accounts routed to staff review; a raid detector that weights joins by account age; `/lockdown start|end` that raises the verification level and pauses invites, then restores exactly what it changed; `/automod-setup` for native AutoMod rules.
> - **Checked:** every Python file below passed `mypy --strict` (mypy 2.4.1) against discord.py 2.7.1, and the tests passed with pytest on 2026-12-01. Nothing was run against a live Discord server.
> - **Intents:** `guilds` + **`members` (privileged)** for joins and verification. No Message Content: moderation is slash commands, AutoMod is native.
> - **Layering for raids:** server settings and Discord's own raid protection → native AutoMod (works when the bot is down) → verification gate → join-velocity detection → human-confirmed lockdown. Never auto-ban on heuristics.
> - **Hierarchy everywhere:** the moderator must outrank the target, the bot must outrank the target, nobody touches the owner. Checked in pure code that is unit-tested.

## Use this note when
- You're building a moderation/security bot in Python and want more than a template.
- You need a verification gate, a raid lockdown, or AutoMod setup from discord.py.

Read instead:
- Project skeleton, tags cog and CI for discord.py → [[Template - discord.py Bot]] (this note uses the same layout and tooling).
- TypeScript equivalent with Postgres, dashboard and economy → [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].
- Threat model, anti-nuke, permissions per feature, privacy law → [[Discord Bot Security, Permissions and Abuse Prevention]].
- Testing patterns for discord.py (fake interactions, cogs offline) → [[Testing Discord Bots]].
- Why moderation design matters for community health → [[Community and Moderation Psychology]].

Part of [[App Types Playbook MOC]].

---

## 1. Portal and server set-up (once)

1. Developer Portal → your app → **Bot**: reset and copy the token into `.env` (never commit it). Turn on **Server Members Intent** (privileged; free under 100 servers, needs approval when verified, and the 10,000-user review applies from 2026-06-10, see [[Discord Bots Build Guide]]).
2. **Installation** → Guild Install scopes `bot` and `applications.commands`. Permissions: View Channels, Send Messages, Embed Links, Read Message History, Manage Messages (purge), Moderate Members (timeout), Kick Members, Ban Members, Manage Roles (verification), Manage Server (lockdown, AutoMod), View Audit Log.
3. In the server: put the bot's role **above** the Verified role and above roles it must moderate; create `#mod-log`, `#verify`, `#verify-review` (staff only); set `@everyone` to see only `#verify` and the Verified role to see the rest.
4. Server Settings → Safety Setup: enable Discord's raid protection alerts and consider "Members must have a verified email". The bot adds to these; it doesn't replace them.

---

## 2. File tree

```
gatekeeper/
├─ pyproject.toml
├─ .env.example
├─ src/gatekeeper/
│  ├─ __init__.py
│  ├─ __main__.py        # python -m gatekeeper [--sync]
│  ├─ config.py          # pydantic-settings
│  ├─ bot.py             # Bot subclass, error-handling CommandTree, extension loading
│  ├─ db.py              # aiosqlite schema and queries
│  ├─ logic.py           # pure functions: durations, hierarchy, join risk, raid detector
│  ├─ ui.py              # Components V2 log card
│  └─ cogs/
│     ├─ __init__.py
│     ├─ moderation.py
│     ├─ verification.py
│     ├─ antiraid.py
│     └─ automod.py
└─ tests/
   ├─ test_logic.py
   └─ test_db.py
```

---

## 3. Config files

### pyproject.toml
Not run as a uv project; the 2026-12-01 checks installed the same packages in a plain venv.
```toml
[project]
name = "gatekeeper"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = [
  "discord.py==2.7.1",
  "aiosqlite>=0.22",
  "pydantic-settings>=2.6",
]

[dependency-groups]
dev = ["pytest>=8", "pytest-asyncio>=0.24", "mypy>=2.0", "ruff>=0.12"]

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[tool.hatch.build.targets.wheel]
packages = ["src/gatekeeper"]

[tool.pytest.ini_options]
asyncio_mode = "auto"
asyncio_default_fixture_loop_scope = "function"
pythonpath = ["src"]

[tool.mypy]
strict = true
mypy_path = "src"
```

### .env.example
Not run as a uv project; the 2026-12-01 checks installed the same packages in a plain venv.
```
# Bot tab -> Reset Token. Never commit .env.
DISCORD_TOKEN=YOUR_BOT_TOKEN
# Optional: your test server id; commands sync there instantly with --sync
DEV_GUILD_ID=
DATABASE_PATH=gatekeeper.db
```

Commands (not run as a uv project; the equivalent venv commands were run on 2026-12-01):
```bash
uv sync
uv run python -m gatekeeper --sync   # first run, or after changing commands
uv run python -m gatekeeper          # normal start
uv run pytest && uv run mypy src tests
```

---

## 4. Foundation

### src/gatekeeper/__init__.py
Passed `mypy --strict` and loaded in the offline smoke test on 2026-12-01 (results in section 9); not run against Discord.
```python
"""Gatekeeper: moderation, verification and anti-raid bot."""
```

### src/gatekeeper/config.py
Passed `mypy --strict` and loaded in the offline smoke test on 2026-12-01 (results in section 9); not run against Discord.
```python
from __future__ import annotations

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Config(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    discord_token: SecretStr
    dev_guild_id: int | None = None
    database_path: str = "gatekeeper.db"
```

### src/gatekeeper/logic.py
Pure functions with no Discord objects, so they're unit-tested directly.
```python
from __future__ import annotations

import re
from collections import deque
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone

DISCORD_EPOCH_MS = 1_420_070_400_000
MAX_TIMEOUT = timedelta(days=28)  # Discord's maximum communication-disabled duration
_UNITS = {"s": 1, "m": 60, "h": 3600, "d": 86400, "w": 604800}
_PART = re.compile(r"(\d+)([smhdw])")


def parse_duration(text: str) -> timedelta | None:
    """'90m', '1h30m', '2d' -> timedelta. Anything else (or zero) -> None."""
    s = text.strip().lower().replace(" ", "")
    parts = _PART.findall(s)
    if not parts or "".join(n + u for n, u in parts) != s:
        return None
    seconds = sum(int(n) * _UNITS[u] for n, u in parts)
    return timedelta(seconds=seconds) if seconds > 0 else None


def snowflake_time(snowflake: int) -> datetime:
    return datetime.fromtimestamp(((snowflake >> 22) + DISCORD_EPOCH_MS) / 1000, tz=timezone.utc)


@dataclass(frozen=True)
class Who:
    id: int
    top_role_position: int
    is_owner: bool


def hierarchy_problem(actor: Who, target: Who, me: Who) -> str | None:
    """Mirror Discord's role hierarchy so users get a clear message instead of a 403."""
    if target.id == actor.id:
        return "You can't moderate yourself."
    if target.is_owner:
        return "You can't moderate the server owner."
    if target.id == me.id:
        return "I won't moderate myself."
    if not actor.is_owner and actor.top_role_position <= target.top_role_position:
        return "Their highest role is equal to or above yours."
    if me.top_role_position <= target.top_role_position:
        return "Their highest role is equal to or above mine. Move my role higher."
    return None


def join_risk(account_created: datetime, has_avatar: bool, now: datetime) -> int:
    """Weight of one join for raid detection: brand-new, avatar-less accounts count more."""
    age = now - account_created
    score = 1
    if age < timedelta(days=1):
        score += 3
    elif age < timedelta(days=7):
        score += 2
    elif age < timedelta(days=30):
        score += 1
    if not has_avatar:
        score += 1
    return score


@dataclass
class RaidDetector:
    """Sliding window of weighted joins per guild. In-memory: one process (use Redis when sharded across processes)."""

    window: timedelta = timedelta(seconds=30)
    threshold: int = 15
    _events: dict[int, deque[tuple[datetime, int]]] = field(default_factory=dict)

    def record(self, guild_id: int, risk: int, now: datetime) -> int:
        q = self._events.setdefault(guild_id, deque())
        q.append((now, risk))
        while q and now - q[0][0] > self.window:
            q.popleft()
        return sum(r for _, r in q)

    def threshold_for(self, member_count: int) -> int:
        """Bigger servers get more organic joins: scale the threshold (tune for your communities)."""
        return max(self.threshold, member_count // 2000 * 5 + self.threshold)
```

### src/gatekeeper/db.py
Passed `mypy --strict` and loaded in the offline smoke test on 2026-12-01 (results in section 9); not run against Discord.
```python
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import aiosqlite

SCHEMA = """
CREATE TABLE IF NOT EXISTS settings (
  guild_id              INTEGER PRIMARY KEY,
  log_channel_id        INTEGER,
  verified_role_id      INTEGER,
  review_channel_id     INTEGER,
  min_account_days      INTEGER NOT NULL DEFAULT 0,
  raid_alert_channel_id INTEGER,
  raid_auto_lockdown    INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS cases (
  guild_id     INTEGER NOT NULL,
  case_no      INTEGER NOT NULL,
  action       TEXT    NOT NULL,
  target_id    INTEGER NOT NULL,
  moderator_id INTEGER NOT NULL,
  reason       TEXT    NOT NULL,
  duration_s   INTEGER,
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  PRIMARY KEY (guild_id, case_no)
);
CREATE INDEX IF NOT EXISTS cases_target ON cases (guild_id, target_id);
CREATE TABLE IF NOT EXISTS lockdowns (
  guild_id                INTEGER PRIMARY KEY,
  started_at              TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  prev_verification_level INTEGER NOT NULL,
  started_by              INTEGER NOT NULL
);
"""

SETTING_COLUMNS = frozenset(
    {"log_channel_id", "verified_role_id", "review_channel_id", "min_account_days", "raid_alert_channel_id", "raid_auto_lockdown"}
)


@dataclass(frozen=True)
class Settings:
    guild_id: int
    log_channel_id: int | None = None
    verified_role_id: int | None = None
    review_channel_id: int | None = None
    min_account_days: int = 0
    raid_alert_channel_id: int | None = None
    raid_auto_lockdown: bool = False


@dataclass(frozen=True)
class Case:
    case_no: int
    action: str
    target_id: int
    moderator_id: int
    reason: str
    duration_s: int | None
    created_at: str


class Database:
    def __init__(self, path: str) -> None:
        self.path = path
        self._conn: aiosqlite.Connection | None = None

    @property
    def conn(self) -> aiosqlite.Connection:
        if self._conn is None:
            raise RuntimeError("Database not connected")
        return self._conn

    async def connect(self) -> None:
        self._conn = await aiosqlite.connect(self.path)
        self._conn.row_factory = aiosqlite.Row
        await self._conn.execute("PRAGMA journal_mode=WAL")
        await self._conn.executescript(SCHEMA)
        await self._conn.commit()

    async def close(self) -> None:
        if self._conn is not None:
            await self._conn.close()
            self._conn = None

    async def settings(self, guild_id: int) -> Settings:
        async with self.conn.execute("SELECT * FROM settings WHERE guild_id = ?", (guild_id,)) as cur:
            row = await cur.fetchone()
        if row is None:
            return Settings(guild_id=guild_id)
        data: dict[str, Any] = dict(row)
        data["raid_auto_lockdown"] = bool(data["raid_auto_lockdown"])
        return Settings(**data)

    async def update_settings(self, guild_id: int, **values: int | None) -> None:
        bad = set(values) - SETTING_COLUMNS
        if bad:
            raise ValueError(f"unknown settings: {bad}")
        await self.conn.execute("INSERT OR IGNORE INTO settings (guild_id) VALUES (?)", (guild_id,))
        for column, value in values.items():  # column names come from the allow-list above, never from users
            await self.conn.execute(f"UPDATE settings SET {column} = ? WHERE guild_id = ?", (value, guild_id))
        await self.conn.commit()

    async def add_case(
        self, guild_id: int, action: str, target_id: int, moderator_id: int, reason: str, duration_s: int | None = None
    ) -> int:
        """Next case number in one statement; SQLite serialises writers, so numbers never collide."""
        async with self.conn.execute(
            """INSERT INTO cases (guild_id, case_no, action, target_id, moderator_id, reason, duration_s)
               VALUES (?, (SELECT COALESCE(MAX(case_no), 0) + 1 FROM cases WHERE guild_id = ?), ?, ?, ?, ?, ?)
               RETURNING case_no""",
            (guild_id, guild_id, action, target_id, moderator_id, reason, duration_s),
        ) as cur:
            row = await cur.fetchone()
        await self.conn.commit()
        assert row is not None
        return int(row[0])

    async def cases_for(self, guild_id: int, target_id: int, limit: int = 10) -> list[Case]:
        async with self.conn.execute(
            """SELECT case_no, action, target_id, moderator_id, reason, duration_s, created_at
                 FROM cases WHERE guild_id = ? AND target_id = ? ORDER BY case_no DESC LIMIT ?""",
            (guild_id, target_id, limit),
        ) as cur:
            rows = await cur.fetchall()
        return [Case(**dict(r)) for r in rows]

    async def start_lockdown(self, guild_id: int, prev_level: int, by: int) -> bool:
        """False if a lockdown is already active (so a second click can't overwrite the saved level)."""
        cur = await self.conn.execute(
            "INSERT OR IGNORE INTO lockdowns (guild_id, prev_verification_level, started_by) VALUES (?, ?, ?)",
            (guild_id, prev_level, by),
        )
        await self.conn.commit()
        return cur.rowcount == 1

    async def end_lockdown(self, guild_id: int) -> int | None:
        """Returns the verification level to restore, or None if there was no lockdown."""
        async with self.conn.execute(
            "DELETE FROM lockdowns WHERE guild_id = ? RETURNING prev_verification_level", (guild_id,)
        ) as cur:
            row = await cur.fetchone()
        await self.conn.commit()
        return None if row is None else int(row[0])

    async def in_lockdown(self, guild_id: int) -> bool:
        async with self.conn.execute("SELECT 1 FROM lockdowns WHERE guild_id = ?", (guild_id,)) as cur:
            return await cur.fetchone() is not None
```

### src/gatekeeper/ui.py
Passed `mypy --strict` and loaded in the offline smoke test on 2026-12-01 (results in section 9); not run against Discord.
```python
from __future__ import annotations

import discord
from discord import ui


class LogCard(ui.LayoutView):
    """A Components V2 card for mod-log and alert messages. V2 messages can't also carry content or embeds."""

    def __init__(self, title: str, lines: list[str], colour: int = 0x5865F2, *extra: ui.Item[ui.LayoutView]) -> None:
        super().__init__(timeout=None)
        container: ui.Container[ui.LayoutView] = ui.Container(
            ui.TextDisplay(f"### {title}"),
            ui.Separator(),
            ui.TextDisplay("\n".join(lines)[:3900]),
            accent_colour=colour,
        )
        for item in extra:
            container.add_item(item)
        self.add_item(container)


COLOURS = {"warn": 0xFEE75C, "timeout": 0xF0B232, "kick": 0xE67E22, "ban": 0xED4245, "unban": 0x57F287, "untimeout": 0x57F287}


async def send_log(guild: discord.Guild, channel_id: int | None, card: LogCard) -> None:
    if channel_id is None:
        return
    channel = guild.get_channel(channel_id)
    if isinstance(channel, discord.TextChannel):
        try:
            await channel.send(view=card, allowed_mentions=discord.AllowedMentions.none())
        except discord.HTTPException:
            pass  # missing permissions in the log channel must not break moderation
```

### src/gatekeeper/bot.py
Passed `mypy --strict` and loaded in the offline smoke test on 2026-12-01 (results in section 9); not run against Discord.
```python
from __future__ import annotations

import logging

import discord
from discord import app_commands
from discord.ext import commands

from .config import Config
from .db import Database

log = logging.getLogger("gatekeeper")

EXTENSIONS = (
    "gatekeeper.cogs.moderation",
    "gatekeeper.cogs.verification",
    "gatekeeper.cogs.antiraid",
    "gatekeeper.cogs.automod",
)


class Tree(app_commands.CommandTree["Gatekeeper"]):
    async def on_error(self, interaction: discord.Interaction[Gatekeeper], error: app_commands.AppCommandError) -> None:
        if isinstance(error, app_commands.MissingPermissions):
            msg = "You don't have permission to use this."
        elif isinstance(error, app_commands.BotMissingPermissions):
            msg = f"I'm missing permissions: {', '.join(error.missing_permissions)}."
        elif isinstance(error, app_commands.NoPrivateMessage):
            msg = "This only works in a server."
        elif isinstance(error, app_commands.CommandInvokeError) and isinstance(error.original, discord.Forbidden):
            msg = "Discord refused that action (role hierarchy or channel permissions)."
        else:
            log.exception("command error", exc_info=error)
            msg = "Something went wrong. It has been logged."
        if interaction.response.is_done():
            await interaction.followup.send(msg, ephemeral=True)
        else:
            await interaction.response.send_message(msg, ephemeral=True)


class Gatekeeper(commands.Bot):
    def __init__(self, config: Config, *, sync: bool = False) -> None:
        intents = discord.Intents.default()
        intents.members = True  # privileged: member joins for verification and raid detection
        super().__init__(
            command_prefix=commands.when_mentioned,
            intents=intents,
            tree_cls=Tree,
            allowed_mentions=discord.AllowedMentions.none(),  # nothing the bot sends can mass-ping
        )
        self.config = config
        self.db = Database(config.database_path)
        self._sync = sync

    async def setup_hook(self) -> None:
        await self.db.connect()
        for ext in EXTENSIONS:
            await self.load_extension(ext)
        if self._sync:
            if self.config.dev_guild_id:
                guild = discord.Object(id=self.config.dev_guild_id)
                self.tree.copy_global_to(guild=guild)
                synced = await self.tree.sync(guild=guild)
            else:
                synced = await self.tree.sync()
            log.info("synced %d commands", len(synced))

    async def close(self) -> None:
        await self.db.close()
        await super().close()
```

### src/gatekeeper/__main__.py
Passed `mypy --strict` and loaded in the offline smoke test on 2026-12-01 (results in section 9); not run against Discord.
```python
from __future__ import annotations

import asyncio
import logging
import sys

from .bot import Gatekeeper
from .config import Config


async def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    config = Config()  # type: ignore[call-arg]  # values come from the environment / .env
    bot = Gatekeeper(config, sync="--sync" in sys.argv)
    async with bot:
        await bot.start(config.discord_token.get_secret_value())


if __name__ == "__main__":
    asyncio.run(main())
```

### src/gatekeeper/cogs/__init__.py
Passed `mypy --strict` and loaded in the offline smoke test on 2026-12-01 (results in section 9); not run against Discord.
```python
```

---

## 5. Moderation cog

### src/gatekeeper/cogs/moderation.py
Passed `mypy --strict` and loaded in the offline smoke test on 2026-12-01 (results in section 9); not run against Discord.
```python
from __future__ import annotations

from datetime import timedelta
from typing import TYPE_CHECKING

import discord
from discord import app_commands
from discord.ext import commands

from ..logic import MAX_TIMEOUT, Who, hierarchy_problem, parse_duration
from ..ui import COLOURS, LogCard, send_log

if TYPE_CHECKING:
    from ..bot import Gatekeeper


def who(member: discord.Member) -> Who:
    return Who(member.id, member.top_role.position, member.guild.owner_id == member.id)


class Moderation(commands.Cog):
    def __init__(self, bot: Gatekeeper) -> None:
        self.bot = bot

    async def _check(self, interaction: discord.Interaction, target: discord.Member) -> str | None:
        assert interaction.guild is not None and isinstance(interaction.user, discord.Member)
        return hierarchy_problem(who(interaction.user), who(target), who(interaction.guild.me))

    async def _record(
        self, interaction: discord.Interaction, action: str, target: discord.abc.User, reason: str, duration: timedelta | None = None
    ) -> int:
        assert interaction.guild is not None
        case_no = await self.bot.db.add_case(
            interaction.guild.id, action, target.id, interaction.user.id, reason,
            int(duration.total_seconds()) if duration else None,
        )
        settings = await self.bot.db.settings(interaction.guild.id)
        lines = [
            f"**User:** {target.mention} (`{target.id}`)",
            f"**Moderator:** {interaction.user.mention}",
            f"**Reason:** {reason}",
        ]
        if duration:
            lines.append(f"**Duration:** {duration}")
        await send_log(interaction.guild, settings.log_channel_id, LogCard(f"Case #{case_no} · {action}", lines, COLOURS.get(action, 0x5865F2)))
        return case_no

    @staticmethod
    async def _dm(user: discord.User | discord.Member, guild: discord.Guild, text: str) -> bool:
        try:
            await user.send(f"**{guild.name}:** {text}")
            return True
        except discord.HTTPException:
            return False  # DMs closed: fine

    @app_commands.command(description="Warn a member")
    @app_commands.guild_only()
    @app_commands.default_permissions(moderate_members=True)
    @app_commands.checks.has_permissions(moderate_members=True)
    async def warn(self, interaction: discord.Interaction, member: discord.Member, reason: app_commands.Range[str, 1, 400]) -> None:
        assert interaction.guild is not None
        if problem := await self._check(interaction, member):
            await interaction.response.send_message(problem, ephemeral=True)
            return
        dm = await self._dm(member, interaction.guild, f"You were warned: {reason}")
        case_no = await self._record(interaction, "warn", member, reason)
        await interaction.response.send_message(
            f"Case #{case_no}: warned {member.mention}." + ("" if dm else " (Couldn't DM them.)"), ephemeral=True
        )

    @app_commands.command(description="Time a member out (e.g. 10m, 2h, 1d; max 28d)")
    @app_commands.guild_only()
    @app_commands.default_permissions(moderate_members=True)
    @app_commands.checks.has_permissions(moderate_members=True)
    @app_commands.checks.bot_has_permissions(moderate_members=True)
    async def timeout(
        self, interaction: discord.Interaction, member: discord.Member, duration: str, reason: app_commands.Range[str, 1, 400]
    ) -> None:
        assert interaction.guild is not None
        delta = parse_duration(duration)
        if delta is None or delta > MAX_TIMEOUT:
            await interaction.response.send_message("Use a duration like 10m, 2h or 1d (max 28d).", ephemeral=True)
            return
        if problem := await self._check(interaction, member):
            await interaction.response.send_message(problem, ephemeral=True)
            return
        await member.timeout(delta, reason=f"{interaction.user} : {reason}")
        await self._dm(member, interaction.guild, f"You were timed out for {delta}: {reason}")
        case_no = await self._record(interaction, "timeout", member, reason, delta)
        await interaction.response.send_message(f"Case #{case_no}: timed out {member.mention} for {delta}.", ephemeral=True)

    @app_commands.command(description="Remove a timeout")
    @app_commands.guild_only()
    @app_commands.default_permissions(moderate_members=True)
    @app_commands.checks.has_permissions(moderate_members=True)
    async def untimeout(self, interaction: discord.Interaction, member: discord.Member, reason: str = "No reason given") -> None:
        if problem := await self._check(interaction, member):
            await interaction.response.send_message(problem, ephemeral=True)
            return
        await member.timeout(None, reason=f"{interaction.user} : {reason}")
        case_no = await self._record(interaction, "untimeout", member, reason)
        await interaction.response.send_message(f"Case #{case_no}: removed timeout for {member.mention}.", ephemeral=True)

    @app_commands.command(description="Kick a member")
    @app_commands.guild_only()
    @app_commands.default_permissions(kick_members=True)
    @app_commands.checks.has_permissions(kick_members=True)
    @app_commands.checks.bot_has_permissions(kick_members=True)
    async def kick(self, interaction: discord.Interaction, member: discord.Member, reason: app_commands.Range[str, 1, 400]) -> None:
        assert interaction.guild is not None
        if problem := await self._check(interaction, member):
            await interaction.response.send_message(problem, ephemeral=True)
            return
        await self._dm(member, interaction.guild, f"You were kicked: {reason}")  # DM before: after the kick there may be no shared server
        await member.kick(reason=f"{interaction.user} : {reason}")
        case_no = await self._record(interaction, "kick", member, reason)
        await interaction.response.send_message(f"Case #{case_no}: kicked {member}.", ephemeral=True)

    @app_commands.command(description="Ban a user (works for users not in the server too)")
    @app_commands.guild_only()
    @app_commands.default_permissions(ban_members=True)
    @app_commands.checks.has_permissions(ban_members=True)
    @app_commands.checks.bot_has_permissions(ban_members=True)
    @app_commands.describe(delete_days="Delete their messages from the last N days (0-7)")
    async def ban(
        self, interaction: discord.Interaction, user: discord.User, reason: app_commands.Range[str, 1, 400],
        delete_days: app_commands.Range[int, 0, 7] = 0,
    ) -> None:
        assert interaction.guild is not None
        member = interaction.guild.get_member(user.id)
        if member is not None:
            if problem := await self._check(interaction, member):
                await interaction.response.send_message(problem, ephemeral=True)
                return
            await self._dm(member, interaction.guild, f"You were banned: {reason}")
        await interaction.guild.ban(user, reason=f"{interaction.user} : {reason}", delete_message_seconds=delete_days * 86400)
        case_no = await self._record(interaction, "ban", user, reason)
        await interaction.response.send_message(f"Case #{case_no}: banned {user}.", ephemeral=True)

    @app_commands.command(description="Unban a user by ID")
    @app_commands.guild_only()
    @app_commands.default_permissions(ban_members=True)
    @app_commands.checks.has_permissions(ban_members=True)
    async def unban(self, interaction: discord.Interaction, user_id: str, reason: str = "No reason given") -> None:
        assert interaction.guild is not None
        if not user_id.isdigit():
            await interaction.response.send_message("That's not a user ID.", ephemeral=True)
            return
        user = discord.Object(id=int(user_id))
        try:
            await interaction.guild.unban(user, reason=f"{interaction.user} : {reason}")
        except discord.NotFound:
            await interaction.response.send_message("That user isn't banned.", ephemeral=True)
            return
        target = await self.bot.fetch_user(user.id)
        case_no = await self._record(interaction, "unban", target, reason)
        await interaction.response.send_message(f"Case #{case_no}: unbanned {target}.", ephemeral=True)

    @app_commands.command(description="Delete recent messages in this channel")
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    @app_commands.checks.has_permissions(manage_messages=True)
    @app_commands.checks.bot_has_permissions(manage_messages=True, read_message_history=True)
    async def purge(
        self, interaction: discord.Interaction, amount: app_commands.Range[int, 1, 200], member: discord.Member | None = None
    ) -> None:
        channel = interaction.channel
        if not isinstance(channel, (discord.TextChannel, discord.Thread, discord.VoiceChannel)):
            await interaction.response.send_message("Can't purge here.", ephemeral=True)
            return
        await interaction.response.defer(ephemeral=True, thinking=True)
        # Bulk delete only works on messages younger than 14 days; discord.py falls back to single deletes.
        deleted = await channel.purge(limit=amount, check=(lambda m: m.author.id == member.id) if member else (lambda m: True))
        await interaction.followup.send(f"Deleted {len(deleted)} messages.", ephemeral=True)

    @app_commands.command(description="Show a member's moderation history")
    @app_commands.guild_only()
    @app_commands.default_permissions(moderate_members=True)
    async def cases(self, interaction: discord.Interaction, user: discord.User) -> None:
        assert interaction.guild is not None
        rows = await self.bot.db.cases_for(interaction.guild.id, user.id)
        lines = [f"`#{c.case_no}` **{c.action}** {c.created_at[:10]} by <@{c.moderator_id}>: {c.reason[:120]}" for c in rows]
        await interaction.response.send_message(
            view=LogCard(f"History for {user}", lines or ["No cases."]), ephemeral=True
        )

    @app_commands.command(name="modlog", description="Set the mod-log channel")
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_guild=True)
    @app_commands.checks.has_permissions(manage_guild=True)
    async def modlog(self, interaction: discord.Interaction, channel: discord.TextChannel) -> None:
        assert interaction.guild is not None
        await self.bot.db.update_settings(interaction.guild.id, log_channel_id=channel.id)
        await interaction.response.send_message(f"Mod log set to {channel.mention}.", ephemeral=True)


async def setup(bot: Gatekeeper) -> None:
    await bot.add_cog(Moderation(bot))
```

Design notes:
- `default_permissions` hides commands from members without the permission (admins can change that in Server Settings → Integrations), and `checks.has_permissions` enforces it at runtime because those defaults are editable.
- Ban takes a `discord.User` so you can ban someone who already left (a "hackban").
- DMs go out **before** kick/ban; afterwards the bot may share no server with the user and the DM fails.

---

## 6. Verification cog

The gate: `@everyone` sees only `#verify`. The panel's button starts a short challenge (pick the named emoji from four). Accounts younger than the configured minimum, or anyone verifying during a lockdown, go to a staff review queue instead.

Honesty about strength: an emoji challenge stops simple join-and-spam scripts, not a person or a CAPTCHA-solving service. Its real value is the **review queue for new accounts** and slowing raids. Pair it with Discord's own settings (verified email/phone, Onboarding/Rules Screening).

### src/gatekeeper/cogs/verification.py
Passed `mypy --strict` and loaded in the offline smoke test on 2026-12-01 (results in section 9); not run against Discord.
```python
from __future__ import annotations

import re
import secrets
import time
from datetime import datetime, timezone
from typing import TYPE_CHECKING, Any

import discord
from discord import app_commands, ui
from discord.ext import commands

from ..logic import snowflake_time
from ..ui import LogCard, send_log

if TYPE_CHECKING:
    from ..bot import Gatekeeper

EMOJI = {"apple": "🍎", "rocket": "🚀", "cat": "🐱", "star": "⭐", "tree": "🌳", "pizza": "🍕", "moon": "🌙", "fish": "🐟"}
CHALLENGE_TTL = 120.0
# nonce -> (user_id, correct_index, expires_at). Short-lived, so memory is fine for one process.
_challenges: dict[str, tuple[int, int, float]] = {}


def _bot(interaction: discord.Interaction) -> Gatekeeper:
    return interaction.client  # type: ignore[return-value]


async def _grant(interaction: discord.Interaction, member: discord.Member) -> str:
    settings = await _bot(interaction).db.settings(member.guild.id)
    role = member.guild.get_role(settings.verified_role_id or 0)
    if role is None:
        return "Verification isn't configured (no role)."
    if not role.is_assignable():
        return "I can't give the Verified role: move my role above it."
    await member.add_roles(role, reason="Passed verification")
    return f"You're verified. Welcome to **{member.guild.name}**!"


class VerifyButton(ui.DynamicItem[ui.Button[Any]], template=r"verify:start"):
    """Persistent: the static custom_id is routed after restarts via bot.add_dynamic_items."""

    def __init__(self) -> None:
        super().__init__(ui.Button(label="Verify", style=discord.ButtonStyle.success, emoji="✅", custom_id="verify:start"))

    @classmethod
    async def from_custom_id(cls, interaction: discord.Interaction, item: ui.Item[Any], match: re.Match[str], /) -> VerifyButton:
        return cls()

    async def callback(self, interaction: discord.Interaction) -> None:
        member = interaction.user
        if not isinstance(member, discord.Member):
            return
        bot = _bot(interaction)
        settings = await bot.db.settings(member.guild.id)
        if settings.verified_role_id and member.get_role(settings.verified_role_id):
            await interaction.response.send_message("You're already verified.", ephemeral=True)
            return
        age_days = (datetime.now(timezone.utc) - snowflake_time(member.id)).days
        locked = await bot.db.in_lockdown(member.guild.id)
        if (settings.min_account_days and age_days < settings.min_account_days) or locked:
            await _queue_review(member, settings.review_channel_id, age_days, locked)
            await interaction.response.send_message(
                "Thanks! A moderator will check your account shortly. You'll get access when they approve.", ephemeral=True
            )
            return
        names = secrets.SystemRandom().sample(sorted(EMOJI), 4)
        correct = secrets.randbelow(4)
        nonce = secrets.token_hex(4)
        _challenges[nonce] = (member.id, correct, time.monotonic() + CHALLENGE_TTL)
        view = ui.View(timeout=CHALLENGE_TTL)
        for idx, name in enumerate(names):
            view.add_item(ChallengeButton(nonce, idx, EMOJI[name]))
        await interaction.response.send_message(f"Click the **{names[correct]}**.", view=view, ephemeral=True)


class ChallengeButton(ui.DynamicItem[ui.Button[Any]], template=r"verify:pick:(?P<nonce>[0-9a-f]{8}):(?P<idx>[0-3])"):
    def __init__(self, nonce: str, idx: int, emoji: str = "❔") -> None:
        self.nonce, self.idx = nonce, idx
        super().__init__(ui.Button(emoji=emoji, style=discord.ButtonStyle.secondary, custom_id=f"verify:pick:{nonce}:{idx}"))

    @classmethod
    async def from_custom_id(cls, interaction: discord.Interaction, item: ui.Item[Any], match: re.Match[str], /) -> ChallengeButton:
        return cls(match["nonce"], int(match["idx"]))

    async def callback(self, interaction: discord.Interaction) -> None:
        entry = _challenges.pop(self.nonce, None)  # one attempt per challenge
        if entry is None or entry[2] < time.monotonic() or entry[0] != interaction.user.id:
            await interaction.response.edit_message(content="That challenge expired. Press **Verify** again.", view=None)
            return
        if entry[1] != self.idx or not isinstance(interaction.user, discord.Member):
            await interaction.response.edit_message(content="Not quite. Press **Verify** to try again.", view=None)
            return
        await interaction.response.edit_message(content=await _grant(interaction, interaction.user), view=None)


class ReviewButton(ui.DynamicItem[ui.Button[Any]], template=r"verify:review:(?P<action>approve|deny):(?P<user>\d{15,20})"):
    def __init__(self, action: str, user_id: int) -> None:
        self.action, self.user_id = action, user_id
        style = discord.ButtonStyle.success if action == "approve" else discord.ButtonStyle.danger
        super().__init__(ui.Button(label=action.title(), style=style, custom_id=f"verify:review:{action}:{user_id}"))

    @classmethod
    async def from_custom_id(cls, interaction: discord.Interaction, item: ui.Item[Any], match: re.Match[str], /) -> ReviewButton:
        return cls(match["action"], int(match["user"]))

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        perms = interaction.permissions
        if not perms.manage_roles:
            await interaction.response.send_message("Only staff with Manage Roles can review.", ephemeral=True)
            return False
        return True

    async def callback(self, interaction: discord.Interaction) -> None:
        assert interaction.guild is not None
        member = interaction.guild.get_member(self.user_id)
        if member is None:
            await interaction.response.edit_message(view=LogCard("Verification review", [f"<@{self.user_id}> left the server."]))
            return
        if self.action == "approve":
            result = await _grant(interaction, member)
            text = f"Approved {member.mention} by {interaction.user.mention}. {result}"
        else:
            text = f"Denied {member.mention} by {interaction.user.mention}. They stay unverified."
        await interaction.response.edit_message(view=LogCard("Verification review", [text], 0x57F287 if self.action == "approve" else 0xED4245))


async def _queue_review(member: discord.Member, channel_id: int | None, age_days: int, locked: bool) -> None:
    lines = [
        f"**Member:** {member.mention} (`{member.id}`)",
        f"**Account age:** {age_days} days",
        f"**Avatar:** {'yes' if member.avatar else 'default'}",
        f"**Reason:** {'server is in lockdown' if locked else 'account younger than the minimum'}",
    ]
    # DynamicItem is typed Item[View | LayoutView]; ActionRow[Any] lets it sit in a LayoutView row under mypy --strict.
    row: ui.ActionRow[Any] = ui.ActionRow(ReviewButton("approve", member.id), ReviewButton("deny", member.id))
    await send_log(member.guild, channel_id, LogCard("Verification review", lines, 0xFEE75C, row))


class PanelView(ui.LayoutView):
    def __init__(self, text: str) -> None:
        super().__init__(timeout=None)
        container: ui.Container[ui.LayoutView] = ui.Container(
            ui.TextDisplay(f"## Welcome\n{text}"),
            ui.Separator(),
            ui.ActionRow[Any](VerifyButton()),
            accent_colour=0x57F287,
        )
        self.add_item(container)


class Verification(commands.Cog):
    def __init__(self, bot: Gatekeeper) -> None:
        self.bot = bot

    @app_commands.command(name="verify-setup", description="Configure verification and post the panel here")
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_guild=True)
    @app_commands.checks.has_permissions(manage_guild=True)
    @app_commands.checks.bot_has_permissions(manage_roles=True)
    @app_commands.describe(min_account_days="Accounts younger than this go to manual review (0 = off)")
    async def verify_setup(
        self, interaction: discord.Interaction, role: discord.Role, review_channel: discord.TextChannel,
        min_account_days: app_commands.Range[int, 0, 365] = 7,
        message: str = "Press **Verify** to get access to the rest of the server.",
    ) -> None:
        assert interaction.guild is not None and isinstance(interaction.channel, discord.TextChannel)
        if not role.is_assignable():
            await interaction.response.send_message("I can't assign that role. Move my role above it.", ephemeral=True)
            return
        await self.bot.db.update_settings(
            interaction.guild.id, verified_role_id=role.id, review_channel_id=review_channel.id, min_account_days=min_account_days
        )
        await interaction.channel.send(view=PanelView(message))
        await interaction.response.send_message("Verification panel posted.", ephemeral=True)


async def setup(bot: Gatekeeper) -> None:
    bot.add_dynamic_items(VerifyButton, ChallengeButton, ReviewButton)
    await bot.add_cog(Verification(bot))
```

---

## 7. Anti-raid cog

### src/gatekeeper/cogs/antiraid.py
Passed `mypy --strict` and loaded in the offline smoke test on 2026-12-01 (results in section 9); not run against Discord.
```python
from __future__ import annotations

import re
import time
from datetime import datetime, timedelta, timezone
from typing import TYPE_CHECKING, Any

import discord
from discord import app_commands, ui
from discord.ext import commands

from ..logic import RaidDetector, join_risk, snowflake_time
from ..ui import LogCard, send_log

if TYPE_CHECKING:
    from ..bot import Gatekeeper

INVITE_PAUSE = timedelta(hours=1)
ALERT_COOLDOWN_S = 300.0


async def start_lockdown(bot: Gatekeeper, guild: discord.Guild, by: int) -> str:
    if not await bot.db.start_lockdown(guild.id, guild.verification_level.value, by):
        return "A lockdown is already active."
    try:
        await guild.edit(
            verification_level=discord.VerificationLevel.high,              # members must be registered 10+ minutes
            invites_disabled_until=discord.utils.utcnow() + INVITE_PAUSE,   # Discord's incident action: pause invites
            reason=f"Raid lockdown started by {by}",
        )
    except discord.HTTPException as exc:
        await bot.db.end_lockdown(guild.id)  # nothing changed, so don't keep a stale snapshot
        return f"Couldn't lock down: {exc.text or exc}"
    settings = await bot.db.settings(guild.id)
    await send_log(guild, settings.log_channel_id, LogCard("Lockdown started", [
        f"Started by <@{by}>.", "Verification level: **High**.", f"Invites paused for {INVITE_PAUSE}.",
        "New verifications go to manual review. End with `/lockdown end`.",
    ], 0xED4245))
    return "Lockdown started."


async def end_lockdown(bot: Gatekeeper, guild: discord.Guild, by: int) -> str:
    prev = await bot.db.end_lockdown(guild.id)
    if prev is None:
        return "No lockdown is active."
    await guild.edit(
        verification_level=discord.VerificationLevel(prev),
        # None lifts the pause at runtime (Guild.edit handles it), but 2.7.1's annotation says datetime only.
        invites_disabled_until=None,  # type: ignore[arg-type]
        reason=f"Lockdown ended by {by}",
    )
    settings = await bot.db.settings(guild.id)
    await send_log(guild, settings.log_channel_id, LogCard("Lockdown ended", [f"Ended by <@{by}>. Settings restored."], 0x57F287))
    return "Lockdown ended and settings restored."


class RaidButton(ui.DynamicItem[ui.Button[Any]], template=r"raid:(?P<action>lock|dismiss)"):
    def __init__(self, action: str) -> None:
        self.action = action
        label, style = ("Start lockdown", discord.ButtonStyle.danger) if action == "lock" else ("Dismiss", discord.ButtonStyle.secondary)
        super().__init__(ui.Button(label=label, style=style, custom_id=f"raid:{action}"))

    @classmethod
    async def from_custom_id(cls, interaction: discord.Interaction, item: ui.Item[Any], match: re.Match[str], /) -> RaidButton:
        return cls(match["action"])

    async def callback(self, interaction: discord.Interaction) -> None:
        if interaction.guild is None or not interaction.permissions.manage_guild:
            await interaction.response.send_message("Only staff with Manage Server can do this.", ephemeral=True)
            return
        bot: Gatekeeper = interaction.client  # type: ignore[assignment]
        if self.action == "lock":
            await interaction.response.defer(ephemeral=True, thinking=True)
            await interaction.followup.send(await start_lockdown(bot, interaction.guild, interaction.user.id), ephemeral=True)
        else:
            await interaction.response.edit_message(view=LogCard("Raid alert dismissed", [f"Dismissed by {interaction.user.mention}."]))


class AntiRaid(commands.Cog):
    lockdown = app_commands.Group(
        name="lockdown", description="Raid lockdown", guild_only=True, default_permissions=discord.Permissions(manage_guild=True)
    )

    def __init__(self, bot: Gatekeeper) -> None:
        self.bot = bot
        self.detector = RaidDetector()
        self._last_alert: dict[int, float] = {}

    @commands.Cog.listener()
    async def on_member_join(self, member: discord.Member) -> None:
        now = datetime.now(timezone.utc)
        risk = join_risk(snowflake_time(member.id), member.avatar is not None, now)
        total = self.detector.record(member.guild.id, risk, now)
        if total < self.detector.threshold_for(member.guild.member_count or 0):
            return
        if time.monotonic() - self._last_alert.get(member.guild.id, 0.0) < ALERT_COOLDOWN_S:
            return
        self._last_alert[member.guild.id] = time.monotonic()
        settings = await self.bot.db.settings(member.guild.id)
        if settings.raid_auto_lockdown:
            await start_lockdown(self.bot, member.guild, self.bot.user.id if self.bot.user else 0)
            return
        row: ui.ActionRow[Any] = ui.ActionRow(RaidButton("lock"), RaidButton("dismiss"))
        await send_log(member.guild, settings.raid_alert_channel_id or settings.log_channel_id, LogCard(
            "Possible raid",
            [f"Weighted joins in the last {int(self.detector.window.total_seconds())} s: **{total}**.",
             "New and avatar-less accounts count extra. Check the member list before acting."],
            0xED4245, row,
        ))

    @lockdown.command(name="start", description="Raise verification and pause invites")
    @app_commands.checks.has_permissions(manage_guild=True)
    @app_commands.checks.bot_has_permissions(manage_guild=True)
    async def lockdown_start(self, interaction: discord.Interaction) -> None:
        assert interaction.guild is not None
        await interaction.response.defer(ephemeral=True, thinking=True)
        await interaction.followup.send(await start_lockdown(self.bot, interaction.guild, interaction.user.id), ephemeral=True)

    @lockdown.command(name="end", description="Restore the settings changed by the lockdown")
    @app_commands.checks.has_permissions(manage_guild=True)
    @app_commands.checks.bot_has_permissions(manage_guild=True)
    async def lockdown_end(self, interaction: discord.Interaction) -> None:
        assert interaction.guild is not None
        await interaction.response.defer(ephemeral=True, thinking=True)
        await interaction.followup.send(await end_lockdown(self.bot, interaction.guild, interaction.user.id), ephemeral=True)

    @app_commands.command(name="raid-config", description="Where raid alerts go, and whether lockdown is automatic")
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_guild=True)
    @app_commands.checks.has_permissions(manage_guild=True)
    async def raid_config(self, interaction: discord.Interaction, alert_channel: discord.TextChannel, auto_lockdown: bool = False) -> None:
        assert interaction.guild is not None
        await self.bot.db.update_settings(
            interaction.guild.id, raid_alert_channel_id=alert_channel.id, raid_auto_lockdown=int(auto_lockdown)
        )
        await interaction.response.send_message("Saved.", ephemeral=True)


async def setup(bot: Gatekeeper) -> None:
    bot.add_dynamic_items(RaidButton)
    await bot.add_cog(AntiRaid(bot))
```

What the lockdown does and doesn't do:

| Action | Effect | Restored by `/lockdown end` |
|---|---|---|
| Verification level → High | New members must have been registered on Discord 10+ minutes before chatting | Yes (saved previous level) |
| `invites_disabled_until` = now + 1 h | Discord's incident action: invites stop working; it lifts itself when the time passes (the API caps the duration, **24 h** per the docs as remembered, **unverified**) | Yes (set to `None`) |
| Verification button → review queue | Everyone joining during the lockdown needs a human | Yes (lockdown row deleted) |
| Not done | Channel permission edits, mass kicks, slowmode | Add them only with a stored snapshot; manual edits are hard to reverse at 3 a.m. |

---

## 8. AutoMod setup cog

Native AutoMod runs inside Discord: it blocks messages before anyone sees them, works when your bot is offline, and needs no Message Content intent.

### src/gatekeeper/cogs/automod.py
Passed `mypy --strict` and loaded in the offline smoke test on 2026-12-01 (results in section 9); not run against Discord.
```python
from __future__ import annotations

from datetime import timedelta
from typing import TYPE_CHECKING

import discord
from discord import app_commands
from discord.ext import commands

if TYPE_CHECKING:
    from ..bot import Gatekeeper


class AutoModSetup(commands.Cog):
    def __init__(self, bot: Gatekeeper) -> None:
        self.bot = bot

    @app_commands.command(name="automod-setup", description="Create recommended native AutoMod rules")
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_guild=True)
    @app_commands.checks.has_permissions(manage_guild=True)
    @app_commands.checks.bot_has_permissions(manage_guild=True)
    async def automod_setup(self, interaction: discord.Interaction, alert_channel: discord.TextChannel, staff_role: discord.Role) -> None:
        guild = interaction.guild
        assert guild is not None
        await interaction.response.defer(ephemeral=True, thinking=True)
        existing = {r.name for r in await guild.fetch_automod_rules()}
        alert = discord.AutoModRuleAction(channel_id=alert_channel.id)
        block = discord.AutoModRuleAction(custom_message="This message was blocked by the server's filters.")
        rules: list[tuple[str, discord.AutoModTrigger, list[discord.AutoModRuleAction]]] = [
            ("Gatekeeper: slurs and sexual content",
             discord.AutoModTrigger(type=discord.AutoModRuleTriggerType.keyword_preset,
                                    presets=discord.AutoModPresets(slurs=True, sexual_content=True)),
             [block, alert]),
            ("Gatekeeper: mention spam",
             discord.AutoModTrigger(type=discord.AutoModRuleTriggerType.mention_spam, mention_limit=6, mention_raid_protection=True),
             [block, alert, discord.AutoModRuleAction(duration=timedelta(minutes=10))]),  # 10-minute timeout
            ("Gatekeeper: spam",
             discord.AutoModTrigger(type=discord.AutoModRuleTriggerType.spam),
             [block, alert]),
        ]
        created: list[str] = []
        for name, trigger, actions in rules:
            if name in existing:
                continue
            try:
                await guild.create_automod_rule(
                    name=name, event_type=discord.AutoModRuleEventType.message_send, trigger=trigger, actions=actions,
                    enabled=True, exempt_roles=[staff_role], reason=f"Set up by {interaction.user}",
                )
                created.append(name)
            except discord.HTTPException as exc:
                created.append(f"{name} (failed: {exc.text or exc.status})")
        await interaction.followup.send("Created:\n- " + "\n- ".join(created) if created else "All rules already exist.", ephemeral=True)


async def setup(bot: Gatekeeper) -> None:
    await bot.add_cog(AutoModSetup(bot))
```

Limits to know (Discord docs as recorded in [[Discord Bot Security, Permissions and Abuse Prevention]]): one Spam rule and one Mention Spam rule per server, a small number of Keyword rules (6) with wildcard words and regex, one Keyword Preset rule. Profanity preset is left off here because it is noisy in casual communities; admins can toggle it in Server Settings → AutoMod.

---

## 9. Tests

### tests/test_logic.py
Passed with pytest on 2026-12-01.
```python
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from gatekeeper.logic import RaidDetector, Who, hierarchy_problem, join_risk, parse_duration, snowflake_time

NOW = datetime(2026, 12, 1, 12, 0, tzinfo=timezone.utc)


def test_parse_duration() -> None:
    assert parse_duration("10m") == timedelta(minutes=10)
    assert parse_duration("1h30m") == timedelta(hours=1, minutes=30)
    assert parse_duration("2 d") == timedelta(days=2)
    assert parse_duration("0m") is None
    assert parse_duration("10") is None
    assert parse_duration("5x") is None
    assert parse_duration("1h-5m") is None


def test_snowflake_time() -> None:
    # Discord's documented example snowflake 175928847299117063 -> 2016-04-30 11:18:25.796 UTC
    assert snowflake_time(175928847299117063) == datetime(2016, 4, 30, 11, 18, 25, 796000, tzinfo=timezone.utc)


def test_hierarchy() -> None:
    owner = Who(1, 0, True)
    mod = Who(2, 10, False)
    member = Who(3, 5, False)
    bot = Who(4, 20, False)
    assert hierarchy_problem(mod, member, bot) is None
    assert hierarchy_problem(member, mod, bot) == "Their highest role is equal to or above yours."
    assert hierarchy_problem(mod, owner, bot) == "You can't moderate the server owner."
    assert hierarchy_problem(owner, mod, Who(4, 8, False)) == "Their highest role is equal to or above mine. Move my role higher."
    assert hierarchy_problem(mod, mod, bot) == "You can't moderate yourself."


def test_join_risk() -> None:
    assert join_risk(NOW - timedelta(hours=2), False, NOW) == 5
    assert join_risk(NOW - timedelta(days=3), True, NOW) == 3
    assert join_risk(NOW - timedelta(days=400), True, NOW) == 1


def test_raid_detector_window() -> None:
    d = RaidDetector(window=timedelta(seconds=30), threshold=15)
    total = 0
    for i in range(3):
        total = d.record(1, 5, NOW + timedelta(seconds=i))
    assert total == 15
    assert d.record(1, 1, NOW + timedelta(seconds=40)) == 1  # older joins fell out of the window
    assert d.record(2, 5, NOW) == 5                          # guilds are independent
    assert d.threshold_for(500) == 15
    assert d.threshold_for(10_000) == 40
```

### tests/test_db.py
Passed with pytest on 2026-12-01.
```python
from __future__ import annotations

from gatekeeper.db import Database


async def test_cases_and_lockdown() -> None:
    db = Database(":memory:")
    await db.connect()
    try:
        assert await db.add_case(1, "warn", 10, 99, "spam") == 1
        assert await db.add_case(1, "timeout", 10, 99, "spam again", 600) == 2
        assert await db.add_case(2, "warn", 10, 99, "other server") == 1  # numbering is per server
        history = await db.cases_for(1, 10)
        assert [c.case_no for c in history] == [2, 1]
        assert history[0].duration_s == 600

        await db.update_settings(1, log_channel_id=555, min_account_days=7)
        s = await db.settings(1)
        assert s.log_channel_id == 555 and s.min_account_days == 7 and s.raid_auto_lockdown is False

        assert await db.start_lockdown(1, 1, 99) is True
        assert await db.start_lockdown(1, 3, 99) is False  # second start must not overwrite the saved level
        assert await db.in_lockdown(1)
        assert await db.end_lockdown(1) == 1
        assert await db.end_lockdown(1) is None
    finally:
        await db.close()
```

Results on 2026-12-01 (Windows, Python 3.15 in a venv, discord.py 2.7.1, aiosqlite 0.22.1, mypy 2.4.1): `pytest` 6 passed; `mypy --strict --python-version 3.12 src tests` clean (14 files). An offline smoke script also loaded all four extensions (15 commands registered in the tree, 4 dynamic-item templates), and rendered the verification panel and a review card to component JSON without errors. Typing fixes the check forced, worth knowing: `DynamicItem.from_custom_id` must take `item: ui.Item[Any]`; a DynamicItem inside a `LayoutView` action row needs `ui.ActionRow[Any]`; `Guild.edit(invites_disabled_until=None)` works at runtime but 2.7.1's annotation only allows `datetime`, hence the `type: ignore`. Fake-interaction tests for the cogs follow [[Testing Discord Bots]] section 5.

---

## 10. Deploy

- Same Dockerfile and CI as [[Template - discord.py Bot]] (swap the package name). Mount a volume for `gatekeeper.db`; back it up daily (cases are evidence for appeals).
- One process. If you outgrow it (thousands of servers), move to Postgres (`asyncpg`) and Redis for the raid detector and challenge store, and use `AutoShardedBot` ([[Discord Bot Architecture and Scaling]]).
- Restart policy `unless-stopped`; log to stdout; alert on repeated `Forbidden` errors (usually someone moved the bot's role down).

---

## What great looks like
- [ ] Every moderation action checks the moderator's permission at runtime, the role hierarchy for both moderator and bot, and records a numbered case.
- [ ] Mod-log cards never ping anyone and survive a missing log channel.
- [ ] Verification buttons work after restarts; new accounts and lockdown joins go to review; challenges expire and allow one attempt.
- [ ] Raid detection alerts humans with a one-click lockdown; auto-lockdown is opt-in.
- [ ] Lockdown restores exactly what it changed, and a double start can't lose the saved state.
- [ ] Native AutoMod rules are created idempotently with staff exempt.
- [ ] `mypy --strict` and `pytest` pass in CI; the token is only in the environment.

---

## Worked example: securing a 15,000-member esports community before a tournament stream

1. `/modlog #mod-log`, `/verify-setup role:@Verified review_channel:#verify-review min_account_days:14`, `/raid-config alert_channel:#mod-alerts auto_lockdown:false`, `/automod-setup alert_channel:#mod-alerts staff_role:@Staff`.
2. During the stream, 300 people join in 10 minutes: legitimate fans. The detector scores mostly 1–2 per join (old accounts with avatars), stays under the scaled threshold (15,000 members → threshold 50), no alert.
3. Later, 40 accounts created that morning join within 20 seconds: weighted score ~200, an alert posts with **Start lockdown**. A moderator clicks it: verification goes High, invites pause for an hour, and the 40 accounts can only reach the review queue.
4. Moderators bulk-deny in review, ban the obvious ones with `/ban` (cases #812–#851), then `/lockdown end` restores the old verification level and invites.
5. Afterwards: review the alert threshold, and check AutoMod's mention-spam rule caught the raid's ping attempts.

## Second worked example: a small study server with younger members

- `min_account_days:30` so every newer account is reviewed by a human; review channel visible to three trusted staff.
- No auto-lockdown; `/lockdown start` is used during exam-week spam waves.
- AutoMod: keyword preset with profanity **on** as well (add it in Server Settings), plus a keyword rule blocking common scam phrases ("free nitro", "steam gift").
- `/timeout` is the default tool; bans are rare and always have a reason the member receives by DM.
- Retention: cases older than a year are deleted by a small scheduled task (state it in the server rules), consistent with data-minimisation duties under UK/EU GDPR ([[GDPR and Data Protection for Small Apps]]).

---

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Prefix commands reading `message.content` | Needs the privileged Message Content intent; worse UX | Slash commands (`app_commands`) |
| `default_permissions` as the only check | Admins can override defaults per command | Also `checks.has_permissions` |
| No hierarchy check | 403 errors, or worse: mods acting on admins via the bot | `hierarchy_problem` for actor and bot |
| `View(timeout=None)` with random `custom_id`s for panels | Dead buttons after restart | `DynamicItem` with a template, registered in `setup` |
| Storing the case number in a Python counter | Duplicates after restart | Computed in the `INSERT` |
| Lockdown that edits every channel's permissions without a snapshot | Can't be undone cleanly | Change a few guild-level settings and save the previous values |
| Auto-banning by account age | Kills legitimate new users (and alt-detection false positives) | Review queue + human decision |
| Forgetting `intents.members = True` | `on_member_join` never fires | Enable in code **and** in the portal |
| `interaction.response.send_message` after `defer` | `InteractionResponded` error | `followup.send` after defer |
| Using `discord.Embed` inside a `LayoutView` message | V2 messages can't carry embeds | Containers and Text Displays |

---

## FAQ

**Why aiosqlite and not Postgres?** One process, small data, zero ops. The schema ports directly to Postgres (`BIGINT` ids, `SERIAL` not needed because case numbers are computed). Switch when you shard across processes.

**Can the verification challenge use a modal or real CAPTCHA image?** Yes: a modal with a text input ("type the word in the image" with a Media Gallery in the challenge message), or a link to a web CAPTCHA that calls your API. Both add friction; the review queue does more against targeted raids than puzzles do.

**How do I log deleted messages?** That needs the Message Content intent (to cache content). Many moderation bots skip it and rely on the native audit log and AutoMod alerts. See the logging section of [[Discord Bot Features That Make a Great Bot]].

**Anti-nuke (rogue admin deleting channels)?** Watch `on_audit_log_entry_create` (intent `moderation`, permission View Audit Log) and alert on bursts; see the anti-nuke patterns in [[Discord Bot Security, Permissions and Abuse Prevention]]. Keep automatic role-stripping off by default.

**Where do appeals go?** A modmail-style DM flow or a separate appeals server; the ticket patterns are in [[Discord Ticket and Support System Build]].

---

## Pitfalls

| Pitfall | Fix |
|---|---|
| `role.is_assignable()` false | The bot's top role must be above the role and the role must not be managed (bot/booster/integration) |
| Purge silently deletes fewer messages | Bulk delete only covers messages under 14 days old; older ones are deleted one by one and slowly |
| `member_count` is `None` | Happens before chunking; the code treats it as 0, which keeps the base threshold |
| Raid alerts during big legitimate events | Scale the threshold with server size and weight by account age, as done here; consider pausing alerts during announced events |
| `invites_disabled_until` rejected | The bot needs Manage Server; the API limits how far ahead it can be set |
| Challenge store lost on restart | Users just press Verify again; challenges are 2-minute objects |
| Commands not visible | Run with `--sync`; global commands appear after sync, dev-guild commands instantly |
| `mypy --strict` rejects `overwrite.send_messages = False` ("not in `__slots__`") | Use `overwrite.update(send_messages=False, ...)` instead of attribute assignment. *(Seen extending this bot, 2026-12-02.)* |
| Offline smoke test prints "Client has not been properly initialised" from `tasks.loop` | Expected: `before_loop` calls `wait_until_ready()` without a login. Harmless in tests; in production the loop starts after login. *(Seen 2026-12-02.)* |
| Anti-nuke or quarantine can't act on admins | The bot's role joins at the **bottom**: the owner drags it to the top (Server Settings → Roles → Save Changes). *(Seen on a live server, 2026-12-02.)* |

## Unverified / changes fast
- The maximum duration for `invites_disabled_until` (believed 24 h) and the exact AutoMod rule-count limits: **unverified** against today's docs.
- Privileged intent thresholds and the 10,000-user review (from 2026-06-10) are tracked in [[Discord Bots Build Guide]].
- Verification-level semantics (High = registered for 10+ minutes) are long-standing but check the current server settings help page.
- Package versions: discord.py 2.7.1, aiosqlite 0.22.1, pydantic-settings 2.x (PyPI, 2026-12-01).

## Real-world references
- **Wick:** security-focused bot (anti-raid, anti-nuke, quarantine, verification) sold as a product.
- **Carl-bot and Dyno:** moderation with case logs, automod modules and dashboards.
- **YAGPDB:** open-source moderation with verification and AutoMod-like rules.
- **Discord's own Safety Setup:** raid alerts, "pause invites" incident actions, AutoMod; build on top of these rather than duplicating them.
- Teardowns: [[Discord Bot Teardowns - What the Top Bots Do Right]] (Wick, Carl-bot, Dyno, YAGPDB).

## Sources
- PyPI (2026-12-01): discord.py 2.7.1 (`requires_dist`), aiosqlite 0.22.1.
- discord.py 2.7.1 installed source (2026-12-01): `Guild.edit(verification_level=..., invites_disabled_until=..., dms_disabled_until=...)` (added 2.4), `Guild.create_automod_rule`, `AutoModTrigger(mention_raid_protection=...)`, `ui.LayoutView`, `ui.Container(accent_colour=...)`, `ui.DynamicItem` templates, `Client.add_dynamic_items`, `Member.timeout`.
- discord.py "What's New" (v2.7.0 modal components and DAVE; v2.7.1 view binding changes).
- Snowflake format and the example id `175928847299117063` → 2016-04-30 11:18:25.796 UTC: Discord developer docs, Reference → Snowflakes (asserted by the test).

## Related
- [[Template - discord.py Bot]] · [[Testing Discord Bots]] · [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Discord Ticket and Support System Build]]
- [[Community and Moderation Psychology]] · [[Admin, Moderation and Reporting Tools]] · [[GDPR and Data Protection for Small Apps]]
- [[App Types Playbook MOC]]
