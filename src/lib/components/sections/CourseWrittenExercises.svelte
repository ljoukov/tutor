<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { page } from '$app/state';
	import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
	import type { Difficulty } from '#lib/curriculum/difficulty.js';
	import { writtenLocation } from '#lib/tutor/written-location.js';

	let { exercises }: { exercises: { id: string; title: string; detail?: string; difficulty?: Difficulty }[] } = $props();
</script>

{#if exercises.length}
	<ul aria-label="Text problems">
		{#each exercises as exercise (exercise.id)}
			<li><a href={writtenLocation(page.url,exercise.id)}>
				<div class="details">
					<span>{exercise.title}</span>
					{#if exercise.difficulty || exercise.detail}
						<span class="metadata">
							<DifficultyLabel difficulty={exercise.difficulty} />
							{#if exercise.detail}<small class:separated={exercise.difficulty}>{exercise.detail}</small>{/if}
						</span>
					{/if}
				</div>
				<ChevronRight size={16} aria-hidden="true"/>
			</a></li>
		{/each}
	</ul>
{/if}

<style>
	ul { margin:0; padding:0; list-style:none; border-top:1px solid var(--line); }
	li { border-bottom:1px solid var(--line); }
	a { display:flex; align-items:center; justify-content:space-between; gap:.75rem; min-height:52px; padding:.62rem .45rem; color:var(--ink); text-decoration:none; font-size:1rem; line-height:1.4; font-weight:550; }
	a:hover, a:focus-visible { background:var(--hover); }
	a :global(svg) { flex:none; color:var(--link); }
	.details { display:grid; gap:.16rem; min-width:0; overflow-wrap:anywhere; }
	.metadata { display:flex; flex-wrap:wrap; align-items:baseline; gap:.1rem .45rem; }
	small { color:var(--muted); font-size:.8rem; font-weight:450; }
	small.separated::before { content:'· '; margin-inline-end:.22rem; }
</style>
