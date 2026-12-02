export type DateFormat = "iso" | "uk" | "long";

export function countWords(text: string): number {
  const m = text.match(/[\p{L}\p{N}'’-]+/gu);
  return m ? m.length : 0;
}

export function readingMinutes(words: number, wpm: number): number {
  if (words === 0) return 0;
  return Math.max(1, Math.round(words / Math.max(1, wpm)));
}

export function formatDate(d: Date, format: DateFormat): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  switch (format) {
    case "uk":
      return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    case "long":
      return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    default:
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
}

export type Stats = { words: number; characters: number; lines: number; minutes: number };

export function computeStats(text: string, wpm: number): Stats {
  const words = countWords(text);
  return {
    words,
    characters: text.length,
    lines: text.length === 0 ? 0 : text.split(/\r?\n/).length,
    minutes: readingMinutes(words, wpm),
  };
}
