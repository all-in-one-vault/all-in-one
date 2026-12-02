import { ActivityType, type Client, Events } from "discord.js";
import { startReminderLoop } from "../lib/reminder-loop.js";
import { logger } from "../logger.js";

export function registerReady(client: Client): void {
  client.once(Events.ClientReady, (c) => {
    logger.info("ready", { user: c.user.tag, guilds: c.guilds.cache.size });
    c.user.setActivity({ name: "/poll · /remind · /profile", type: ActivityType.Listening });
    startReminderLoop(c);
  });
}
