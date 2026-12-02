import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { parseDice, rollDice } from "../lib/dice.js";
import type { SlashCommand } from "../types.js";

export const roll: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("roll")
    .setDescription("Roll dice, e.g. 2d6+3")
    .addStringOption((o) =>
      o
        .setName("dice")
        .setDescription("Dice notation like d20 or 2d6+3")
        .setRequired(true)
        .setMaxLength(12)
        .setAutocomplete(true),
    ),
  cooldownSeconds: 2,
  async execute(interaction) {
    const input = interaction.options.getString("dice", true);
    const spec = parseDice(input);
    if (!spec) {
      await interaction.reply({
        content: "Try something like `d20` or `2d6+3` (max 20 dice, 1000 sides).",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    const { rolls, total } = rollDice(spec);
    const mod = spec.modifier ? ` ${spec.modifier > 0 ? "+" : "-"} ${Math.abs(spec.modifier)}` : "";
    await interaction.reply(`🎲 **${input}** → [${rolls.join(", ")}]${mod} = **${total}**`);
  },
  async autocomplete(interaction) {
    const focused = interaction.options.getFocused().toLowerCase();
    const choices = ["d20", "d6", "2d6", "d100", "4d6", "d20+5"].filter((c) => c.startsWith(focused));
    await interaction.respond(choices.slice(0, 25).map((c) => ({ name: c, value: c })));
  },
};
