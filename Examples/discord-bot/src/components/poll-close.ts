import { MessageFlags, PermissionFlagsBits } from "discord.js";
import { errorCard, pollCard } from "../lib/cards.js";
import { getPoll } from "../lib/polls.js";
import type { ButtonHandler } from "../types.js";

export const pollClose: ButtonHandler = {
  prefix: "pollclose",
  async execute(interaction, [pollId = ""]) {
    const poll = getPoll(pollId);
    const canManage = interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages) ?? false;
    if (!poll || (poll.ownerId !== interaction.user.id && !canManage)) {
      await interaction.reply({
        ...errorCard(
          poll
            ? "Only the person who started the poll (or someone with **Manage Messages**) can end it."
            : "This poll has already ended.",
        ),
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
      return;
    }
    poll.closed = true;
    await interaction.update({ ...pollCard(poll), allowedMentions: { parse: [] } });
  },
};
