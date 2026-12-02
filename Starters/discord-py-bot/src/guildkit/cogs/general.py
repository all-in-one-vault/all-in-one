from __future__ import annotations

from typing import TYPE_CHECKING

import discord
from discord import app_commands
from discord.ext import commands

if TYPE_CHECKING:
    from ..bot import GuildKitBot


class General(commands.Cog):
    def __init__(self, bot: GuildKitBot) -> None:
        self.bot = bot

    @app_commands.command(description="Check the bot is alive and see its latency.")
    async def ping(self, interaction: discord.Interaction) -> None:
        await interaction.response.send_message(
            f"Pong - {self.bot.latency * 1000:.0f} ms", ephemeral=True
        )

    @commands.command(name="sync")
    @commands.is_owner()
    async def sync(self, ctx: commands.Context[GuildKitBot], scope: str = "guild") -> None:
        """Owner-only: @bot sync guild|global. Never sync on every startup in production."""
        if scope == "global":
            synced = await self.bot.tree.sync()
        elif ctx.guild is not None:
            self.bot.tree.copy_global_to(guild=ctx.guild)
            synced = await self.bot.tree.sync(guild=ctx.guild)
        else:
            await ctx.reply("Run guild sync inside a server.")
            return
        await ctx.reply(f"Synced {len(synced)} commands ({scope}).")


async def setup(bot: GuildKitBot) -> None:
    await bot.add_cog(General(bot))
