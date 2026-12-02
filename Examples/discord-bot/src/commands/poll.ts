import { InteractionContextType, MessageFlags, SlashCommandBuilder } from "discord.js";
import { errorCard, pollCard } from "../lib/cards.js";
import { createPoll, parseOptions } from "../lib/polls.js";
import type { SlashCommand } from "../types.js";

export const poll: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("poll")
    .setDescription("Start a button poll with live results")
    .setContexts(InteractionContextType.Guild)
    .addStringOption((o) =>
      o.setName("question").setDescription("What are we voting on?").setRequired(true).setMaxLength(200),
    )
    .addStringOption((o) =>
      o
        .setName("options")
        .setDescription("2–5 options separated by |, e.g. Pizza | Sushi | Salad")
        .setRequired(true)
        .setMaxLength(400),
    )
    .addIntegerOption((o) =>
      o
        .setName("minutes")
        .setDescription("How long it stays open (default 60)")
        .setMinValue(1)
        .setMaxValue(1440),
    ),
  cooldownSeconds: 30,
  async execute(interaction) {
    const question = interaction.options.getString("question", true);
    const options = parseOptions(interaction.options.getString("options", true));
    const minutes = interaction.options.getInteger("minutes") ?? 60;

    if (options.length < 2) {
      await interaction.reply({
        ...errorCard("Give at least two different options separated by `|`, like `Pizza | Sushi`."),
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
      return;
    }

    // The poll id is the interaction id, so button custom IDs are stable without a message lookup.
    const p = createPoll(interaction.id, interaction.user.id, question, options, minutes);
    await interaction.reply({ ...pollCard(p), allowedMentions: { parse: [] } });
  },
};
