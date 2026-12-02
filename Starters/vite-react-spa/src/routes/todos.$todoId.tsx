import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { todoQuery } from "@/api/todos";

export const Route = createFileRoute("/todos/$todoId")({
  loader: ({ context: { queryClient }, params }) => queryClient.ensureQueryData(todoQuery(params.todoId)),
  component: TodoDetail,
});

function TodoDetail() {
  const { todoId } = Route.useParams();
  const { data: todo } = useSuspenseQuery(todoQuery(todoId));
  return (
    <article className="space-y-3">
      <Link to="/todos" search={{ filter: "all" }} className="text-sm text-accent">
        ← All todos
      </Link>
      <h1 className="text-2xl font-semibold">{todo.title}</h1>
      <p>Status: {todo.done ? "Done" : "Open"}</p>
    </article>
  );
}
