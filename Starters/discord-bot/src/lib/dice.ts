export type DiceSpec = { count: number; sides: number; modifier: number };

/** Parses "2d6+3", "d20", "4d8-1". Limits stop abuse (no 1000d1000). */
export function parseDice(input: string): DiceSpec | null {
  const m = /^\s*(\d{0,2})d(\d{1,3})\s*([+-]\s*\d{1,3})?\s*$/i.exec(input);
  if (!m) return null;
  const count = m[1] ? Number(m[1]) : 1;
  const sides = Number(m[2]);
  const modifier = m[3] ? Number(m[3].replace(/\s+/g, "")) : 0;
  if (count < 1 || count > 20 || sides < 2 || sides > 1000) return null;
  return { count, sides, modifier };
}

export function rollDice(
  spec: DiceSpec,
  rng: () => number = Math.random,
): { rolls: number[]; total: number } {
  const rolls = Array.from({ length: spec.count }, () => 1 + Math.floor(rng() * spec.sides));
  return { rolls, total: rolls.reduce((a, b) => a + b, 0) + spec.modifier };
}
