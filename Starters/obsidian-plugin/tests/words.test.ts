import { describe, expect, it } from "vitest";
import { countWords, localDateKey, newDay, progressLabel, record, writtenToday } from "../src/words";

describe("countWords", () => {
  it("ignores frontmatter, code blocks, comments and URLs", () => {
    const md = [
      "---",
      "tags: [a, b]",
      "---",
      "Hello brave new world.",
      "```ts",
      "const notCounted = 1;",
      "```",
      "%% hidden comment %%",
      "See https://example.com/page now.",
    ].join("\n");
    expect(countWords(md)).toBe(6); // Hello brave new world See now
  });

  it("counts link text, not targets", () => {
    expect(countWords("Read [[Some Note|this note]] and [the docs](https://x.y/z).")).toBe(6); // Read this note and the docs
  });

  it("counts words in languages without spaces", () => {
    expect(countWords("今日は良い天気です")).toBeGreaterThan(1);
  });
});

describe("daily tally", () => {
  it("measures net words per file and never goes negative", () => {
    const today = "2026-12-01";
    let t = newDay(today);
    t = record(t, "a.md", 100, today); // baseline 100
    t = record(t, "a.md", 160, today); // +60
    t = record(t, "b.md", 10, today); // baseline 10
    t = record(t, "b.md", 0, today); // deleted text: 0, not -10
    expect(writtenToday(t)).toBe(60);
  });

  it("starts a new day when the date changes", () => {
    let t = record(newDay("2026-11-30"), "a.md", 50, "2026-11-30");
    t = record(t, "a.md", 80, "2026-12-01");
    expect(t.date).toBe("2026-12-01");
    expect(writtenToday(t)).toBe(0); // 80 becomes the new baseline
  });

  it("formats progress and date keys", () => {
    expect(progressLabel(250, 500)).toBe("250 / 500 words (50%)");
    expect(localDateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});
