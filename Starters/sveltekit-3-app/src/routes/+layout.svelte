<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import { PUBLIC_APP_NAME } from '$app/env/public';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{PUBLIC_APP_NAME}</title>
</svelte:head>

<header><a href="/">{PUBLIC_APP_NAME}</a> · <a href="/todos">Todos</a></header>
<main>{@render children()}</main>
