import { describe, expect, it } from "vitest";
import { CreateTodo, summarise, type Todo } from "./todo.js";

describe("shared todo schema", () => {
  it("trims and validates titles", () => {
    expect(CreateTodo.parse({ title: "  Buy milk  " })).toEqual({ title: "Buy milk" });
    expect(CreateTodo.safeParse({ title: "   " }).success).toBe(false);
  });

  it("summarises", () => {
    const base = { createdAt: "2026-11-28T00:00:00.000Z" };
    const todos: Todo[] = [
      { id: "6f1c1f3e-4a8b-4c3e-9a51-1b9f2f0f6a10", title: "a", done: true, ...base },
      { id: "0c8d6f2b-7f3a-4d0e-8b8e-2f6a1c9d3b21", title: "b", done: false, ...base },
    ];
    expect(summarise(todos)).toEqual({ total: 2, done: 1, open: 1 });
  });
});
