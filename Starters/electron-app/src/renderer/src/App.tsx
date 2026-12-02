import { useEffect, useState } from "react";
import type { Note, UpdateStatus } from "@shared/ipc";

const message = (e: unknown) => (e instanceof Error ? e.message.replace(/^Error invoking remote method '[^']+': /, "") : String(e));

export default function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState("");
  const [version, setVersion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [update, setUpdate] = useState<UpdateStatus>({ state: "idle" });

  useEffect(() => {
    window.api.invoke("notes:list").then(setNotes).catch((e) => setError(message(e)));
    window.api.invoke("app:version").then(setVersion).catch(() => {});
    return window.api.on("update:status", setUpdate);
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const note = await window.api.invoke("notes:add", text);
      setNotes((n) => [note, ...n]);
      setText("");
    } catch (err) {
      setError(message(err));
    }
  }

  async function remove(id: string) {
    await window.api.invoke("notes:remove", id);
    setNotes((n) => n.filter((x) => x.id !== id));
  }

  return (
    <div className="flex h-full flex-col">
      {update.state === "downloaded" && (
        <div className="flex items-center justify-between bg-indigo-600 px-4 py-2 text-sm">
          <span>Version {update.version} is ready.</span>
          <button type="button" className="rounded bg-white/20 px-3 py-1" onClick={() => window.api.invoke("update:install")}>
            Restart now
          </button>
        </div>
      )}
      <main className="flex-1 space-y-4 overflow-auto p-6">
        <h1 className="text-2xl font-semibold">Quick notes</h1>
        <form onSubmit={add} className="flex gap-2">
          <input
            aria-label="Note text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            placeholder="Write a note and press Enter"
            className="flex-1 rounded border border-gray-700 bg-transparent px-3 py-2"
          />
          <button type="submit" className="rounded bg-indigo-600 px-4 py-2">
            Add
          </button>
        </form>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <ul className="space-y-2" aria-label="Notes">
          {notes.map((n) => (
            <li key={n.id} className="flex justify-between gap-3 rounded border border-gray-800 p-3">
              <span className="whitespace-pre-wrap">{n.text}</span>
              <button type="button" className="text-sm text-gray-400 hover:text-red-400" onClick={() => remove(n.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      </main>
      <footer className="flex justify-between border-t border-gray-800 px-6 py-2 text-xs text-gray-400">
        <span>v{version}</span>
        <button type="button" className="underline" onClick={() => window.api.invoke("shell:open-external", "https://example.com/help")}>
          Help
        </button>
      </footer>
    </div>
  );
}
