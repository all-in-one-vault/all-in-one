import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ReminderStore } from "./reminders.js";

const dirs: string[] = [];
const tempFile = () => {
  const d = mkdtempSync(join(tmpdir(), "rem-"));
  dirs.push(d);
  return join(d, "reminders.json");
};
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const base = { userId: "u1", channelId: "c1", text: "Stretch", createdAt: 0 };

describe("ReminderStore", () => {
  it("survives a restart (reload from file)", async () => {
    const file = tempFile();
    const a = new ReminderStore(file);
    await a.load();
    await a.add({ ...base, id: "r1", dueAt: 1000 });
    const b = new ReminderStore(file);
    await b.load();
    expect(b.countFor("u1")).toBe(1);
  });

  it("only hands out due reminders, once", async () => {
    const s = new ReminderStore(tempFile());
    await s.load();
    await s.add({ ...base, id: "r1", dueAt: 1000 });
    await s.add({ ...base, id: "r2", dueAt: 5000 });
    expect((await s.takeDue(2000)).map((r) => r.id)).toEqual(["r1"]);
    expect(await s.takeDue(2000)).toEqual([]);
  });

  it("lets only the owner cancel", async () => {
    const s = new ReminderStore(tempFile());
    await s.load();
    await s.add({ ...base, id: "r1", dueAt: 1000 });
    expect(await s.cancel("r1", "someone-else")).toBeUndefined();
    expect((await s.cancel("r1", "u1"))?.id).toBe("r1");
  });
});
