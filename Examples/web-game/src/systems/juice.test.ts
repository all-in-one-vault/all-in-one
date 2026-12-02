import { describe, expect, it } from "vitest";
import { comboMultiplier, pitchVariance, spawnInterval, Trauma } from "./juice";

describe("Trauma", () => {
  it("caps at 1, decays linearly, and shakes by trauma squared", () => {
    const t = new Trauma(1.5, 10);
    t.add(0.7);
    t.add(0.7);
    expect(t.value).toBe(1);
    t.update(400);
    expect(t.value).toBeCloseTo(0.4);
    const o = t.offset(1234);
    expect(Math.abs(o.x)).toBeLessThanOrEqual(10 * 0.16 + 1e-9);
  });
  it("is still when disabled or calm", () => {
    const t = new Trauma();
    expect(t.offset(5)).toEqual({ x: 0, y: 0, angle: 0 });
    t.add(1);
    expect(t.offset(5, false)).toEqual({ x: 0, y: 0, angle: 0 });
  });
});

describe("tuning", () => {
  it("pitch stays within ±8 %", () => {
    expect(pitchVariance(() => 0)).toBeCloseTo(0.92);
    expect(pitchVariance(() => 1)).toBeCloseTo(1.08);
  });
  it("combo multiplier steps every 5 and caps at x5", () => {
    expect([0, 4, 5, 12, 99].map(comboMultiplier)).toEqual([1, 1, 2, 3, 5]);
  });
  it("spawn interval speeds up but never below the floor", () => {
    expect(spawnInterval(0)).toBe(900);
    expect(spawnInterval(10 * 60_000)).toBe(320);
  });
});
