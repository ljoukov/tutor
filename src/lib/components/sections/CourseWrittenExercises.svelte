<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { page } from '$app/state';
	import { writtenLocation } from '#lib/tutor/written-location.js';

	let { exercises }: { exercises: {id:string; title:string; detail?:string}[] } = $props();
</script>

{#if exercises.length}
	<ul aria-label="Text problems">
		{#each exercises as exercise (exercise.id)}
			<li><a href={writtenLocation(page.url,exercise.id)}>
				<span>{exercise.title}{#if exercise.detail}<small>{exercise.detail}</small>{/if}</span>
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
	small { display:block; margin-top:.16rem; color:var(--muted); font-size:.8rem; font-weight:450; }
</style>
