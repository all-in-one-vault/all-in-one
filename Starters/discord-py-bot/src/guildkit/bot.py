from __future__ import annotations

import logging

import discord
from discord import app_commands
from discord.ext import commands

from .config import Settings
from .db import Database, TagError

log = logging.getLogger("guildkit")

EXTENSIONS = ("guildkit.cogs.general", "guildkit.cogs.tags")


class GuildKitTree(app_commands.CommandTree):
    """One place that turns every slash-command error into a polite ephemeral reply."""

    async def on_error(
        self, interaction: discord.Interaction, error: app_commands.AppCommandError, /
    ) -> None:
        original = getattr(error, "original", error)
        if isinstance(original, TagError):
            message = str(original)
        elif isinstance(error, app_commands.CommandOnCooldown):
            message = f"Slow down - try again in {error.retry_after:.0f}s."
        elif isinstance(error, app_commands.MissingPermissions):
            message = "You don't have permission to do that."
        elif isinstance(error, app_commands.BotMissingPermissions):
            message = "I'm missing permissions: " + ", ".join(error.missing_permissions)
        else:
            log.error("Unhandled command error", exc_info=error)
            message = "Something went wrong. It has been logged."
        if interaction.response.is_done():
            await interaction.followup.send(message, ephemeral=True)
        else:
            await interaction.response.send_message(message, ephemeral=True)


class GuildKitBot(commands.Bot):
    def __init__(self, settings: Settings) -> None:
        # Default intents only: slash commands need no privileged intents.
        super().__init__(
            command_prefix=commands.when_mentioned,  # no message-content intent needed
            intents=discord.Intents.default(),
            tree_cls=GuildKitTree,
            allowed_mentions=discord.AllowedMentions.none(),  # never ping @everyone by accident
        )
        self.settings = settings
        self.db: Database | None = None

    async def setup_hook(self) -> None:
        self.db = await Database.open(self.settings.database_path)
        for ext in EXTENSIONS:
            await self.load_extension(ext)
        if self.settings.dev_guild_id:
            guild = discord.Object(id=self.settings.dev_guild_id)
            self.tree.copy_global_to(guild=guild)
            synced = await self.tree.sync(guild=guild)
            log.info("Synced %d commands to dev guild %s", len(synced), guild.id)

    async def close(self) -> None:
        if self.db is not None:
            await self.db.close()
        await super().close()

    async def on_ready(self) -> None:
        assert self.user is not None
        log.info("Ready as %s (%s) in %d guilds", self.user, self.user.id, len(self.guilds))
