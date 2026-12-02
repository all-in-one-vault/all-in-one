import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { z } from "zod";
import type { Note } from "@shared/ipc";

const NoteSchema = z.object({ id: z.string(), text: z.string(), createdAt: z.number() });
export const NoteText = z.string().trim().min(1, "Note is empty").max(500, "Note is longer than 500 characters");

export class NotesStore {
  private notes: Note[] = [];

  constructor(private readonly file: string) {}

  async load(): Promise<void> {
    try {
      this.notes = z.array(NoteSchema).parse(JSON.parse(await readFile(this.file, "utf8")));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") console.error("notes file unreadable, starting empty", e);
      this.notes = [];
    }
  }

  list(): Note[] {
    return [...this.notes].sort((a, b) => b.createdAt - a.createdAt);
  }

  async add(rawText: unknown): Promise<Note> {
    const text = NoteText.parse(rawText);
    const note: Note = { id: randomUUID(), text, createdAt: Date.now() };
    this.notes.push(note);
    await this.save();
    return note;
  }

  async remove(rawId: unknown): Promise<void> {
    const id = z.uuid().parse(rawId);
    this.notes = this.notes.filter((n) => n.id !== id);
    await this.save();
  }

  private async save(): Promise<void> {
    await mkdir(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    await writeFile(tmp, JSON.stringify(this.notes, null, 2), "utf8");
    await rename(tmp, this.file); // atomic replace
  }
}
