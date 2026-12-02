import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { env } from "@/env";
import { api } from "./client";

export const Todo = z.object({
  id: z.string(),
  title: z.string().min(1).max(200),
  done: z.boolean(),
  createdAt: z.string(),
});
export type Todo = z.infer<typeof Todo>;

// ---------- mock backend ----------
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
let mockDb: Todo[] = [
  { id: "1", title: "Read the template", done: true, createdAt: new Date(0).toISOString() },
  { id: "2", title: "Build the feature", done: false, createdAt: new Date(0).toISOString() },
];
export function __resetMock(data: Todo[]) {
  mockDb = structuredClone(data);
}
const isMockApi = () => env.VITE_API_URL === "";

// ---------- API functions ----------
export async function fetchTodos(signal?: AbortSignal): Promise<Todo[]> {
  if (isMockApi()) {
    await delay(150);
    return structuredClone(mockDb);
  }
  return z.array(Todo).parse(await api<unknown>("/todos", { signal }));
}

export async function fetchTodo(id: string, signal?: AbortSignal): Promise<Todo> {
  if (isMockApi()) {
    await delay(100);
    const t = mockDb.find((x) => x.id === id);
    if (!t) throw new Error(`Todo ${id} not found`);
    return structuredClone(t);
  }
  return Todo.parse(await api<unknown>(`/todos/${encodeURIComponent(id)}`, { signal }));
}

export async function createTodo(title: string): Promise<Todo> {
  if (isMockApi()) {
    await delay(100);
    const t: Todo = { id: crypto.randomUUID(), title, done: false, createdAt: new Date().toISOString() };
    mockDb.push(t);
    return t;
  }
  return Todo.parse(await api<unknown>("/todos", { method: "POST", body: JSON.stringify({ title }) }));
}

export async function toggleTodo(id: string, done: boolean): Promise<Todo> {
  if (isMockApi()) {
    await delay(80);
    const t = mockDb.find((x) => x.id === id);
    if (!t) throw new Error(`Todo ${id} not found`);
    t.done = done;
    return structuredClone(t);
  }
  return Todo.parse(
    await api<unknown>(`/todos/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ done }),
    }),
  );
}

// ---------- query keys + options ----------
export const todoKeys = {
  all: ["todos"] as const,
  detail: (id: string) => ["todos", id] as const,
};

export const todosQuery = () =>
  queryOptions({ queryKey: todoKeys.all, queryFn: ({ signal }) => fetchTodos(signal) });

export const todoQuery = (id: string) =>
  queryOptions({ queryKey: todoKeys.detail(id), queryFn: ({ signal }) => fetchTodo(id, signal) });
