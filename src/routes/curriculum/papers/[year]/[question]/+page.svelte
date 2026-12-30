<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import CodeXml from '@lucide/svelte/icons/code-xml';
	import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
	import PaperNavigation from '#lib/components/sections/PaperNavigation.svelte';
	import PaperReader from '#lib/components/sections/PaperReader.svelte';
	import PaperScratchpad from '#lib/components/sections/PaperScratchpad.svelte';
	import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
	import { getPaperLock } from '#lib/papers/lock.svelte.js';
	import { writtenDraftKey } from '#lib/tutor/written-location.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const lock = getPaperLock();
	const question = $derived(data.paperQuestion);
	const marks = $derived(question.parts.find(({ part }) => part === 'a')?.marks);
	const storageKey = $derived(writtenDraftKey(data.user?.id, `paper-${data.year}-q${question.number}a`));
	let scratch = $state(false);
</script>

<svelte:head>
	<title>{data.year} Q{question.number}(a) · {question.title} · BIO</title>
</svelte:head>

<div class="page original-paper">
	<header>
		<a class="back" href={`/curriculum/papers#paper-${data.year}`}>
			<ArrowLeft size={16} aria-hidden="true" /> {data.year} paper
		</a>
		<PaperNavigation year={data.year} questions={data.questions} question={question.number} part="a" />
	</header>
	{#if lock.active}
		<a class="button" href={`/curriculum/papers/sit/${lock.active.year}`}>Resume paper</a>
	{:else}
		<div class="heading">
			<div>
				<p>Q{question.number}(a) · {marks} marks</p>
				<h1>{question.title}</h1>
			</div>
			<button type="button" class="button" aria-expanded={scratch} disabled={!lock.allowsAssistance}
				aria-label={scratch ? 'Hide scratchpad' : 'Python scratchpad'} onclick={() => scratch = !scratch}>
				<CodeXml size={16} aria-hidden="true" />
				<span class="wide">{scratch ? 'Hide scratchpad' : 'Python scratchpad'}</span>
				<span class="compact">{scratch ? 'Hide' : 'Python'}</span>
			</button>
		</div>
		<div class="work" class:split={scratch && lock.allowsAssistance}>
			{#if scratch && lock.allowsAssistance}
				{#key storageKey}<PaperScratchpad {storageKey} />{/key}
			{/if}
			<div class="sheet"><PaperReader year={data.year} question={question.number} /></div>
		</div>
		{#if lock.allowsAssistance && question.practice.length}
			<nav class="practice" aria-label="Related coding practice">
				<strong>Related practice</strong>
				{#each question.practice as exercise (exercise.id)}
					<span>
						<a href={`/practice/${exercise.id}`}>{exercise.title}</a>
						<DifficultyLabel rating={codingDifficultyRating(exercise.id)} compact />
					</span>
				{/each}
			</nav>
		{/if}
	{/if}
</div>

<style>
	.original-paper { padding-block: .6rem 2rem; max-width: 1100px; }
	header, .heading, .practice { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem 1.5rem; }
	header { border-bottom: 1px solid var(--line); padding-bottom: .5rem; }
	.back { display: inline-flex; align-items: center; gap: .35rem; min-height: 44px; text-decoration: none; }
	.back:hover { text-decoration: underline; }
	.heading { justify-content: space-between; margin-block: 1rem; }
	.heading p, .practice strong { color: var(--muted); font-size: .88rem; font-weight: 600; }
	.heading button { font-size: .9rem; }
	.compact { display: none; }
	h1 { font-size: var(--section-title); margin-top: .27rem; }
	.work { display: grid; grid-template-columns: minmax(0, 1fr); gap: .7rem; }
	.practice { margin-top: .55rem; gap: .3rem 1.2rem; }
	.practice span { display: inline-flex; align-items: baseline; gap: .38rem; }
	a { color: var(--link); text-underline-offset: .2em; font-size: .9rem; font-weight: 610; }
	.practice a { display: inline-flex; align-items: center; min-height: 44px; }
	@media (min-width: 850px) {
		.work.split { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
		.sheet { order: -1; }
	}
	@media (max-width: 550px) {
		.heading { column-gap: .5rem; margin-block: .75rem; }
		.heading > div { min-width: 0; flex: 1; }
		.heading button { padding-inline: .7rem; }
		.wide { display: none; }
		.compact { display: inline; }
	}
</style>
