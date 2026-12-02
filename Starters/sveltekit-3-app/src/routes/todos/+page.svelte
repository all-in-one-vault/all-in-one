<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let pending = $state(false);
	const remaining = $derived(data.todos.filter((t) => !t.done).length);
</script>

<h1>Todos <small>({remaining} left)</small></h1>

<form
	method="POST"
	action="?/create"
	use:enhance={() => {
		pending = true;
		return async ({ update }) => {
			await update();
			pending = false;
		};
	}}
>
	<label for="title">New todo</label>
	<input
		id="title"
		name="title"
		value={form && 'title' in form ? form.title : ''}
		aria-invalid={form?.error ? 'true' : undefined}
		aria-describedby="title-error"
		required
		maxlength="120"
	/>
	<button disabled={pending}>{pending ? 'Adding…' : 'Add'}</button>
	{#if form?.error}<p id="title-error" role="alert">{form.error}</p>{/if}
</form>

{#if data.todos.length === 0}
	<p>Nothing yet. Add your first todo above.</p>
{:else}
	<ul>
		{#each data.todos as todo (todo.id)}
			<li>
				<form method="POST" action="?/toggle" use:enhance>
					<input type="hidden" name="id" value={todo.id} />
					<button aria-pressed={todo.done} aria-label="Toggle {todo.title}">
						{todo.done ? 'Done' : 'Open'}
					</button>
				</form>
				<span class:done={todo.done}>{todo.title}</span>
				<form method="POST" action="?/remove" use:enhance>
					<input type="hidden" name="id" value={todo.id} />
					<button aria-label="Delete {todo.title}">Delete</button>
				</form>
			</li>
		{/each}
	</ul>
{/if}

<style>
	li {
		display: flex;
		gap: 0.5rem;
		align-items: center;
	}
	.done {
		text-decoration: line-through;
		opacity: 0.6;
	}
</style>
