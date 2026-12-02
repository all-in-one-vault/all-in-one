import { fail } from '@sveltejs/kit';
import { store, TodoInput } from '#lib/server/todos.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ todos: store.list() });

export const actions: Actions = {
	create: async ({ request }) => {
		const form = await request.formData();
		const parsed = TodoInput.safeParse({ title: form.get('title') });
		if (!parsed.success) {
			return fail(400, {
				title: String(form.get('title') ?? ''),
				error: parsed.error.issues[0]?.message ?? 'Invalid input'
			});
		}
		store.add(parsed.data.title);
		return { ok: true };
	},
	toggle: async ({ request }) => {
		const id = String((await request.formData()).get('id') ?? '');
		if (!store.toggle(id)) return fail(404, { error: 'Not found' });
	},
	remove: async ({ request }) => {
		const id = String((await request.formData()).get('id') ?? '');
		if (!store.remove(id)) return fail(404, { error: 'Not found' });
	}
};
