import { describe, expect, it } from "vitest";
import { clampMinutes, formatTitle, idle, isLongPress, remainingMs, tick, toggle } from "../src/timer-logic";

describe("focus timer", () => {
  it("runs, pauses, resumes and finishes", () => {
    let s = idle(25);
    expect(formatTitle(s, 0)).toBe("25:00");
    s = toggle(s, 0); // start
    expect(formatTitle(s, 61_000)).toBe("23:59");
    s = toggle(s, 60_000); // pause with 24:00 left
    expect(formatTitle(s, 999_999)).toBe("24:00\nPaused");
    s = toggle(s, 100_000); // resume
    expect(remainingMs(s, 100_000)).toBe(24 * 60_000);
    s = tick(s, 100_000 + 24 * 60_000);
    expect(s.phase).toBe("done");
    expect(formatTitle(s, 0)).toBe("Done!");
  });

  it("clamps bad settings", () => {
    expect(clampMinutes("abc")).toBe(25);
    expect(clampMinutes(0)).toBe(1);
    expect(clampMinutes(999)).toBe(180);
    expect(clampMinutes("10")).toBe(10);
  });

  it("detects a long press", () => {
    expect(isLongPress(0, 999)).toBe(false);
    expect(isLongPress(0, 1000)).toBe(true);
  });
});
