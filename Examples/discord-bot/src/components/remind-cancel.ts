import { MessageFlags } from "discord.js";
import { errorCard, reminderCancelledCard } from "../lib/cards.js";
import { services } from "../lib/services.js";
import type { ButtonHandler } from "../types.js";

export const remindCancel: ButtonHandler = {
  prefix: "remind",
  async execute(interaction, [action = "", id = ""]) {
    if (action !== "cancel") return;
    const removed = await services.reminders.cancel(id, interaction.user.id);
    if (!removed) {
      await interaction.reply({
        ...errorCard("That reminder was already sent or cancelled."),
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
      return;
    }
    await interaction.update({ ...reminderCancelledCard(removed), allowedMentions: { parse: [] } });
  },
};
