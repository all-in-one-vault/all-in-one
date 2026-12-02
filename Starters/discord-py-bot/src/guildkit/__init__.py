import asyncio
import logging

import discord

from .bot import GuildKitBot
from .config import Settings


def main() -> None:
    settings = Settings()  # type: ignore[call-arg]  # values come from env / .env
    discord.utils.setup_logging(level=getattr(logging, settings.log_level.upper(), logging.INFO))

    async def runner() -> None:
        async with GuildKitBot(settings) as bot:
            await bot.start(settings.token.get_secret_value())

    try:
        asyncio.run(runner())
    except KeyboardInterrupt:
        pass
