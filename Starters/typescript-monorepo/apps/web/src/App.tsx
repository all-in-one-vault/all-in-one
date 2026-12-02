import { CreateTodo, type Todo } from "@repo/shared";
import { Button, Card } from "@repo/ui";
import { useEffect, useState } from "react";

type ListResponse = { todos: Todo[]; summary: { total: number; done: number; open: number } };

export default function App() {
  const [data, setData] = useState<ListResponse | null>(null);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    fetch("/api/todos")
      .then((r) => r.json() as Promise<ListResponse>)
      .then(setData)
      .catch(() => setError("API not reachable. Is `pnpm dev` running?"));

  useEffect(() => {
    void load();
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const parsed = CreateTodo.safeParse({ title }); // same schema as the API
    if (!parsed.success) return setError("Title is required (max 200 characters).");
    setError(null);
    await fetch("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    setTitle("");
    await load();
  }

  return (
    <main className="mx-auto max-w-xl space-y-6 p-8">
      <h1 className="text-2xl font-bold">Todos</h1>
      <Card>
        <form onSubmit={add} className="flex gap-2">
          <input
            aria-label="New todo"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-2 dark:border-slate-700"
          />
          <Button type="submit">Add</Button>
        </form>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {error}
          </p>
        )}
      </Card>
      {data && (
        <>
          <p className="text-sm text-slate-500">
            {data.summary.open} open · {data.summary.done} done
          </p>
          <ul className="space-y-2">
            {data.todos.map((t) => (
              <li key={t.id} className="rounded-lg border border-slate-200 px-4 py-2 dark:border-slate-800">
                {t.title}
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
