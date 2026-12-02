import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: () => (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold">Welcome</h1>
      <p className="text-slate-600 dark:text-slate-400">Vite + React + TanStack Router + Query + Zustand.</p>
      <Link
        to="/todos"
        search={{ filter: "all" }}
        className="inline-block rounded bg-accent px-4 py-2 text-white"
      >
        Open todos
      </Link>
    </section>
  ),
});
