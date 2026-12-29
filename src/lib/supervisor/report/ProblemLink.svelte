<script lang="ts">
	import { on } from 'svelte/events';
	import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
	import type { Difficulty } from '#lib/curriculum/difficulty.js';
	import type { ReportProblem } from '#lib/supervisor/report.js';
	import { problemUrl } from './format.js';

	let { uid, problem, event, date, description }: {
		uid: string;
		problem: ReportProblem;
		event?: string;
		date?: string | null;
		description?: string;
	} = $props();

	const tooltipId = $props.id();
	const meanings: Record<Difficulty, string> = {
		Easy: 'Direct implementation or a short trace.',
		Medium: 'A modelling choice, a familiar algorithm in a new setting, or interacting rules.',
		Hard: 'A substantial insight, an efficient approach, or tightly interacting constraints.'
	};
	let open = $state(false);
	let alignEnd = $state(false);
	function show(event: Event) {
		if (!problem.rating || !(event.currentTarget instanceof HTMLElement)) return;
		alignEnd = event.currentTarget.getBoundingClientRect().left > window.innerWidth / 2;
		open = true;
	}
	$effect(() => {
		if (open) return on(window, 'keydown', (event) => { if (event.key === 'Escape') open = false; });
	});
</script>

<!-- svelte-ignore a11y_no_static_element_interactions (The group keeps its tooltip open on hover. The link has keyboard access.) -->
<span class="problem" onpointerenter={show} onpointerleave={() => open = false}>
	<a class="problem-link" href={problemUrl(uid, problem.id, event, date)}
		aria-label={description ?? problem.title} aria-describedby={problem.rating ? tooltipId : undefined}
		onfocus={show} onblur={() => open = false}>
		<span class="title">{problem.title}</span>
		{#if problem.rating}
			<span class="badge"><DifficultyLabel rating={problem.rating} compact /></span>
		{/if}
	</a>
	{#if problem.rating}
		<span id={tooltipId} class="tooltip" class:alignEnd role="tooltip" hidden={!open}>
			<strong>{problem.rating.difficulty} · {problem.rating.score}</strong>
			<span>{meanings[problem.rating.difficulty]}</span>
			{#if problem.topic}<span class="topic">Topic · {problem.topic}</span>{/if}
		</span>
	{/if}
</span>

<style>
	.problem { display:inline-block; position:relative; min-width:0; max-width:100%; }
	.problem-link { display:inline-flex; flex-wrap:wrap; gap:.15rem .3rem; align-items:baseline; max-width:100%; color:var(--ink); text-decoration:none; }
	.title { overflow-wrap:anywhere; text-decoration:underline; text-underline-offset:.17em; text-decoration-thickness:1px; }
	.problem-link:is(:hover,:focus-visible) { color:var(--link); }
	.tooltip { display:none; position:absolute; inset:100% auto auto 0; z-index:3; width:max-content; max-width:16rem;
		gap:.2rem; padding:.55rem .7rem; border:1px solid var(--line); border-radius:.38rem; background:var(--panel); color:var(--ink);
		box-shadow:var(--shadow); font:400 .8rem/1.4 'Instrument Sans Variable', sans-serif; text-align:left; }
	.topic { color:var(--muted); }
	.tooltip.alignEnd { inset-inline:auto 0; }
	@media(width > 820px) { .tooltip:not([hidden]) { display:grid; } }
	@media(any-pointer:coarse) { .problem-link { min-height:44px; align-content:center; } }
</style>
