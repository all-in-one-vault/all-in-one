import { ActivityType, type Client, Events } from "discord.js";
import { logger } from "../logger.js";

export function registerReady(client: Client): void {
  client.once(Events.ClientReady, (c) => {
    logger.info("ready", { user: c.user.tag, guilds: c.guilds.cache.size });
    c.user.setActivity({ name: "/roll and /poll", type: ActivityType.Listening });
  });
}
