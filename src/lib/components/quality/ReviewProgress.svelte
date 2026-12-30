<script lang="ts">
	import { onMount } from 'svelte';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import type { PythonProgress } from '#lib/components/workbench/python/runner.js';

	let { label, checking }: { label: string; checking?: PythonProgress } = $props();
	let elapsed = $state(0);
	onMount(() => {
		const start = performance.now();
		const timer = setInterval(() => { elapsed = Math.floor((performance.now() - start) / 1000); }, 2000);
		return () => clearInterval(timer);
	});
</script>

<div class="progress">
	<div class="heading">
		<LoadingStatus label={checking ? 'Testing the suggested revision' : label} compact />
		{#if elapsed >= 2}<span aria-hidden="true">{elapsed}s</span>{/if}
	</div>
	{#if checking}
		{@const passed = checking.passed ?? 0}
		<progress aria-label="Revision tests completed" max={checking.total} value={checking.done}></progress>
		<div class="counts">
			<span>{#if checking.phase === 'loading'}Starting Python{:else if checking.done < checking.total}Test {checking.done + 1} of {checking.total}{:else}Tests complete{/if}</span>
			<span>{passed} passed{#if checking.done > passed} · {checking.done - passed} failed{/if}</span>
		</div>
	{/if}
</div>

<style>
	.progress { width: min(100%, 32rem); min-width: 0; display: grid; gap: .4rem; font-size: .85rem; color: var(--muted); font-variant-numeric: tabular-nums; }
	.heading, .counts { display: flex; justify-content: space-between; gap: .5rem; align-items: baseline; }
	.heading > span { min-width: 3ch; text-align: end; }
	progress { appearance: none; width: 100%; height: .4rem; background: var(--line); border: none; border-radius: .3rem; overflow: hidden; }
	progress::-webkit-progress-bar { background: var(--line); }
	progress::-webkit-progress-value { background: var(--sage); border-radius: .3rem; }
	progress::-moz-progress-bar { background: var(--sage); border-radius: .3rem; }
	@media (prefers-reduced-motion: no-preference) {
		progress::-webkit-progress-value { transition: width .2s ease-out; }
	}
</style>
