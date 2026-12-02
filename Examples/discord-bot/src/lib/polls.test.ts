import { describe, expect, it } from "vitest";
import { bar, createPoll, isOpen, parseOptions, tally, vote } from "./polls.js";

describe("polls", () => {
  it("counts one vote per user and allows changing it", () => {
    const p = createPoll("p1", "owner", "Pizza?", ["Yes", "No"], 10);
    vote(p, "u1", 0);
    vote(p, "u2", 0);
    vote(p, "u1", 1);
    expect(tally(p)).toEqual([1, 1]);
  });

  it("rejects invalid options and closed polls", () => {
    const p = createPoll("p2", "owner", "Q", ["A", "B"], 1);
    expect(vote(p, "u1", 5)).toBe(false);
    expect(vote(p, "u1", 0, p.endsAt + 1)).toBe(false);
    p.closed = true;
    expect(isOpen(p)).toBe(false);
  });

  it("parses options: trims, drops blanks and duplicates, caps at 5", () => {
    expect(parseOptions(" Yes | no | | YES | Maybe |a|b|c")).toEqual(["Yes", "no", "Maybe", "a", "b"]);
  });

  it("draws a proportional bar", () => {
    expect(bar(0)).toBe("▱".repeat(12));
    expect(bar(50)).toBe("▰".repeat(6) + "▱".repeat(6));
    expect(bar(100)).toBe("▰".repeat(12));
  });
});
