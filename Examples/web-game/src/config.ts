export const W = 960;
export const H = 540;
export const COLORS = {
  bg: 0x070a14,
  ship: 0x7cf7ff,
  star: 0xffd166,
  meteor: 0xff5d73,
  text: "#e8ecff",
  muted: "#8a93b8",
  accent: "#7cf7ff",
  gold: "#ffd166",
} as const;
export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
/** ?demo turns on an autopilot (used for screenshots and attract mode). */
export const DEMO = new URLSearchParams(location.search).has("demo");
