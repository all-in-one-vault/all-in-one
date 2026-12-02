import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

type Entry = { email: string; joinedAt: string };
type Data = { v: 1; entries: Entry[] };

const file = resolve(process.env.WAITLIST_FILE ?? "./data/waitlist.json");
let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<Data> {
  try {
    const data = JSON.parse(await readFile(file, "utf-8")) as Data;
    return data?.v === 1 && Array.isArray(data.entries) ? data : { v: 1, entries: [] };
  } catch {
    return { v: 1, entries: [] };
  }
}

async function save(data: Data): Promise<void> {
  await mkdir(dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2), "utf-8");
  await rename(tmp, file); // atomic replace: a crash never leaves half a file
}

/** Serialise writes so two sign-ups at once can't overwrite each other. */
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

export function addSignup(email: string): Promise<{ added: boolean; count: number }> {
  return locked(async () => {
    const data = await load();
    if (data.entries.some((e) => e.email === email)) return { added: false, count: data.entries.length };
    data.entries.push({ email, joinedAt: new Date().toISOString() });
    await save(data);
    return { added: true, count: data.entries.length };
  });
}

export async function countSignups(): Promise<number> {
  return (await load()).entries.length;
}
