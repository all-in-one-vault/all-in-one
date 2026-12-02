import { describe, expect, it } from "vitest";
import { createApp } from "../server/src/app";

const api = {
  exchangeCode: async (code: string) => (code === "good" ? "tok" : null),
  getUser: async () => null,
  instanceHasUser: async () => false,
};

describe("HTTP routes", () => {
  it("exchanges a code", async () => {
    const { app } = createApp(api);
    const res = await app.request("/api/token", { method: "POST", body: JSON.stringify({ code: "good" }), headers: { "Content-Type": "application/json" } });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ access_token: "tok" });
  });

  it("rejects a missing code", async () => {
    const { app } = createApp(api);
    const res = await app.request("/api/token", { method: "POST", body: "{}", headers: { "Content-Type": "application/json" } });
    expect(res.status).toBe(400);
  });

  it("returns 502 when Discord refuses the code", async () => {
    const { app } = createApp(api);
    const res = await app.request("/api/token", { method: "POST", body: JSON.stringify({ code: "bad" }), headers: { "Content-Type": "application/json" } });
    expect(res.status).toBe(502);
  });
});
