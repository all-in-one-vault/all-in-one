import { GuildMember, MessageFlags, SlashCommandBuilder } from "discord.js";
import { profileCard } from "../lib/cards.js";
import { countPollsBy } from "../lib/polls.js";
import { services } from "../lib/services.js";
import type { SlashCommand } from "../types.js";

export const profile: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("profile")
    .setDescription("Show a profile card for you or another member")
    .addUserOption((o) => o.setName("user").setDescription("Whose profile (default: you)"))
    .addBooleanOption((o) =>
      o.setName("share").setDescription("Post it for everyone (default: only you can see it)"),
    ),
  cooldownSeconds: 5,
  async execute(interaction) {
    const user = interaction.options.getUser("user") ?? interaction.user;
    const share = interaction.options.getBoolean("share") ?? false;
    const member =
      interaction.options.getMember("user") ?? (user.id === interaction.user.id ? interaction.member : null);
    const guildMember = member instanceof GuildMember ? member : null;

    const roles = guildMember
      ? guildMember.roles.cache
          .filter((r) => r.id !== interaction.guildId)
          .sort((a, b) => b.position - a.position)
      : null;

    const card = profileCard({
      userId: user.id,
      displayName: guildMember?.displayName ?? user.displayName,
      username: user.username,
      avatarUrl: (guildMember ?? user).displayAvatarURL({ size: 256 }),
      createdAt: user.createdTimestamp,
      joinedAt: guildMember?.joinedTimestamp ?? undefined,
      topRoles: roles ? [...roles.values()].slice(0, 3).map((r) => r.name) : [],
      roleCount: roles?.size ?? 0,
      pollsStarted: countPollsBy(user.id),
      pendingReminders: services.reminders.countFor(user.id),
      accentColor: guildMember?.displayColor || undefined,
    });

    // About one person → ephemeral unless they ask to share (Discord Bot UX note, "Ephemeral vs public").
    await interaction.reply({
      ...card,
      flags: share ? MessageFlags.IsComponentsV2 : MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  },
};
