import { z } from "zod";

export const Todo = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1).max(200),
  done: z.boolean(),
  createdAt: z.iso.datetime(),
});
export type Todo = z.infer<typeof Todo>;

export const CreateTodo = Todo.pick({ title: true });
export type CreateTodo = z.infer<typeof CreateTodo>;

export const UpdateTodo = Todo.pick({ title: true, done: true }).partial();
export type UpdateTodo = z.infer<typeof UpdateTodo>;

export function summarise(todos: readonly Todo[]): { total: number; done: number; open: number } {
  const done = todos.filter((t) => t.done).length;
  return { total: todos.length, done, open: todos.length - done };
}
