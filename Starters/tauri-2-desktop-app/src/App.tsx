import { openUrl } from "@tauri-apps/plugin-opener";
import { useEffect, useState } from "react";
import { errorMessage, ipc, type Note } from "./lib/ipc";
import { checkForUpdate, type UpdateStatus } from "./lib/updater";

export default function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState("");
  const [update, setUpdate] = useState<UpdateStatus>({ kind: "none" });

  useEffect(() => {
    ipc.listNotes().then(setNotes).catch((e) => setError(errorMessage(e)));
    ipc.appVersion().then(setVersion).catch(() => {});
    if (import.meta.env.PROD) checkForUpdate().then(setUpdate);
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const note = await ipc.addNote(text);
      setNotes((n) => [note, ...n]);
      setText("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function remove(id: number) {
    try {
      await ipc.deleteNote(id);
      setNotes((n) => n.filter((x) => x.id !== id));
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="flex h-full flex-col">
      {update.kind === "available" && (
        <div className="flex items-center justify-between bg-sky-600 px-4 py-2 text-sm text-white">
          <span>Version {update.version} is ready.</span>
          <button type="button" className="rounded bg-white/20 px-3 py-1" onClick={() => update.install()}>
            Restart to update
          </button>
        </div>
      )}
      <main className="flex-1 space-y-4 overflow-auto p-6">
        <h1 className="text-2xl font-semibold">Quick notes</h1>
        <form onSubmit={add} className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            placeholder="Write a note and press Enter"
            aria-label="Note text"
            className="flex-1 rounded border border-slate-300 bg-transparent px-3 py-2 dark:border-neutral-700"
          />
          <button type="submit" className="rounded bg-sky-600 px-4 py-2 text-white">
            Add
          </button>
        </form>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <ul className="space-y-2">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start justify-between gap-3 rounded border border-slate-200 p-3 dark:border-neutral-800">
              <span className="whitespace-pre-wrap select-text">{n.text}</span>
              <button type="button" className="text-sm text-slate-500 hover:text-red-600" onClick={() => remove(n.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      </main>
      <footer className="flex justify-between border-t border-slate-200 px-6 py-2 text-xs text-slate-500 dark:border-neutral-800">
        <span>v{version}</span>
        <button type="button" className="underline" onClick={() => openUrl("https://example.com/help")}>
          Help
        </button>
      </footer>
    </div>
  );
}
