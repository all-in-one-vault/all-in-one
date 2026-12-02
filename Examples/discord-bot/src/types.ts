import type {
  AutocompleteInteraction,
  ButtonInteraction,
  ChatInputCommandInteraction,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
} from "discord.js";

export interface SlashCommand {
  /** Any SlashCommandBuilder variant; only name + toJSON are needed. */
  data: { name: string; toJSON(): RESTPostAPIChatInputApplicationCommandsJSONBody };
  cooldownSeconds?: number;
  execute(interaction: ChatInputCommandInteraction): Promise<void>;
  autocomplete?(interaction: AutocompleteInteraction): Promise<void>;
}

export interface ButtonHandler {
  /** Matches interaction.customId === prefix or customId.startsWith(prefix + ":") */
  prefix: string;
  execute(interaction: ButtonInteraction, args: string[]): Promise<void>;
}
