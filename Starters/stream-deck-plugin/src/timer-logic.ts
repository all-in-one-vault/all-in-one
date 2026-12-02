/** Pure timer state machine: no Stream Deck imports, unit-tested with Vitest. */

export type TimerState =
  | { phase: "idle"; durationMs: number }
  | { phase: "running"; durationMs: number; endsAt: number }
  | { phase: "paused"; durationMs: number; remainingMs: number }
  | { phase: "done"; durationMs: number };

export const idle = (minutes: number): TimerState => ({ phase: "idle", durationMs: clampMinutes(minutes) * 60_000 });

export function clampMinutes(m: unknown): number {
  const n = typeof m === "number" ? m : Number(m);
  return Number.isFinite(n) ? Math.min(180, Math.max(1, Math.round(n))) : 25;
}

/** Short press: start, pause or resume. */
export function toggle(s: TimerState, now: number): TimerState {
  switch (s.phase) {
    case "idle":
    case "done":
      return { phase: "running", durationMs: s.durationMs, endsAt: now + s.durationMs };
    case "running":
      return { phase: "paused", durationMs: s.durationMs, remainingMs: Math.max(0, s.endsAt - now) };
    case "paused":
      return { phase: "running", durationMs: s.durationMs, endsAt: now + s.remainingMs };
  }
}

/** Called every second; turns a finished run into "done". */
export function tick(s: TimerState, now: number): TimerState {
  return s.phase === "running" && now >= s.endsAt ? { phase: "done", durationMs: s.durationMs } : s;
}

export function remainingMs(s: TimerState, now: number): number {
  switch (s.phase) {
    case "idle":
      return s.durationMs;
    case "running":
      return Math.max(0, s.endsAt - now);
    case "paused":
      return s.remainingMs;
    case "done":
      return 0;
  }
}

export function formatTitle(s: TimerState, now: number): string {
  if (s.phase === "done") return "Done!";
  const total = Math.ceil(remainingMs(s, now) / 1000);
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return s.phase === "paused" ? `${mm}:${ss}\nPaused` : `${mm}:${ss}`;
}

export const LONG_PRESS_MS = 1000;
export const isLongPress = (downAt: number, upAt: number): boolean => upAt - downAt >= LONG_PRESS_MS;
