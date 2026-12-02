import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  InteractionContextType,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { createPoll, renderPoll } from "../lib/polls.js";
import type { SlashCommand } from "../types.js";

export const poll: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("poll")
    .setDescription("Start a quick button poll")
    .setContexts(InteractionContextType.Guild)
    .addStringOption((o) =>
      o.setName("question").setDescription("What are we voting on?").setRequired(true).setMaxLength(200),
    )
    .addStringOption((o) =>
      o
        .setName("options")
        .setDescription("2–5 options separated by |, e.g. Yes | No | Maybe")
        .setRequired(true)
        .setMaxLength(400),
    )
    .addIntegerOption((o) =>
      o.setName("minutes").setDescription("How long it stays open").setMinValue(1).setMaxValue(1440),
    ),
  cooldownSeconds: 30,
  async execute(interaction) {
    const question = interaction.options.getString("question", true);
    const options = interaction.options
      .getString("options", true)
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5);
    const minutes = interaction.options.getInteger("minutes") ?? 60;

    if (options.length < 2) {
      await interaction.reply({
        content: "Give at least two options separated by `|`.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      options.map((label, i) =>
        new ButtonBuilder()
          .setCustomId(`poll:${i}`)
          .setLabel(label.slice(0, 80))
          .setStyle(ButtonStyle.Secondary),
      ),
    );

    // Reply first, then key the poll by the reply's message id.
    const response = await interaction.reply({
      content: "Creating poll…",
      components: [row],
      withResponse: true,
    });
    const message = response.resource?.message;
    if (!message) return;
    const p = createPoll(message.id, question, options, minutes);
    await interaction.editReply({ content: renderPoll(p), allowedMentions: { parse: [] } });
  },
};
