import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { todosQuery } from "@/api/todos";
import { AddTodoForm } from "@/components/AddTodoForm";
import { TodoList } from "@/components/TodoList";

const searchSchema = z.object({
  filter: z.enum(["all", "open", "done"]).catch("all"),
});

export const Route = createFileRoute("/todos/")({
  validateSearch: searchSchema,
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(todosQuery()),
  pendingComponent: () => <p>Loading…</p>,
  component: TodosPage,
});

function TodosPage() {
  const { filter } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Todos</h1>
      <AddTodoForm />
      <fieldset className="flex gap-2" aria-label="Filter">
        {(["all", "open", "done"] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => navigate({ search: { filter: f } })}
            className="rounded border px-3 py-1 text-sm aria-pressed:bg-accent aria-pressed:text-white"
          >
            {f}
          </button>
        ))}
      </fieldset>
      <TodoList filter={filter} />
    </section>
  );
}
