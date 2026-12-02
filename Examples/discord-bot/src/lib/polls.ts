// In-memory poll state. Lost on restart; move to SQLite/Postgres for real use.
export type Poll = {
  id: string;
  ownerId: string;
  question: string;
  options: string[];
  votes: Map<string, number>; // userId → option index
  endsAt: number;
  closed: boolean;
};

const polls = new Map<string, Poll>();
const MAX_POLLS = 500;

export function parseOptions(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split("|")) {
    const label = part.trim().slice(0, 80);
    if (label && !seen.has(label.toLowerCase())) {
      seen.add(label.toLowerCase());
      out.push(label);
    }
  }
  return out.slice(0, 5);
}

export function createPoll(
  id: string,
  ownerId: string,
  question: string,
  options: string[],
  minutes: number,
  now = Date.now(),
): Poll {
  if (polls.size >= MAX_POLLS) {
    const oldest = polls.keys().next().value;
    if (oldest) polls.delete(oldest);
  }
  const poll: Poll = {
    id,
    ownerId,
    question,
    options,
    votes: new Map(),
    endsAt: now + minutes * 60_000,
    closed: false,
  };
  polls.set(id, poll);
  return poll;
}

export function getPoll(id: string): Poll | undefined {
  return polls.get(id);
}

export function isOpen(poll: Poll, now = Date.now()): boolean {
  return !poll.closed && now <= poll.endsAt;
}

/** Records or changes a vote. Returns false if the poll is closed or the option is invalid. */
export function vote(poll: Poll, userId: string, option: number, now = Date.now()): boolean {
  if (!isOpen(poll, now)) return false;
  if (!Number.isInteger(option) || option < 0 || option >= poll.options.length) return false;
  poll.votes.set(userId, option);
  return true;
}

export function tally(poll: Poll): number[] {
  const counts = poll.options.map(() => 0);
  for (const idx of poll.votes.values()) counts[idx] = (counts[idx] ?? 0) + 1;
  return counts;
}

/** 12-cell bar; text so it reads on every client and with screen readers (percent is spelled out too). */
export function bar(pct: number, cells = 12): string {
  const filled = Math.round((pct / 100) * cells);
  return "▰".repeat(filled) + "▱".repeat(cells - filled);
}

export function countPollsBy(userId: string): number {
  let n = 0;
  for (const p of polls.values()) if (p.ownerId === userId) n++;
  return n;
}
