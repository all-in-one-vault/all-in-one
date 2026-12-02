const lastUse = new Map<string, number>(); // `${command}:${userId}` → timestamp

/** Returns seconds left, or 0 if the user may run the command now (and records the use). */
export function checkCooldown(command: string, userId: string, seconds: number, now = Date.now()): number {
  if (seconds <= 0) return 0;
  const key = `${command}:${userId}`;
  const last = lastUse.get(key) ?? 0;
  const left = last + seconds * 1000 - now;
  if (left > 0) return Math.ceil(left / 1000);
  lastUse.set(key, now);
  return 0;
}
