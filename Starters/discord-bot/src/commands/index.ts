import type { SlashCommand } from "../types.js";
import { ping } from "./ping.js";
import { poll } from "./poll.js";
import { roll } from "./roll.js";

export const commands: SlashCommand[] = [ping, roll, poll];
export const commandMap = new Map(commands.map((c) => [c.data.name, c]));
