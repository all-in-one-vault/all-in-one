import { describe, expect, it } from "vitest";
import { parseDice, rollDice } from "./dice.js";

describe("dice", () => {
  it("parses common forms", () => {
    expect(parseDice("2d6+3")).toEqual({ count: 2, sides: 6, modifier: 3 });
    expect(parseDice("d20")).toEqual({ count: 1, sides: 20, modifier: 0 });
    expect(parseDice("4d8 - 1")).toEqual({ count: 4, sides: 8, modifier: -1 });
  });

  it("rejects silly or malformed input", () => {
    expect(parseDice("99d6")).toBeNull();
    expect(parseDice("1d1")).toBeNull();
    expect(parseDice("hello")).toBeNull();
  });

  it("rolls deterministically with a fixed rng", () => {
    expect(rollDice({ count: 3, sides: 6, modifier: 1 }, () => 0.999)).toEqual({
      rolls: [6, 6, 6],
      total: 19,
    });
  });
});
