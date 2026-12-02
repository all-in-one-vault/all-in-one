import { type Client, Events, type Interaction, MessageFlags } from "discord.js";
import { commandMap } from "../commands/index.js";
import { buttonMap } from "../components/index.js";
import { checkCooldown } from "../lib/cooldowns.js";
import { logger } from "../logger.js";

async function replyError(interaction: Interaction, text: string) {
  if (!interaction.isRepliable()) return;
  const payload = { content: text, flags: MessageFlags.Ephemeral } as const;
  if (interaction.replied || interaction.deferred) await interaction.followUp(payload).catch(() => {});
  else await interaction.reply(payload).catch(() => {});
}

export function registerInteractionCreate(client: Client): void {
  client.on(Events.InteractionCreate, async (interaction) => {
    try {
      if (interaction.isChatInputCommand()) {
        const command = commandMap.get(interaction.commandName);
        if (!command) return replyError(interaction, "Unknown command. It may have been removed.");

        const wait = checkCooldown(command.data.name, interaction.user.id, command.cooldownSeconds ?? 0);
        if (wait > 0) return replyError(interaction, `Slow down: try again in ${wait}s.`);

        await command.execute(interaction);
        return;
      }

      if (interaction.isAutocomplete()) {
        await commandMap.get(interaction.commandName)?.autocomplete?.(interaction);
        return;
      }

      if (interaction.isButton()) {
        const [prefix = "", ...args] = interaction.customId.split(":");
        const handler = buttonMap.get(prefix);
        if (!handler) return replyError(interaction, "This button no longer works.");
        await handler.execute(interaction, args);
      }
    } catch (err) {
      logger.error("interaction failed", err);
      await replyError(interaction, "Something went wrong. It has been logged.");
    }
  });
}
