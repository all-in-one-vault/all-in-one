import { z } from "zod";

/** Messages the browser sends. Every one is validated on the server; never trust the iframe. */
export const ClientMessage = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("hello"),
    accessToken: z.string().min(10).max(200),
    instanceId: z.string().min(1).max(100),
  }),
  z.object({ type: z.literal("tap") }),
  z.object({ type: z.literal("reset") }),
]);
export type ClientMessage = z.infer<typeof ClientMessage>;

export type PlayerView = { id: string; name: string; taps: number };

/** Messages the server sends. */
export type ServerMessage =
  | { type: "welcome"; you: string; state: RoomView }
  | { type: "state"; state: RoomView }
  | { type: "error"; code: "bad_message" | "not_in_instance" | "rate_limited" | "auth_failed"; message: string };

export type RoomView = {
  round: number;
  target: number;
  winner: string | null;
  players: PlayerView[];
};

export const MAX_MESSAGE_BYTES = 1024;

export function parseClientMessage(raw: string): ClientMessage | null {
  if (raw.length > MAX_MESSAGE_BYTES) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  const result = ClientMessage.safeParse(data);
  return result.success ? result.data : null;
}
