import { describe, expect, it } from "vitest";
import { createRateLimiter, parseSignup } from "./validate";

describe("parseSignup", () => {
  it("normalises a valid email", () => {
    expect(parseSignup({ email: "  Ada@Example.COM " })).toEqual({ ok: true, email: "ada@example.com", bot: false });
  });

  it("explains a bad email in plain words", () => {
    const r = parseSignup({ email: "ada@" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/name@example.com/);
  });

  it("flags the honeypot", () => {
    expect(parseSignup({ email: "a@b.co", company: "Spam Ltd" })).toMatchObject({ ok: true, bot: true });
  });
});

describe("createRateLimiter", () => {
  it("allows the limit, blocks after, resets after the window", () => {
    const allow = createRateLimiter(2, 1000);
    expect(allow("ip", 0)).toBe(true);
    expect(allow("ip", 10)).toBe(true);
    expect(allow("ip", 20)).toBe(false);
    expect(allow("ip", 1001)).toBe(true);
  });
});
