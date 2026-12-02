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
