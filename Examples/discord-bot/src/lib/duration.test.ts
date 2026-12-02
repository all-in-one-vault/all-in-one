import { describe, expect, it } from "vitest";
import { parseDuration } from "./duration.js";

describe("parseDuration", () => {
  it.each([
    ["10m", 600_000],
    ["1h30m", 5_400_000],
    ["in 2 hours", 7_200_000],
    ["1 day 4h", 100_800_000],
    ["1.5h", 5_400_000],
    ["2h and 5m", 7_500_000],
  ])("parses %s", (input, ms) => {
    expect(parseDuration(input)).toEqual({ ok: true, ms });
  });

  it.each([["tomorow 9"], ["5 parsecs"], ["30s"], ["45d"], [""]])(
    "rejects %s with a helpful reason",
    (input) => {
      const r = parseDuration(input);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.reason.length).toBeGreaterThan(10);
    },
  );
});
