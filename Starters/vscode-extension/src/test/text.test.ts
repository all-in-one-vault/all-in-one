import * as assert from "node:assert/strict";
import { computeStats, countWords, formatDate, readingMinutes } from "../lib/text";

suite("text utils", () => {
  test("counts words", () => {
    assert.equal(countWords("Hello, world! It's 2026."), 4);
    assert.equal(countWords(""), 0);
  });

  test("reading time is at least one minute for non-empty text", () => {
    assert.equal(readingMinutes(0, 230), 0);
    assert.equal(readingMinutes(10, 230), 1);
    assert.equal(readingMinutes(460, 230), 2);
  });

  test("formats dates", () => {
    const d = new Date(2026, 10, 28);
    assert.equal(formatDate(d, "iso"), "2026-11-28");
    assert.equal(formatDate(d, "uk"), "28/11/2026");
    assert.equal(formatDate(d, "long"), "28 November 2026");
  });

  test("computes stats", () => {
    assert.deepEqual(computeStats("a b\nc", 230), { words: 3, characters: 5, lines: 2, minutes: 1 });
  });
});
