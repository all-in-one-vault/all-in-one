import { parseClientMessage, type ServerMessage } from "../../shared/protocol.js";
import type { DiscordApi } from "./discord-api.js";
import type { RoomStore } from "./rooms.js";

/** One WebSocket connection. Transport-agnostic: `send` and `broadcast` are injected. */
export type Conn = {
  userId: string | null;
  instanceId: string | null;
  send: (msg: ServerMessage) => void;
  close: () => void;
};

export type Hub = {
  rooms: RoomStore;
  api: DiscordApi;
  broadcast: (instanceId: string, msg: ServerMessage) => void;
  now: () => number;
};

export async function handleMessage(hub: Hub, conn: Conn, raw: string): Promise<void> {
  const msg = parseClientMessage(raw);
  if (!msg) {
    conn.send({ type: "error", code: "bad_message", message: "Unrecognised message" });
    return;
  }

  // The first message must be hello; everything else needs an authenticated connection.
  if (msg.type === "hello") {
    if (conn.userId) return; // ignore repeats
    const user = await hub.api.getUser(msg.accessToken);
    if (!user) {
      conn.send({ type: "error", code: "auth_failed", message: "Could not verify your Discord account" });
      conn.close();
      return;
    }
    if (!(await hub.api.instanceHasUser(msg.instanceId, user.id))) {
      conn.send({ type: "error", code: "not_in_instance", message: "You are not in this activity" });
      conn.close();
      return;
    }
    conn.userId = user.id;
    conn.instanceId = msg.instanceId;
    hub.rooms.join(msg.instanceId, { id: user.id, name: (user.global_name ?? user.username).slice(0, 32) });
    conn.send({ type: "welcome", you: user.id, state: hub.rooms.view(msg.instanceId) });
    hub.broadcast(msg.instanceId, { type: "state", state: hub.rooms.view(msg.instanceId) });
    return;
  }

  if (!conn.userId || !conn.instanceId) {
    conn.send({ type: "error", code: "auth_failed", message: "Say hello first" });
    return;
  }

  if (msg.type === "tap") {
    const result = hub.rooms.tap(conn.instanceId, conn.userId, hub.now());
    if (result === "rate_limited") {
      conn.send({ type: "error", code: "rate_limited", message: "Slow down" });
      return;
    }
    if (result === "ok") hub.broadcast(conn.instanceId, { type: "state", state: hub.rooms.view(conn.instanceId) });
    return;
  }

  // reset: only allowed once a round has a winner, so one player can't wipe a live round.
  const view = hub.rooms.view(conn.instanceId);
  if (view.winner) {
    hub.rooms.reset(conn.instanceId);
    hub.broadcast(conn.instanceId, { type: "state", state: hub.rooms.view(conn.instanceId) });
  }
}

export function handleClose(hub: Hub, conn: Conn): void {
  if (!conn.userId || !conn.instanceId) return;
  hub.rooms.leave(conn.instanceId, conn.userId);
  hub.broadcast(conn.instanceId, { type: "state", state: hub.rooms.view(conn.instanceId) });
}
