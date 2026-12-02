import { z } from 'zod';

export const TodoInput = z.object({
	title: z.string().trim().min(1, 'Title is required').max(120, 'Keep it under 120 characters')
});

export type Todo = { id: string; title: string; done: boolean; createdAt: string };

export function createStore() {
	const items = new Map<string, Todo>();
	return {
		list(): Todo[] {
			return [...items.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
		},
		add(title: string): Todo {
			const todo: Todo = {
				id: crypto.randomUUID(),
				title,
				done: false,
				createdAt: new Date().toISOString()
			};
			items.set(todo.id, todo);
			return todo;
		},
		toggle(id: string): boolean {
			const todo = items.get(id);
			if (!todo) return false;
			todo.done = !todo.done;
			return true;
		},
		remove(id: string): boolean {
			return items.delete(id);
		}
	};
}

export const store = createStore();
