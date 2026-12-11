<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { page } from '$app/state';
	import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
	import { writtenDifficultyRating, type Difficulty } from '#lib/curriculum/difficulty.js';
	import type { Track } from '#lib/curriculum/types.js';
	import { writtenLocation } from '#lib/tutor/written-location.js';

	let { exercises, location, showTrack = false }: {
		exercises: { id: string; title: string; detail?: string; difficulty?: Difficulty; track?: Track }[];
		location?: Pick<URL, 'href'>;
		showTrack?: boolean;
	} = $props();
</script>

{#if exercises.length}
	<ul aria-label="Text problems">
		{#each exercises as exercise (exercise.id)}
			<li><a href={writtenLocation(location ?? page.url, exercise.id)}>
				{#if showTrack && exercise.track}
					<span class="track" data-track={exercise.track}>Q{exercise.track}</span>
				{/if}
				<div class="details">
					<span>{exercise.title}</span>
					{#if exercise.difficulty || exercise.detail}
						<span class="metadata">
							<span><DifficultyLabel difficulty={exercise.difficulty} rating={writtenDifficultyRating(exercise.id)} /></span>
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
	.details { display:grid; flex:1; gap:.16rem; min-width:0; overflow-wrap:anywhere; }
	.track { flex:none; min-width:40px; padding:.4rem; display:grid; place-items:center; border-radius:.28rem; font:500 .8rem var(--mono); }
	.track[data-track='1'] { background:var(--blue-soft); color:var(--blue); }
	.track[data-track='2'] { background:var(--sage-soft); color:var(--sage); }
	.track[data-track='3'] { background:var(--amber-soft); color:var(--amber); }
	.metadata { display:flex; flex-wrap:wrap; align-items:baseline; gap:.1rem .45rem; }
	small { color:var(--muted); font-size:.8rem; font-weight:450; }
	small.separated::before { content:'· '; margin-inline-end:.22rem; }
</style>
