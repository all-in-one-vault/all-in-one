import { describe, expect, it } from "vitest";
import type { ServerMessage } from "../shared/protocol";
import type { DiscordApi } from "../server/src/discord-api";
import { RoomStore } from "../server/src/rooms";
import { handleMessage, type Conn, type Hub } from "../server/src/session";

const fakeApi: DiscordApi = {
  exchangeCode: async () => "token",
  getUser: async (t) => (t === "good-token-123" ? { id: "u1", username: "alice", global_name: "Alice" } : null),
  instanceHasUser: async (instanceId, userId) => instanceId === "inst-1" && userId === "u1",
};

function setup() {
  const sent: ServerMessage[] = [];
  let closed = false;
  const hub: Hub = { rooms: new RoomStore(), api: fakeApi, broadcast: () => {}, now: () => 10_000 };
  const conn: Conn = { userId: null, instanceId: null, send: (m) => sent.push(m), close: () => (closed = true) };
  return { hub, conn, sent, isClosed: () => closed };
}

describe("handleMessage", () => {
  it("rejects malformed JSON", async () => {
    const { hub, conn, sent } = setup();
    await handleMessage(hub, conn, "{not json");
    expect(sent[0]).toMatchObject({ type: "error", code: "bad_message" });
  });

  it("refuses taps before hello", async () => {
    const { hub, conn, sent } = setup();
    await handleMessage(hub, conn, JSON.stringify({ type: "tap" }));
    expect(sent[0]).toMatchObject({ type: "error", code: "auth_failed" });
  });

  it("closes a connection whose user is not in the instance", async () => {
    const { hub, conn, sent, isClosed } = setup();
    await handleMessage(hub, conn, JSON.stringify({ type: "hello", accessToken: "good-token-123", instanceId: "other" }));
    expect(sent[0]).toMatchObject({ code: "not_in_instance" });
    expect(isClosed()).toBe(true);
  });

  it("welcomes a verified user and counts taps", async () => {
    const { hub, conn, sent } = setup();
    await handleMessage(hub, conn, JSON.stringify({ type: "hello", accessToken: "good-token-123", instanceId: "inst-1" }));
    expect(sent[0]).toMatchObject({ type: "welcome", you: "u1" });
    await handleMessage(hub, conn, JSON.stringify({ type: "tap" }));
    expect(hub.rooms.view("inst-1").players[0]).toMatchObject({ name: "Alice", taps: 1 });
  });
});
