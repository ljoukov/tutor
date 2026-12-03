<script lang="ts">
	import PaperSitting from '#lib/components/papers/PaperSitting.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
</script>

<svelte:head><title>{data.year} paper · BIO</title></svelte:head>
{#key data.year + ':' + (data.user?.id ?? 'guest')}
	<PaperSitting year={data.year} questions={data.questions} paperUrl={data.paperUrl} account={data.user?.id ?? null}/>
{/key}
