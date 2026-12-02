// Tiny synthesised sound effects (no audio files to license or load). Web Audio starts after a gesture.
import { pitchVariance } from "./juice";

let ctx: AudioContext | null = null;
let muted = false;

export function setMuted(value: boolean): void {
  muted = value;
}
export function unlockAudio(): void {
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
}
export function suspendAudio(): void {
  if (ctx?.state === "running") void ctx.suspend();
}

function blip(freq: number, durMs: number, type: OscillatorType, gain = 0.12, slideTo?: number): void {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  const f = freq * pitchVariance();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo * pitchVariance(), t + durMs / 1000);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + durMs / 1000);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + durMs / 1000 + 0.02);
}

export const sfx = {
  /** Pitch climbs with the combo so streaks sound like progress. */
  catch: (combo: number) => blip(520 + Math.min(combo, 20) * 30, 90, "triangle", 0.1, 900 + combo * 30),
  hit: () => blip(160, 260, "sawtooth", 0.14, 60),
  click: () => blip(700, 40, "square", 0.05),
  over: () => blip(300, 600, "triangle", 0.12, 90),
};
