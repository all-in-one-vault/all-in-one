from __future__ import annotations

import logging
from typing import TYPE_CHECKING

import discord
from discord import app_commands
from discord.ext import commands

from ..db import Database, TagError

log = logging.getLogger("guildkit.tags")

if TYPE_CHECKING:
    from ..bot import GuildKitBot


class TagModal(discord.ui.Modal, title="Create a tag"):
    name: discord.ui.TextInput[TagModal] = discord.ui.TextInput(
        label="Name", placeholder="rules", min_length=1, max_length=32
    )
    content: discord.ui.TextInput[TagModal] = discord.ui.TextInput(
        label="Content", style=discord.TextStyle.paragraph, min_length=1, max_length=2000
    )

    def __init__(self, db: Database) -> None:
        super().__init__(timeout=300)
        self.db = db

    async def on_submit(self, interaction: discord.Interaction) -> None:
        assert interaction.guild_id is not None
        tag = await self.db.create_tag(
            interaction.guild_id, self.name.value, self.content.value, interaction.user.id
        )
        await interaction.response.send_message(f"Created tag `{tag.name}`.", ephemeral=True)

    async def on_error(self, interaction: discord.Interaction, error: Exception, /) -> None:  # type: ignore[override]
        # Modal errors do not go through tree.on_error: answer here.
        message = str(error) if isinstance(error, TagError) else "Something went wrong."
        if not isinstance(error, TagError):
            log.error("Modal failed", exc_info=error)
        await interaction.response.send_message(message, ephemeral=True)


@app_commands.guild_only()
class Tags(commands.GroupCog, group_name="tag", group_description="Saved replies for this server"):
    def __init__(self, bot: GuildKitBot) -> None:
        self.bot = bot
        super().__init__()

    @property
    def db(self) -> Database:
        assert self.bot.db is not None
        return self.bot.db

    async def name_autocomplete(
        self, interaction: discord.Interaction, current: str
    ) -> list[app_commands.Choice[str]]:
        if interaction.guild_id is None:
            return []
        names = await self.db.search_names(interaction.guild_id, current)
        return [app_commands.Choice(name=n, value=n) for n in names]

    @app_commands.command(name="show", description="Post a saved tag.")
    @app_commands.describe(name="Tag name")
    @app_commands.autocomplete(name=name_autocomplete)
    @app_commands.checks.cooldown(3, 10.0, key=lambda i: (i.guild_id, i.user.id))
    async def show(self, interaction: discord.Interaction, name: str) -> None:
        assert interaction.guild_id is not None
        tag = await self.db.use_tag(interaction.guild_id, name)
        if tag is None:
            await interaction.response.send_message(f"No tag called `{name}`.", ephemeral=True)
            return
        await interaction.response.send_message(tag.content)

    @app_commands.command(name="create", description="Create a tag with a form.")
    async def create(self, interaction: discord.Interaction) -> None:
        await interaction.response.send_modal(TagModal(self.db))

    @app_commands.command(name="delete", description="Delete one of your tags.")
    @app_commands.autocomplete(name=name_autocomplete)
    async def delete(self, interaction: discord.Interaction, name: str) -> None:
        assert interaction.guild_id is not None and isinstance(interaction.user, discord.Member)
        is_mod = interaction.user.guild_permissions.manage_messages
        await self.db.delete_tag(interaction.guild_id, name, interaction.user.id, is_mod=is_mod)
        await interaction.response.send_message(f"Deleted `{name}`.", ephemeral=True)


async def setup(bot: GuildKitBot) -> None:
    await bot.add_cog(Tags(bot))
