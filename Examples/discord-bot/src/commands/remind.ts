import { randomUUID } from "node:crypto";
import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { errorCard, reminderSetCard } from "../lib/cards.js";
import { parseDuration } from "../lib/duration.js";
import { services } from "../lib/services.js";
import type { SlashCommand } from "../types.js";

const ephemeralV2 = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;

export const remind: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("remind")
    .setDescription("Set a reminder in this channel")
    .addStringOption((o) =>
      o
        .setName("in")
        .setDescription("When, e.g. 10m, 2h30m, in 3 days")
        .setRequired(true)
        .setMaxLength(40)
        .setAutocomplete(true),
    )
    .addStringOption((o) =>
      o.setName("about").setDescription("What to remind you about").setRequired(true).setMaxLength(300),
    ),
  cooldownSeconds: 5,
  async execute(interaction) {
    const when = parseDuration(interaction.options.getString("in", true));
    if (!when.ok) {
      await interaction.reply({ ...errorCard(when.reason), flags: ephemeralV2 });
      return;
    }
    if (!services.reminders.canAdd(interaction.user.id)) {
      await interaction.reply({
        ...errorCard("You already have 25 reminders waiting. Cancel one first."),
        flags: ephemeralV2,
      });
      return;
    }
    const now = Date.now();
    const reminder = {
      id: randomUUID().slice(0, 8),
      userId: interaction.user.id,
      channelId: interaction.channelId,
      text: interaction.options.getString("about", true),
      dueAt: now + when.ms,
      createdAt: now,
    };
    await services.reminders.add(reminder);
    await interaction.reply({
      ...reminderSetCard(reminder),
      flags: ephemeralV2,
      allowedMentions: { parse: [] },
    });
  },
  async autocomplete(interaction) {
    const focused = interaction.options.getFocused().toLowerCase();
    const choices = ["10m", "30m", "1h", "2h", "1d", "3d", "1w"].filter((c) => c.startsWith(focused));
    await interaction.respond(choices.slice(0, 25).map((c) => ({ name: c, value: c })));
  },
};
