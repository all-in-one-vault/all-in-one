import { describe, expect, it } from "vitest";
import { badgeText, countMatches, countWords, keywordRegex } from "@/utils/text";

describe("text utils", () => {
  it("counts words including accents and apostrophes", () => {
    expect(countWords("Hello, café owner's world!")).toBe(4);
    expect(countWords("   ")).toBe(0);
  });

  it("matches whole words case-insensitively", () => {
    expect(countMatches("Privacy matters. privacy-first, not privacyless", "privacy")).toBe(2);
  });

  it("escapes regex characters in the keyword", () => {
    expect(countMatches("C++ and C++ again", "C++")).toBe(2);
    expect(keywordRegex("  ")).toBeNull();
  });

  it("formats the badge", () => {
    expect(badgeText(0)).toBe("");
    expect(badgeText(12)).toBe("12");
    expect(badgeText(5000)).toBe("999+");
  });
});
