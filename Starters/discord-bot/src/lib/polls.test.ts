import { describe, expect, it } from "vitest";
import { createPoll, tally, vote } from "./polls.js";

describe("polls", () => {
  it("counts one vote per user and allows changing it", () => {
    const p = createPoll("m1", "Pizza?", ["Yes", "No"], 10);
    vote(p, "u1", 0);
    vote(p, "u2", 0);
    vote(p, "u1", 1);
    expect(tally(p)).toEqual([1, 1]);
  });

  it("rejects invalid options and closed polls", () => {
    const p = createPoll("m2", "Q", ["A", "B"], 1);
    expect(vote(p, "u1", 5)).toBe(false);
    expect(vote(p, "u1", 0, p.endsAt + 1)).toBe(false);
  });
});
