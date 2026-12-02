import type { SlashCommand } from "../types.js";
import { ping } from "./ping.js";
import { poll } from "./poll.js";
import { profile } from "./profile.js";
import { remind } from "./remind.js";

export const commands: SlashCommand[] = [ping, poll, remind, profile];
export const commandMap = new Map(commands.map((c) => [c.data.name, c]));
