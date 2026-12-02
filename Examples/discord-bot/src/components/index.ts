import type { ButtonHandler } from "../types.js";
import { pollClose } from "./poll-close.js";
import { pollVote } from "./poll-vote.js";
import { remindCancel } from "./remind-cancel.js";

export const buttonHandlers: ButtonHandler[] = [pollVote, pollClose, remindCancel];
export const buttonMap = new Map(buttonHandlers.map((h) => [h.prefix, h]));
