import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type Todo, todoKeys, todosQuery, toggleTodo } from "@/api/todos";

export function TodoList({ filter }: { filter: "all" | "open" | "done" }) {
  const qc = useQueryClient();
  const { data: todos } = useSuspenseQuery(todosQuery());

  const toggle = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) => toggleTodo(id, done),
    onMutate: async ({ id, done }) => {
      await qc.cancelQueries({ queryKey: todoKeys.all });
      const previous = qc.getQueryData<Todo[]>(todoKeys.all);
      qc.setQueryData<Todo[]>(todoKeys.all, (old) => old?.map((t) => (t.id === id ? { ...t, done } : t)));
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(todoKeys.all, ctx.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: todoKeys.all }),
  });

  const visible = todos.filter((t) => (filter === "all" ? true : filter === "done" ? t.done : !t.done));

  if (visible.length === 0) return <p className="text-slate-500">Nothing here.</p>;

  return (
    <ul
      className="divide-y divide-slate-200 rounded border border-slate-200 dark:divide-slate-800 dark:border-slate-800"
      aria-label="Todos"
    >
      {visible.map((t) => (
        <li key={t.id} className="flex items-center gap-3 px-4 py-2">
          <input
            type="checkbox"
            checked={t.done}
            aria-label={`Mark "${t.title}" as ${t.done ? "open" : "done"}`}
            onChange={() => toggle.mutate({ id: t.id, done: !t.done })}
          />
          <Link
            to="/todos/$todoId"
            params={{ todoId: t.id }}
            className={t.done ? "line-through opacity-60" : ""}
          >
            {t.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}
