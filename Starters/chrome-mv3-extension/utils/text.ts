export function countWords(text: string): number {
  const matches = text.trim().match(/[\p{L}\p{N}'’-]+/gu);
  return matches ? matches.length : 0;
}

export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function keywordRegex(keyword: string): RegExp | null {
  const k = keyword.trim();
  if (!k) return null;
  return new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(k)}(?![\\p{L}\\p{N}])`, "giu");
}

export function countMatches(text: string, keyword: string): number {
  const re = keywordRegex(keyword);
  return re ? (text.match(re)?.length ?? 0) : 0;
}

export function badgeText(n: number): string {
  if (n <= 0) return "";
  return n > 999 ? "999+" : String(n);
}
