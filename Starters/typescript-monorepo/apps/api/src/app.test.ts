import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";

describe("api", () => {
  it("creates and lists todos", async () => {
    const app = createApp();
    const created = await app.request("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Ship it" }),
    });
    expect(created.status).toBe(201);

    const list = await app.request("/api/todos");
    const body = (await list.json()) as { summary: { total: number } };
    expect(body.summary.total).toBe(1);
  });

  it("rejects an empty title", async () => {
    const res = await createApp().request("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "  " }),
    });
    expect(res.status).toBe(400);
  });
});
