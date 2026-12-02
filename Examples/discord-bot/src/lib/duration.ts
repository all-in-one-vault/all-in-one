const UNIT_MS: Record<string, number> = {
  s: 1_000,
  sec: 1_000,
  secs: 1_000,
  second: 1_000,
  seconds: 1_000,
  m: 60_000,
  min: 60_000,
  mins: 60_000,
  minute: 60_000,
  minutes: 60_000,
  h: 3_600_000,
  hr: 3_600_000,
  hrs: 3_600_000,
  hour: 3_600_000,
  hours: 3_600_000,
  d: 86_400_000,
  day: 86_400_000,
  days: 86_400_000,
  w: 604_800_000,
  week: 604_800_000,
  weeks: 604_800_000,
};

export const MIN_MS = 60_000; // 1 minute
export const MAX_MS = 30 * 86_400_000; // 30 days

export type DurationResult = { ok: true; ms: number } | { ok: false; reason: string };

/** Parses "10m", "1h30m", "in 2 hours", "1 day 4h". */
export function parseDuration(input: string): DurationResult {
  const text = input
    .trim()
    .toLowerCase()
    .replace(/^in\s+/, "");
  const re = /(\d+(?:\.\d+)?)\s*([a-z]+)/g;
  let total = 0;
  let consumed = "";
  for (const m of text.matchAll(re)) {
    const unit = UNIT_MS[m[2] ?? ""];
    if (!unit)
      return { ok: false, reason: `I don't know the unit "${m[2]}". Use m, h or d, like \`45m\` or \`2h\`.` };
    total += Number(m[1]) * unit;
    consumed += m[0];
  }
  if (!total || consumed.replace(/\s+/g, "") !== text.replace(/\s+|and|,/g, "")) {
    return {
      ok: false,
      reason: `I couldn't read \`${input.slice(0, 40)}\`. Try \`10m\`, \`2h30m\` or \`in 3 days\`.`,
    };
  }
  if (total < MIN_MS) return { ok: false, reason: "Reminders need to be at least 1 minute away." };
  if (total > MAX_MS) return { ok: false, reason: "Reminders can be at most 30 days away." };
  return { ok: true, ms: Math.round(total) };
}
