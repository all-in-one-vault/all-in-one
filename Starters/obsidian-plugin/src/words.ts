/** Pure helpers: no Obsidian imports, so they run in Vitest without the app. */

const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/;
const FENCED_CODE = /^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm;
const COMMENT = /%%[\s\S]*?%%/g;
const WIKILINK_ALIAS = /\[\[[^\]|]*\|([^\]]*)\]\]/g;
const WIKILINK = /\[\[([^\]]*)\]\]/g;
const MD_LINK = /!?\[([^\]]*)\]\([^)]*\)/g;
const URL = /\bhttps?:\/\/\S+/g;

export function countWords(markdown: string): number {
  const text = markdown
    .replace(FRONTMATTER, "")
    .replace(FENCED_CODE, "")
    .replace(COMMENT, "")
    .replace(WIKILINK_ALIAS, "$1")
    .replace(WIKILINK, "$1")
    .replace(MD_LINK, "$1")
    .replace(URL, "");
  // Intl.Segmenter counts words correctly for languages without spaces (Japanese, Chinese, Thai).
  const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });
  let n = 0;
  for (const s of segmenter.segment(text)) if (s.isWordLike) n++;
  return n;
}

export function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export interface DayTally {
  date: string;
  /** Word count per file path when first seen today. */
  baselines: Record<string, number>;
  /** Latest word count per file path today. */
  latest: Record<string, number>;
}

export function newDay(date: string): DayTally {
  return { date, baselines: {}, latest: {} };
}

/** Record a file's current count; returns the updated tally (pure). */
export function record(tally: DayTally, path: string, words: number, today: string): DayTally {
  const t = tally.date === today ? tally : newDay(today);
  return {
    date: t.date,
    baselines: path in t.baselines ? t.baselines : { ...t.baselines, [path]: words },
    latest: { ...t.latest, [path]: words },
  };
}

/** Net words written today across files; deletions below the baseline don't go negative. */
export function writtenToday(tally: DayTally): number {
  let total = 0;
  for (const [path, latest] of Object.entries(tally.latest)) {
    total += Math.max(0, latest - (tally.baselines[path] ?? latest));
  }
  return total;
}

export function progressLabel(written: number, goal: number): string {
  const pct = goal > 0 ? Math.min(100, Math.floor((written / goal) * 100)) : 0;
  return `${written.toLocaleString()} / ${goal.toLocaleString()} words (${pct}%)`;
}
