import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

export type Reminder = {
  id: string;
  userId: string;
  channelId: string;
  text: string;
  dueAt: number;
  createdAt: number;
};

/** Reminders persist to a JSON file so they survive restarts (never trust a long setTimeout). */
export class ReminderStore {
  private items: Reminder[] = [];
  private file: string;
  private writing: Promise<void> = Promise.resolve();

  constructor(file: string) {
    this.file = resolve(file);
  }

  async load(): Promise<void> {
    try {
      const data = JSON.parse(await readFile(this.file, "utf-8")) as { v: 1; items: Reminder[] };
      this.items = data?.v === 1 && Array.isArray(data.items) ? data.items : [];
    } catch {
      this.items = [];
    }
  }

  private persist(): Promise<void> {
    const snapshot = JSON.stringify({ v: 1, items: this.items }, null, 2);
    this.writing = this.writing.then(async () => {
      await mkdir(dirname(this.file), { recursive: true });
      await writeFile(`${this.file}.tmp`, snapshot, "utf-8");
      await rename(`${this.file}.tmp`, this.file);
    });
    return this.writing;
  }

  async add(r: Reminder): Promise<void> {
    this.items.push(r);
    await this.persist();
  }

  /** Removes a reminder only if it belongs to `userId`. */
  async cancel(id: string, userId: string): Promise<Reminder | undefined> {
    const idx = this.items.findIndex((r) => r.id === id && r.userId === userId);
    if (idx < 0) return undefined;
    const [removed] = this.items.splice(idx, 1);
    await this.persist();
    return removed;
  }

  /** Takes every reminder due at `now` out of the store. */
  async takeDue(now = Date.now()): Promise<Reminder[]> {
    const due = this.items.filter((r) => r.dueAt <= now);
    if (!due.length) return [];
    this.items = this.items.filter((r) => r.dueAt > now);
    await this.persist();
    return due;
  }

  countFor(userId: string): number {
    return this.items.filter((r) => r.userId === userId).length;
  }

  /** At most 25 pending reminders per user stops one person filling the disk. */
  canAdd(userId: string): boolean {
    return this.countFor(userId) < 25;
  }
}
