from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

import aiosqlite

TAG_NAME = re.compile(r"^[a-z0-9][a-z0-9_-]{0,31}$")

SCHEMA = """
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tags (
    guild_id   INTEGER NOT NULL,
    name       TEXT    NOT NULL,
    content    TEXT    NOT NULL,
    owner_id   INTEGER NOT NULL,
    uses       INTEGER NOT NULL DEFAULT 0,
    created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    PRIMARY KEY (guild_id, name)
);
"""


class TagError(ValueError):
    """A user-facing problem with a tag (bad name, duplicate, not owner)."""


@dataclass(frozen=True, slots=True)
class Tag:
    guild_id: int
    name: str
    content: str
    owner_id: int
    uses: int


def normalise_tag_name(raw: str) -> str:
    name = raw.strip().lower()
    if not TAG_NAME.fullmatch(name):
        raise TagError("Tag names are 1-32 characters: a-z, 0-9, - and _.")
    return name


class Database:
    def __init__(self, conn: aiosqlite.Connection) -> None:
        self._conn = conn

    @classmethod
    async def open(cls, path: str) -> Database:
        if path != ":memory:":
            Path(path).parent.mkdir(parents=True, exist_ok=True)
        conn = await aiosqlite.connect(path)
        conn.row_factory = aiosqlite.Row
        await conn.executescript(SCHEMA)
        await conn.commit()
        return cls(conn)

    async def close(self) -> None:
        await self._conn.close()

    async def create_tag(self, guild_id: int, name: str, content: str, owner_id: int) -> Tag:
        name = normalise_tag_name(name)
        if not content.strip() or len(content) > 2000:
            raise TagError("Tag content must be 1-2000 characters.")
        try:
            await self._conn.execute(
                "INSERT INTO tags (guild_id, name, content, owner_id) VALUES (?, ?, ?, ?)",
                (guild_id, name, content, owner_id),
            )
            await self._conn.commit()
        except aiosqlite.IntegrityError as exc:
            raise TagError(f"A tag called `{name}` already exists.") from exc
        return Tag(guild_id, name, content, owner_id, 0)

    async def use_tag(self, guild_id: int, name: str) -> Tag | None:
        name = name.strip().lower()
        async with self._conn.execute(
            "UPDATE tags SET uses = uses + 1 WHERE guild_id = ? AND name = ? "
            "RETURNING guild_id, name, content, owner_id, uses",
            (guild_id, name),
        ) as cur:
            row = await cur.fetchone()
        await self._conn.commit()
        return Tag(**dict(row)) if row else None

    async def delete_tag(
        self, guild_id: int, name: str, requester_id: int, *, is_mod: bool
    ) -> None:
        name = name.strip().lower()
        async with self._conn.execute(
            "SELECT owner_id FROM tags WHERE guild_id = ? AND name = ?", (guild_id, name)
        ) as cur:
            row = await cur.fetchone()
        if row is None:
            raise TagError(f"No tag called `{name}`.")
        if row["owner_id"] != requester_id and not is_mod:
            raise TagError("Only the tag's owner or a moderator can delete it.")
        await self._conn.execute(
            "DELETE FROM tags WHERE guild_id = ? AND name = ?", (guild_id, name)
        )
        await self._conn.commit()

    async def search_names(self, guild_id: int, prefix: str, limit: int = 25) -> list[str]:
        pattern = prefix.strip().lower().replace("%", "").replace("_", r"\_") + "%"
        async with self._conn.execute(
            "SELECT name FROM tags WHERE guild_id = ? AND name LIKE ? ESCAPE '\\' "
            "ORDER BY uses DESC, name LIMIT ?",
            (guild_id, pattern, limit),
        ) as cur:
            return [r["name"] for r in await cur.fetchall()]
