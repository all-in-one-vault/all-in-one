// Pure juice maths from "Game Feel and Juice" so it can be unit tested.

/** Trauma model: events add trauma (0-1), shake = trauma², decays linearly. */
export class Trauma {
  value = 0;
  constructor(
    public decayPerSecond = 1.5,
    public maxOffset = 14,
    public maxAngleDeg = 3,
  ) {}
  add(amount: number): void {
    this.value = Math.min(1, this.value + amount);
  }
  update(dtMs: number): void {
    this.value = Math.max(0, this.value - (this.decayPerSecond * dtMs) / 1000);
  }
  /** Smooth pseudo-noise (sum of sines) instead of random jitter every frame. */
  offset(timeMs: number, enabled = true): { x: number; y: number; angle: number } {
    if (!enabled || this.value <= 0) return { x: 0, y: 0, angle: 0 };
    const shake = this.value * this.value;
    const t = timeMs / 1000;
    const n = (seed: number) => Math.sin(t * 23 + seed) * 0.6 + Math.sin(t * 37 + seed * 2.1) * 0.4;
    return { x: this.maxOffset * shake * n(1), y: this.maxOffset * shake * n(7), angle: this.maxAngleDeg * shake * n(13) };
  }
}

/** ±variance pitch randomisation for repeated sounds (default ±8 %). */
export function pitchVariance(rng: () => number = Math.random, variance = 0.08): number {
  return 1 + (rng() * 2 - 1) * variance;
}

/** Combo grows by 1 per catch within the window, capped; multiplier rises every 5. */
export function comboMultiplier(combo: number): number {
  return Math.min(5, 1 + Math.floor(combo / 5));
}

/** Difficulty: spawn interval shrinks with time, never below a floor. */
export function spawnInterval(elapsedMs: number, start = 900, floor = 320): number {
  return Math.max(floor, start - elapsedMs / 60);
}
