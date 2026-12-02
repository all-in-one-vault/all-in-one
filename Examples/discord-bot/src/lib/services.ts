import { ReminderStore } from "./reminders.js";

/** Shared singletons. REMINDERS_FILE is validated in env.ts before this module is used. */
export const services = {
  reminders: new ReminderStore(process.env.REMINDERS_FILE ?? "./data/reminders.json"),
};
