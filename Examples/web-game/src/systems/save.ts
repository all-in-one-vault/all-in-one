type Save = { v: 1; best: number; muted: boolean; shake: boolean };
const KEY = "comet-catcher.save";
const reducedMotion = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const DEFAULT: Save = { v: 1, best: 0, muted: false, shake: !reducedMotion };

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT };
    const data = JSON.parse(raw);
    return data?.v === 1 ? { ...DEFAULT, ...data } : { ...DEFAULT }; // migrate here when v changes
  } catch {
    return { ...DEFAULT }; // private mode, quota, sandboxed iframe on a portal
  }
}

export function writeSave(patch: Partial<Save>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...loadSave(), ...patch }));
  } catch {
    /* ignore */
  }
}
