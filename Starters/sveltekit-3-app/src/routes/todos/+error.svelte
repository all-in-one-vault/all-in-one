<script lang="ts">
	import { page } from '$app/state';
</script>

<h1>{page.status}</h1>
<p>{page.error?.message}</p>
{#if page.error?.errorId}<p>Reference: <code>{page.error.errorId}</code></p>{/if}
