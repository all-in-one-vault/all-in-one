import { REST, Routes } from "discord.js";
import { commands } from "./commands/index.js";
import { env } from "./env.js";

const body = commands.map((c) => c.data.toJSON());
const rest = new REST().setToken(env.DISCORD_TOKEN);

if (env.DISCORD_GUILD_ID) {
  await rest.put(Routes.applicationGuildCommands(env.DISCORD_CLIENT_ID, env.DISCORD_GUILD_ID), { body });
  console.log(`Registered ${body.length} commands to guild ${env.DISCORD_GUILD_ID} (instant).`);
} else {
  await rest.put(Routes.applicationCommands(env.DISCORD_CLIENT_ID), { body });
  console.log(`Registered ${body.length} global commands (can take a while to appear in every client).`);
}
