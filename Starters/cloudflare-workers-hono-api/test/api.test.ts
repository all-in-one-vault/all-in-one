import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { purgeOld } from "../src/index";

const BASE = "https://feedback.example";
const admin = { Authorization: "Bearer test-admin-token" };

function submit(body: unknown, ip = "203.0.113.7") {
  return exports.default.fetch(`${BASE}/v1/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip },
    body: JSON.stringify(body),
  });
}

describe("feedback API", () => {
  it("accepts valid feedback and lists it for admins", async () => {
    const res = await submit({ app: "tray-timer", kind: "bug", message: "Crashes on resume" });
    expect(res.status).toBe(201);
    const list = await exports.default.fetch(`${BASE}/v1/feedback?app=tray-timer`, { headers: admin });
    const body = (await list.json()) as { items: { message: string }[]; nextCursor: string | null };
    expect(body.items.map((i) => i.message)).toEqual(["Crashes on resume"]);
    expect(body.nextCursor).toBeNull();
  });

  it("rejects invalid input with field paths", async () => {
    const res = await submit({ app: "Bad App!", kind: "rant", message: "x" });
    expect(res.status).toBe(400);
    const body = (await res.json()) as { issues: { path: string }[] };
    expect(body.issues.map((i) => i.path).sort()).toEqual(["app", "kind", "message"]);
  });

  it("refuses listing without the admin token", async () => {
    const res = await exports.default.fetch(`${BASE}/v1/feedback?app=x`, { headers: { Authorization: "Bearer wrong" } });
    expect(res.status).toBe(401);
  });

  it("paginates with a keyset cursor", async () => {
    for (let i = 0; i < 5; i++) await submit({ app: "pager", kind: "idea", message: `idea number ${i}` }, `198.51.100.${i}`);
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const url: string = `${BASE}/v1/feedback?app=pager&limit=2${cursor ? `&cursor=${cursor}` : ""}`;
      const res = await exports.default.fetch(url, { headers: admin });
      const page = (await res.json()) as { items: { id: string }[]; nextCursor: string | null };
      seen.push(...page.items.map((i) => i.id));
      cursor = page.nextCursor;
    } while (cursor);
    expect(seen).toHaveLength(5);
    expect(new Set(seen).size).toBe(5);
  });

  it("rate limits bursts from one IP", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await submit({ app: "burst", kind: "other", message: "spam spam" }, "192.0.2.50")).status);
    expect(statuses).toContain(429);
  });

  it("purges rows older than the retention window", async () => {
    await env.DB.prepare("INSERT INTO feedback (id, app, kind, message, created_at) VALUES ('old', 'a', 'bug', 'old one', 0)").run();
    expect(await purgeOld(env)).toBe(1);
  });
});
