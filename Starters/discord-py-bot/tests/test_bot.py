from pydantic import SecretStr

from guildkit.bot import GuildKitBot
from guildkit.config import Settings


async def test_extensions_load_and_register_commands() -> None:
    settings = Settings(token=SecretStr("not-a-real-token"), database_path=":memory:")
    bot = GuildKitBot(settings)
    try:
        await bot.setup_hook()  # no dev guild set, so no network sync happens
        names = sorted(c.qualified_name for c in bot.tree.walk_commands())
        assert names == ["ping", "tag", "tag create", "tag delete", "tag show"]
    finally:
        await bot.close()
