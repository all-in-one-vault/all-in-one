import { Client, GatewayIntentBits } from "discord.js";
import { env } from "./env.js";
import { registerInteractionCreate } from "./events/interaction-create.js";
import { registerReady } from "./events/ready.js";
import { services } from "./lib/services.js";
import { logger } from "./logger.js";

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
  allowedMentions: { parse: ["users"], repliedUser: false },
});

await services.reminders.load();
registerReady(client);
registerInteractionCreate(client);

client.on("error", (e) => logger.error("client error", e));
client.on("warn", (m) => logger.warn(m));
process.on("unhandledRejection", (e) => logger.error("unhandled rejection", e));

async function shutdown(signal: string) {
  logger.info("shutting down", { signal });
  await client.destroy();
  process.exit(0);
}
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

await client.login(env.DISCORD_TOKEN);
