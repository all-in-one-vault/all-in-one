import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NotesStore } from "./notes-store";

describe("NotesStore", () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "notes-"));
  });
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("adds, persists and reloads notes", async () => {
    const file = join(dir, "notes.json");
    const a = new NotesStore(file);
    await a.load();
    const note = await a.add("  hello  ");
    expect(note.text).toBe("hello");

    const b = new NotesStore(file);
    await b.load();
    expect(b.list()).toEqual([note]);
  });

  it("rejects empty text and bad ids", async () => {
    const s = new NotesStore(join(dir, "n.json"));
    await s.load();
    await expect(s.add("   ")).rejects.toThrow();
    await expect(s.remove("not-a-uuid")).rejects.toThrow();
  });
});
