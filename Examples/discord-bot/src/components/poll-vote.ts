import { MessageFlags } from "discord.js";
import { errorCard, pollCard } from "../lib/cards.js";
import { getPoll, vote } from "../lib/polls.js";
import type { ButtonHandler } from "../types.js";

const ephemeralV2 = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;

export const pollVote: ButtonHandler = {
  prefix: "poll",
  async execute(interaction, [pollId = "", indexText = ""]) {
    const poll = getPoll(pollId);
    if (!poll) {
      // Expired views say so instead of "Interaction failed" (Polish Pass, Discord list).
      await interaction.reply({
        ...errorCard("This poll has ended or the bot restarted, so votes are closed."),
        flags: ephemeralV2,
      });
      return;
    }
    if (!vote(poll, interaction.user.id, Number(indexText))) {
      await interaction.update({ ...pollCard(poll), allowedMentions: { parse: [] } }); // refresh to the closed state
      await interaction.followUp({ ...errorCard("Voting is closed for this poll."), flags: ephemeralV2 });
      return;
    }
    await interaction.update({ ...pollCard(poll), allowedMentions: { parse: [] } });
  },
};
