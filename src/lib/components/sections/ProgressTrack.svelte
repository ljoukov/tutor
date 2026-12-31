<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { curriculumTopicHref } from '#lib/curriculum/navigation.js';
	import { writtenDifficultyRating, codingDifficultyRating } from '#lib/curriculum/difficulty.js';
	import { findQuestion } from '#lib/curriculum/index.js';
	import type { ProgressOverview } from '#lib/progress/overview.js';
	import type { TechniqueProgress } from '#lib/progress/round-one.js';
	import DifficultyLabel from '../DifficultyLabel.svelte';

	let { track, loading, expanded = $bindable() }: { expanded: string[]; track: ProgressOverview['tracks'][number]; loading: boolean } = $props();
	const titleId = $props.id();
	const dates = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
	function status(t: TechniqueProgress) {
		if (t.stage === 'transfer') return 'Used again';
		if (t.stage === 'solo') return 'On my own';
		if (t.stage === 'practised') return 'Practised';
		if (t.evidence.some(e => e.kind === 'step')) return 'Stepping stone solved';
		return t.attempted ? 'In progress' : 'Not checked yet';
	}
</script>

<section id={'progress-track-' + track.number} data-track={track.number} aria-labelledby={titleId}>
	<header>
		<h3 id={titleId}><span>Q{track.number}</span> {track.title}</h3>
		<span class:waiting={loading} aria-hidden={loading}>{track.covered} of {track.skills.length} topics practised</span>
	</header>
	{#each track.skills as topic (topic.id)}
		{@const href = curriculumTopicHref(topic.id)}
		{@const steps = topic.techniques.some(t => t.evidence.some(e => e.kind === 'step'))}
		<details open={expanded.includes(topic.id)} ontoggle={event => {
			const open = event.currentTarget.open;
			if (open !== expanded.includes(topic.id)) expanded = open ? [...expanded, topic.id] : expanded.filter(id => id !== topic.id);
		}}>
			<summary>
				<ChevronDown size={16} aria-hidden="true" />
				<span class="title">{topic.title}</span>
				<span class="numbers" class:waiting={loading} aria-hidden={loading}>
					{#if topic.practised}
						<strong><span class="full">{topic.practised} of {topic.techniques.length} techniques practised</span><span class="short">{topic.practised}/{topic.techniques.length} practised</span></strong>
						{#if topic.solo}<span>{topic.solo} on my own</span>{/if}
						{#if topic.transfer}<span>{topic.transfer} used again</span>{/if}
					{:else if steps}Stepping stone solved
					{:else if topic.attempted}In progress
					{:else}Not started{/if}
				</span>
			</summary>
			<div class="body">
				{#each topic.techniques as technique (technique.id)}
					<div class="technique">
						<a href={href + '#technique-' + technique.id}>{technique.title}</a>
						{#if !loading}
							<span class="status" data-stage={technique.stage}>{status(technique)}{#if technique.reviewDue && technique.nextCheck} · Review due{/if}</span>
							{#if technique.written}
								{@const answer = technique.written}
								<div class="problem">
									<time datetime={answer.at}>{dates.format(Date.parse(answer.at))}</time>
									{#if answer.id.startsWith('paper-')}
										<span>{answer.title}</span>
									{:else}
										<a href={'/text/' + answer.id}>{answer.title}</a>
									{/if}
									<DifficultyLabel rating={writtenDifficultyRating(answer.id)} compact />
									<span>Written · {answer.verdict}</span>
								</div>
							{/if}
							{#each technique.evidence as item (item.id)}
								<div class="problem">
									<time datetime={item.at}>{dates.format(Date.parse(item.at))}</time>
									<a href={'/practice/' + encodeURIComponent(item.id)}>{findQuestion(item.id)?.title ?? item.id}</a>
									<DifficultyLabel rating={codingDifficultyRating(item.id)} compact />
									{#if item.assistance === 'used'}<span>With help</span>
									{:else if item.kind === 'step'}<span>Step</span>
									{:else if item.kind === 'attempt'}<span>Attempted</span>{/if}
								</div>
							{/each}
						{/if}
					</div>
				{/each}
				<a class="open" href={href}>Practise this topic <ArrowRight size={15} aria-hidden="true" /></a>
			</div>
		</details>
	{/each}
</section>

<style>
	section { scroll-margin-block-start:calc(var(--app-bar-height) + 1rem); --tone:var(--blue); --soft:var(--blue-soft); }
	section[data-track="2"] { --tone:var(--sage); --soft:var(--sage-soft); }
	section[data-track="3"] { --tone:var(--amber); --soft:var(--amber-soft); }
	header, summary, .numbers, h3, .problem, .open { display:flex; align-items:center; }
	header { justify-content:space-between; gap:.6rem; padding:.85rem 0; flex-wrap:wrap; }
	h3 { font:580 clamp(1.25rem,2.4vw,1.55rem)/1.2 var(--display); gap:.6rem; }
	h3 span { background:var(--soft); color:var(--tone); font:600 .87rem/1.4 var(--mono); padding:.32rem .4rem; border-radius:.28rem; }
	header > span, .numbers, .status { line-height:1.4; font-size:.86rem; color:var(--muted); font-variant-numeric:tabular-nums; }
	details { border-top:1px solid var(--line); }
	details:last-of-type { border-bottom:1px solid var(--line); }
	summary { list-style:none; cursor:pointer; gap:.7rem; min-height:48px; padding:.5rem .35rem; }
	summary::-webkit-details-marker { display:none; }
	summary:hover { background:var(--hover); }
	summary :global(svg) { flex:none; color:var(--link); transform:rotate(-90deg); }
	details[open] summary :global(svg) { transform:none; }
	.title { flex:1; font-weight:570; }
	.numbers { justify-content:end; gap:.8rem; }
	.numbers.waiting { width:6rem; }
	.numbers strong { font-weight:580; color:var(--tone); }
	.waiting { color:transparent; background:var(--line); border-radius:.18rem; white-space:nowrap; line-height:1.4; overflow:hidden; clip-path:inset(.24em 0 round .14rem); }
	.body { padding:.1rem clamp(.7rem,3vw,2rem) .4rem; background:var(--panel); }
	.technique { display:grid; grid-template-columns:1fr auto; align-items:baseline; gap:.35rem .8rem; padding:.75rem 0; border-bottom:1px solid var(--line); }
	.technique > a, .open { color:var(--link); font-size:.94rem; text-underline-offset:.18em; }
	.open { min-height:44px; gap:.45rem; width:fit-content; font-weight:580; }
	.status:is([data-stage=solo],[data-stage=transfer]) { color:var(--sage); font-weight:600; }
	.problem { grid-column:1/-1; gap:.25rem .5rem; flex-wrap:wrap; font-size:.83rem; color:var(--muted); }
	.problem a { color:var(--ink); text-underline-offset:.16em; }
	time { min-width:6rem; font-variant-numeric:tabular-nums; }
	.short { display:none; }
	@media(max-width:46rem) {
		.full { display:none; }
		.short { display:inline; }
		summary { display:grid; grid-template-columns:1rem 1fr; gap:.15rem .5rem; }
		summary :global(svg) { grid-row:1/3; }
		.numbers { grid-column:2; justify-content:start; flex-wrap:wrap; gap:.18rem .65rem; min-height:1.32rem; }
		.technique { grid-template-columns:1fr; }
		.status { font-size:.82rem; }
	}
</style>
