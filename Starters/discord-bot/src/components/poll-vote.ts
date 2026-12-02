import { MessageFlags } from "discord.js";
import { getPoll, renderPoll, vote } from "../lib/polls.js";
import type { ButtonHandler } from "../types.js";

export const pollVote: ButtonHandler = {
  prefix: "poll",
  async execute(interaction, [indexText]) {
    const poll = getPoll(interaction.message.id);
    if (!poll) {
      await interaction.reply({
        content: "This poll has expired (or the bot restarted).",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (!vote(poll, interaction.user.id, Number(indexText))) {
      await interaction.reply({ content: "Voting is closed.", flags: MessageFlags.Ephemeral });
      return;
    }
    await interaction.update({ content: renderPoll(poll), allowedMentions: { parse: [] } });
  },
};
