<script lang="ts">
	import Timer from '@lucide/svelte/icons/timer';
	import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
	import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
	import type { OfficialPaper } from '#lib/curriculum/types.js';
	import { getPaperLock } from '#lib/papers/lock.svelte.js';
	import { paperPartHref, type PaperQuestionLinks } from '#lib/papers/navigation.js';
	import PaperParts from './PaperParts.svelte';

	let { paper, questions, reserved, pending }: {
		paper: OfficialPaper; questions: PaperQuestionLinks[]; reserved: boolean; pending: boolean;
	} = $props();
	let releasing = $state(false);
	let failed = $state(false);
	async function reveal() {
		releasing = true;
		failed = !await lock.release(paper.year);
		releasing = false;
	}
	const lock = getPaperLock();
	const statusReady = $derived(lock.status === 'ready');
	const sitting = $derived(lock.active?.year === paper.year);
</script>

<article id={`paper-${paper.year}`} aria-labelledby={`paper-title-${paper.year}`}>
	<div class="paper-year">
		<h2 id={`paper-title-${paper.year}`}>{paper.year}</h2>
		<div class="sit-slot">
			{#if statusReady && (!lock.active || sitting)}
				<a class="sit" href={`/curriculum/papers/sit/${paper.year}`} aria-label={`${sitting ? 'Resume' : 'Start'} ${paper.year} timed paper`}>
					<Timer size={16} aria-hidden="true" /> {sitting ? 'Resume paper' : 'Start paper'}
				</a>
			{/if}
		</div>
	</div>

	{#if reserved && !pending}
		<div class="reserved">
			<h3>Reserved for a timed paper</h3>
			<p>Questions and related exercises are hidden so you can try this paper without hints.</p>
			{#if lock.allowsAssistance}
				<button type="button" disabled={releasing} onclick={reveal} aria-label={'Reveal ' + paper.year + ' for practice'}>
					{releasing ? 'Opening…' : 'Reveal for practice'}
				</button>
				{#if failed}<span role="status">Could not open this paper. Try again.</span>{/if}
			{/if}
		</div>
	{:else}
		<ol aria-label={`${paper.year} questions`} role="list" class:waiting={pending} inert={pending} aria-busy={pending}>
			{#each paper.questions as question (question.number)}
				{@const links = questions[question.number - 1]}
				{@const exercise = links.practice[0]}
				{@const title = question.showTitle === false ? question.skill : question.title}
				<li data-track={question.number}>
					<a class="question" href={lock.active ? `/curriculum/papers/sit/${lock.active.year}` : paperPartHref(paper.year, question.number)}
						aria-label={`Q${question.number} ${title}, ${paper.year}`}>
						<span class="question-number">Q{question.number}</span>
						<span>{title}</span>
					</a>
					{#if question.showTitle !== false}<p>{question.skill}</p>{/if}
					<div class="links" class:pending={!lock.allowsAssistance} inert={!lock.allowsAssistance}>
						<PaperParts year={paper.year} question={links} archive />
						{#if exercise}
							<div class="practice">
								<a href={`/practice/${exercise.id}`}>Practice · {exercise.title}</a>
								<DifficultyLabel rating={codingDifficultyRating(exercise.id)} compact />
							</div>
						{/if}
					</div>
				</li>
			{/each}
		</ol>
	{/if}
</article>

<style>
	/* The real terms and part links determine the height, including at large text sizes. */
	.waiting li > * { visibility: hidden; }
	.waiting li { background: var(--line); opacity: .45; }
	.reserved { align-self: center; padding: .5rem 0; }
	.reserved h3 { font-size: 1.03rem; font-weight: 640; }
	.reserved p, .reserved span { color: var(--muted); font-size: .92rem; margin-top: .45rem; }
	.reserved button { min-height: 44px; padding: 0; background: none; border: none; color: var(--link); font-size: .9rem; font-weight: 590; text-decoration: underline; text-underline-offset: .2rem; }
	.reserved button:disabled { opacity: .65; }
	article {
		scroll-margin-top: 5.5rem;
		display: grid;
		grid-template-columns: 8rem minmax(0, 1fr);
		gap: 1rem;
		padding: .9rem 0;
		border-block-end: 1px solid var(--line);
	}
	article:target h2 { text-decoration: underline var(--accent) 2px; text-underline-offset: .2em; }
	h2 { letter-spacing: -.045em; }
	.sit-slot { display: flex; align-items: center; min-block-size: 44px; }
	.sit {
		display: inline-flex; align-items: center; gap: .38rem; min-height: 44px; padding: .3rem .55rem;
		border: 1px solid var(--line); border-radius: .4rem; color: var(--ink); background: var(--panel);
		text-decoration: none; font-size: .875rem; font-weight: 650; white-space: nowrap;
	}
	.sit:hover { background: var(--hover); border-color: var(--accent); }
	ol {
		display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .48rem;
		list-style: none; padding: 0; margin: 0;
	}
	li {
		display: flex; flex-direction: column; min-width: 0; padding: .7rem .8rem .25rem;
		border: 1px solid var(--line); border-radius: .45rem; background: var(--panel);
	}
	.question {
		display: flex; align-items: baseline; gap: .55rem;
		color: var(--ink); font-size: 1.05rem; font-weight: 650; line-height: 1.18;
		text-decoration: none; text-underline-offset: .2em; overflow-wrap: anywhere;
	}
	.question:hover, .practice a:hover { text-decoration: underline; }
	li[data-track='1'] { --track-ink: var(--blue); }
	li[data-track='2'] { --track-ink: var(--sage); }
	li[data-track='3'] { --track-ink: var(--amber); }
	.question-number { color: var(--track-ink); font: 500 .81rem/1.2 var(--mono); flex: none; }
	li p { color: var(--muted); font-size: .9rem; line-height: 1.42; margin: .4rem 0 .25rem; }
	.links { margin-top: auto; }
	.pending { visibility: hidden; }
	.practice {
		display: flex; align-items: center; justify-content: space-between; gap: .25rem;
		min-height: 38px; border-top: 1px solid var(--line);
	}
	.practice a { padding: .3rem 0; color: var(--link); font-size: .85rem; font-weight: 600; text-decoration: none; overflow-wrap: anywhere; }
	@media (any-pointer: coarse) {
		li { padding-block: .2rem; }
		.question, .practice a { min-height: 44px; align-content: center; }
		.question { align-items: center; }
		li p { margin: 0; }
	}
	@media (max-width: 940px) {
		/* The real terms and part links determine the height, including at large text sizes. */
	.waiting li > * { visibility: hidden; }
	.waiting li { background: var(--line); opacity: .45; }
	.reserved { align-self: center; padding: .5rem 0; }
	.reserved h3 { font-size: 1.03rem; font-weight: 640; }
	.reserved p, .reserved span { color: var(--muted); font-size: .92rem; margin-top: .45rem; }
	.reserved button { min-height: 44px; padding: 0; background: none; border: none; color: var(--link); font-size: .9rem; font-weight: 590; text-decoration: underline; text-underline-offset: .2rem; }
	.reserved button:disabled { opacity: .65; }
	article { grid-template-columns: minmax(0, 1fr); gap: .5rem; }
		.paper-year { display: flex; align-items: center; justify-content: space-between; gap: .15rem 1rem; }
	}
	@media (max-width: 700px) {
		ol { grid-template-columns: minmax(0, 1fr); }
	}
</style>
