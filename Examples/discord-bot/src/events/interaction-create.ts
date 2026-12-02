import { randomBytes } from "node:crypto";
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
        if (wait > 0) {
          const at = Math.floor(Date.now() / 1000) + wait;
          return replyError(interaction, `Slow down: you can use /${command.data.name} again <t:${at}:R>.`);
        }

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
      const code = randomBytes(2).toString("hex").toUpperCase();
      logger.error(`interaction failed E-${code}`, err);
      await replyError(interaction, `Something broke on our side (code \`E-${code}\`). It has been logged.`);
    }
  });
}
