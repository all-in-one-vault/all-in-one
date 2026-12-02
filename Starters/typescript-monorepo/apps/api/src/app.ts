import { CreateTodo, summarise, type Todo, UpdateTodo } from "@repo/shared";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";

export function createApp(store: Map<string, Todo> = new Map()) {
  const app = new Hono();

  app.use("/api/*", cors({ origin: ["http://localhost:5173"], credentials: true }));

  app.get("/health", (c) => c.json({ ok: true }));

  app.get("/api/todos", (c) => {
    const todos = [...store.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return c.json({ todos, summary: summarise(todos) });
  });

  app.post("/api/todos", async (c) => {
    const parsed = CreateTodo.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: z.prettifyError(parsed.error) }, 400);
    const todo: Todo = {
      id: crypto.randomUUID(),
      title: parsed.data.title,
      done: false,
      createdAt: new Date().toISOString(),
    };
    store.set(todo.id, todo);
    return c.json(todo, 201);
  });

  app.patch("/api/todos/:id", async (c) => {
    const id = c.req.param("id");
    const existing = store.get(id);
    if (!existing) return c.json({ error: "Not found" }, 404);
    const parsed = UpdateTodo.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: z.prettifyError(parsed.error) }, 400);
    const updated = { ...existing, ...parsed.data };
    store.set(id, updated);
    return c.json(updated);
  });

  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: "Internal error" }, 500);
  });

  return app;
}

export type AppType = ReturnType<typeof createApp>;
