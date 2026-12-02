import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { upgradeWebSocket } from "@hono/node-server";
import type { ServerMessage } from "../../shared/protocol.js";
import type { DiscordApi } from "./discord-api.js";
import { RoomStore } from "./rooms.js";
import { handleClose, handleMessage, type Conn, type Hub } from "./session.js";

export function createApp(api: DiscordApi, now: () => number = Date.now) {
  const rooms = new RoomStore();
  const sockets = new Map<string, Set<Conn>>(); // instanceId -> connections

  const hub: Hub = {
    rooms,
    api,
    now,
    broadcast(instanceId, msg: ServerMessage) {
      for (const c of sockets.get(instanceId) ?? []) c.send(msg);
    },
  };

  const app = new Hono();
  app.use("*", secureHeaders());

  app.get("/api/health", (c) => c.json({ ok: true, rooms: rooms.size }));

  // OAuth code -> access token. The client secret stays here.
  app.post("/api/token", bodyLimit({ maxSize: 2 * 1024 }), async (c) => {
    const body = (await c.req.json().catch(() => null)) as { code?: unknown } | null;
    if (!body || typeof body.code !== "string" || body.code.length > 200) return c.json({ error: "bad_request" }, 400);
    const accessToken = await api.exchangeCode(body.code);
    if (!accessToken) return c.json({ error: "exchange_failed" }, 502);
    return c.json({ access_token: accessToken });
  });

  app.get(
    "/api/ws",
    upgradeWebSocket(() => {
      const conn: Conn = { userId: null, instanceId: null, send: () => {}, close: () => {} };
      let queue = Promise.resolve(); // process one connection's messages in order
      return {
        onOpen(_evt, ws) {
          conn.send = (msg) => ws.send(JSON.stringify(msg));
          conn.close = () => ws.close(1008, "policy");
        },
        onMessage(evt, _ws) {
          const raw = typeof evt.data === "string" ? evt.data : "";
          queue = queue
            .then(async () => {
              const wasAnon = conn.instanceId === null;
              await handleMessage(hub, conn, raw);
              if (wasAnon && conn.instanceId) {
                let set = sockets.get(conn.instanceId);
                if (!set) sockets.set(conn.instanceId, (set = new Set()));
                set.add(conn);
                // welcome was sent before registration; push state again so this socket is in sync
                conn.send({ type: "state", state: rooms.view(conn.instanceId) });
              }
            })
            .catch((err: unknown) => console.error("ws message failed", err));
        },
        onClose() {
          if (conn.instanceId) sockets.get(conn.instanceId)?.delete(conn);
          handleClose(hub, conn);
        },
      };
    }),
  );

  return { app, rooms };
}
