import pytest

from guildkit.db import Database, TagError, normalise_tag_name


@pytest.fixture
async def db():
    database = await Database.open(":memory:")
    yield database
    await database.close()


def test_normalise_tag_name() -> None:
    assert normalise_tag_name("  Rules ") == "rules"
    with pytest.raises(TagError):
        normalise_tag_name("has space")
    with pytest.raises(TagError):
        normalise_tag_name("x" * 33)


async def test_create_use_and_count(db: Database) -> None:
    await db.create_tag(1, "Rules", "Be kind.", owner_id=10)
    tag = await db.use_tag(1, "rules")
    assert tag is not None and tag.uses == 1 and tag.content == "Be kind."
    assert await db.use_tag(2, "rules") is None  # other guilds cannot see it


async def test_duplicate_rejected(db: Database) -> None:
    await db.create_tag(1, "faq", "a", owner_id=10)
    with pytest.raises(TagError):
        await db.create_tag(1, "FAQ", "b", owner_id=11)


async def test_delete_needs_owner_or_mod(db: Database) -> None:
    await db.create_tag(1, "faq", "a", owner_id=10)
    with pytest.raises(TagError):
        await db.delete_tag(1, "faq", requester_id=99, is_mod=False)
    await db.delete_tag(1, "faq", requester_id=99, is_mod=True)
    assert await db.use_tag(1, "faq") is None


async def test_autocomplete_escapes_wildcards(db: Database) -> None:
    await db.create_tag(1, "a_b", "x", owner_id=1)
    await db.create_tag(1, "axb", "x", owner_id=1)
    assert await db.search_names(1, "a_") == ["a_b"]
