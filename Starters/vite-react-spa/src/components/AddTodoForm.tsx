import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createTodo, todoKeys } from "@/api/todos";

export function AddTodoForm() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const add = useMutation({
    mutationFn: createTodo,
    onSuccess: () => {
      setTitle("");
      return qc.invalidateQueries({ queryKey: todoKeys.all });
    },
  });

  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = title.trim();
        if (trimmed) add.mutate(trimmed);
      }}
    >
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="What needs doing?"
        aria-label="New todo"
        maxLength={200}
        className="flex-1 rounded border border-slate-300 bg-transparent px-3 py-2 dark:border-slate-700"
      />
      <button
        type="submit"
        disabled={add.isPending}
        className="rounded bg-accent px-4 py-2 text-white disabled:opacity-50"
      >
        {add.isPending ? "Adding…" : "Add"}
      </button>
      {add.isError && (
        <p role="alert" className="text-sm text-red-600">
          {add.error.message}
        </p>
      )}
    </form>
  );
}
