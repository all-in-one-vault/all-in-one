import type { Client } from "discord.js";
import { logger } from "../logger.js";
import { reminderDueCard } from "./cards.js";
import { services } from "./services.js";

/** Checks every 30 s for due reminders. Due times live in the store, not in timers, so restarts are safe. */
export function startReminderLoop(client: Client, everyMs = 30_000): NodeJS.Timeout {
  const tick = async () => {
    for (const r of await services.reminders.takeDue()) {
      try {
        const channel = await client.channels.fetch(r.channelId);
        if (channel?.isSendable()) {
          await channel.send({ ...reminderDueCard(r), allowedMentions: { users: [r.userId] } });
        } else {
          const user = await client.users.fetch(r.userId);
          await user.send({ ...reminderDueCard(r), allowedMentions: { users: [r.userId] } });
        }
      } catch (err) {
        logger.warn("reminder delivery failed", { id: r.id, err: String(err) });
      }
    }
  };
  void tick();
  return setInterval(() => void tick(), everyMs);
}
