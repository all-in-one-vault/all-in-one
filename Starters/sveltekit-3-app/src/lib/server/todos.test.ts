import { describe, expect, it } from 'vitest';
import { createStore, TodoInput } from './todos.ts';

describe('todo store', () => {
	it('adds, toggles and removes', () => {
		const s = createStore();
		const t = s.add('Write tests');
		expect(s.list()).toHaveLength(1);
		expect(s.toggle(t.id)).toBe(true);
		expect(s.list()[0]?.done).toBe(true);
		expect(s.remove(t.id)).toBe(true);
		expect(s.list()).toHaveLength(0);
	});

	it('rejects blank and long titles, trims the rest', () => {
		expect(TodoInput.safeParse({ title: '   ' }).success).toBe(false);
		expect(TodoInput.safeParse({ title: 'x'.repeat(121) }).success).toBe(false);
		expect(TodoInput.safeParse({ title: ' ok ' }).data?.title).toBe('ok');
	});
});
