import type { ButtonHandler } from "../types.js";
import { pollVote } from "./poll-vote.js";

export const buttonHandlers: ButtonHandler[] = [pollVote];
export const buttonMap = new Map(buttonHandlers.map((h) => [h.prefix, h]));
