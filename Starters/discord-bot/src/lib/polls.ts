export type Poll = {
  question: string;
  options: string[];
  votes: Map<string, number>; // userId → option index
  endsAt: number;
};

const polls = new Map<string, Poll>(); // key: message id
const MAX_POLLS = 500;

export function createPoll(messageId: string, question: string, options: string[], minutes: number): Poll {
  if (polls.size >= MAX_POLLS) {
    const oldest = polls.keys().next().value;
    if (oldest) polls.delete(oldest);
  }
  const poll: Poll = { question, options, votes: new Map(), endsAt: Date.now() + minutes * 60_000 };
  polls.set(messageId, poll);
  return poll;
}

export function getPoll(messageId: string): Poll | undefined {
  return polls.get(messageId);
}

/** Records or changes a vote. Returns false if the poll is closed or the option is invalid. */
export function vote(poll: Poll, userId: string, option: number, now = Date.now()): boolean {
  if (now > poll.endsAt) return false;
  if (!Number.isInteger(option) || option < 0 || option >= poll.options.length) return false;
  poll.votes.set(userId, option);
  return true;
}

export function tally(poll: Poll): number[] {
  const counts = poll.options.map(() => 0);
  for (const idx of poll.votes.values()) counts[idx] = (counts[idx] ?? 0) + 1;
  return counts;
}

export function renderPoll(poll: Poll): string {
  const counts = tally(poll);
  const total = counts.reduce((a, b) => a + b, 0);
  const lines = poll.options.map((opt, i) => {
    const n = counts[i] ?? 0;
    const pct = total ? Math.round((n / total) * 100) : 0;
    const bar = "█".repeat(Math.round(pct / 10)).padEnd(10, "░");
    return `**${i + 1}. ${opt}**\n${bar} ${n} (${pct}%)`;
  });
  return `📊 **${poll.question}**\n\n${lines.join("\n")}\n\nCloses <t:${Math.floor(poll.endsAt / 1000)}:R>`;
}
