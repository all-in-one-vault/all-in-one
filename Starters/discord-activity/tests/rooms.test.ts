import { describe, expect, it } from "vitest";
import { MIN_TAP_INTERVAL_MS, RoomStore, TAP_TARGET } from "../server/src/rooms";

describe("RoomStore", () => {
  it("keeps instances separate", () => {
    const s = new RoomStore();
    s.join("i1", { id: "a", name: "A" });
    s.join("i2", { id: "b", name: "B" });
    expect(s.view("i1").players.map((p) => p.id)).toEqual(["a"]);
    expect(s.view("i2").players.map((p) => p.id)).toEqual(["b"]);
  });

  it("rate-limits taps faster than the minimum interval", () => {
    const s = new RoomStore();
    s.join("i", { id: "a", name: "A" });
    expect(s.tap("i", "a", 1000)).toBe("ok");
    expect(s.tap("i", "a", 1000 + MIN_TAP_INTERVAL_MS - 1)).toBe("rate_limited");
    expect(s.tap("i", "a", 1000 + MIN_TAP_INTERVAL_MS)).toBe("ok");
  });

  it("declares a winner at the target and ignores later taps", () => {
    const s = new RoomStore();
    s.join("i", { id: "a", name: "A" });
    let t = 0;
    for (let n = 0; n < TAP_TARGET; n++) s.tap("i", "a", (t += 100));
    expect(s.view("i").winner).toBe("a");
    expect(s.tap("i", "a", (t += 100))).toBe("ignored");
  });

  it("ignores taps from users who never joined", () => {
    const s = new RoomStore();
    s.join("i", { id: "a", name: "A" });
    expect(s.tap("i", "intruder", 5000)).toBe("ignored");
  });

  it("deletes a room when the last player leaves", () => {
    const s = new RoomStore();
    s.join("i", { id: "a", name: "A" });
    s.leave("i", "a");
    expect(s.size).toBe(0);
  });
});
