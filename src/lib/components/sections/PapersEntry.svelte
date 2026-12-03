<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import ClipboardCheck from '@lucide/svelte/icons/clipboard-check';
	import FileText from '@lucide/svelte/icons/file-text';
	import Timer from '@lucide/svelte/icons/timer';
	import { getPaperLock } from '#lib/papers/lock.svelte.js';
	import { paperReference } from '#lib/curriculum/papers.js';
	import type { OfficialPaper } from '#lib/curriculum/types.js';

	let { paper, related, writtenParts }: {
		paper: OfficialPaper;
		related: Record<string, { id: string; title: string }>;
		writtenParts: Record<string, string[]>;
	} = $props();
	const lock = getPaperLock();
	const sitting = $derived(lock.active?.year === paper.year);
</script>

<article id={`paper-${paper.year}`} aria-labelledby={`paper-title-${paper.year}`}>
	<div class="paper-year">
		<h2 id={`paper-title-${paper.year}`}>{paper.year}</h2>
		<div class="documents">
			{#if !lock.active || sitting}
				<a class="sit" href={`/papers/sit/${paper.year}`} aria-label={`${sitting ? 'Resume' : 'Start'} ${paper.year} timed paper`}>
					<Timer size={16} aria-hidden="true" /> {sitting ? 'Resume paper' : 'Start paper'}
				</a>
			{/if}
			<a href={paper.url} target="_blank" rel="noopener noreferrer" aria-label={`${paper.year} question paper (PDF, opens in a new tab)`}>
				<FileText size={16} aria-hidden="true" />
				Question paper
			</a>
			{#if !sitting}<a href={`/papers/sit/${paper.year}/scheme`} target="_blank" rel="noopener noreferrer" aria-label={`${paper.year} mark scheme (PDF, opens in a new tab)`}>
				<ClipboardCheck size={16} aria-hidden="true" />
				Mark scheme
			</a>{/if}
		</div>
	</div>

	<ol aria-label={`${paper.year} questions`} role="list">
		{#each paper.questions as question (question.number)}
			{@const key = `${paper.year}-${question.number}`}
			{@const exercise = related[key]}
			<li data-track={question.number}>
				<a
					class="question"
					href={paperReference(paper.year, `Q${question.number}`).url}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={`Q${question.number} ${question.showTitle === false ? question.skill : question.title}, ${paper.year} (PDF, opens in a new tab)`}
				>
					<span class="question-number">Q{question.number}</span>
					<span>{question.showTitle === false ? question.skill : question.title}</span>
				</a>
				{#if question.showTitle !== false}<p>{question.skill}</p>{/if}
				{#if !sitting && writtenParts[key]?.length}
					<details class="written-parts">
						<summary>Text problems</summary>
						<div class="part-links">
							{#each writtenParts[key] as part (part)}
								<a href={`/text/paper-${paper.year}-q${question.number}${part}?from=papers&year=${paper.year}`}
									aria-label={`Open ${paper.year} Q${question.number}(${part})`}>Q{question.number}({part})</a>
							{/each}
						</div>
					</details>
				{/if}
				{#if !sitting && exercise}
					<a class="practice" href={`/practice/${exercise.id}`} aria-label={`Practise this technique with ${exercise.title}`}>Practise <ChevronRight size={14} aria-hidden="true" /></a>
				{/if}
			</li>
		{/each}
	</ol>
</article>

<style>
	article {
		scroll-margin-top: 5.5rem;
		display: grid;
		grid-template-columns: 8rem minmax(0, 1fr);
		gap: 1rem;
		padding: .9rem 0;
		border-block-end: 1px solid var(--line);
	}

	article:target .paper-year h2 {
		text-decoration: underline;
		text-decoration-color: var(--accent);
		text-decoration-thickness: 2px;
		text-underline-offset: 0.2em;
	}

	h2 {
		font: 520 var(--section-title)/1.13 var(--display);
		letter-spacing: -0.045em;
		margin: 0 0 0.65rem;
	}

	.documents {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.25rem 0.85rem;
	}

	.documents a {
		display: inline-flex;
		align-items: center;
		gap: 0.38rem;
		min-height: 2.125rem;
		color: var(--link);
		font-size: 0.875rem;
		font-weight: 650;
		text-underline-offset: 0.2em;
	}

	.documents .sit { padding: .3rem .55rem; margin-bottom: .1rem; border: 1px solid var(--line); border-radius: .4rem; color: var(--ink); background: var(--panel); text-decoration: none; }
	.documents .sit:hover { background: var(--hover); border-color: var(--accent); }

	ol {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.48rem;
		list-style: none;
		padding: 0;
		margin: 0;
	}

	li {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		padding: .68rem .8rem 0;
		border: 1px solid var(--line);
		border-radius: .45rem;
		background: var(--panel);
	}

	.question {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.45rem;
		color: var(--ink);
		font-size: 1.05rem;
		font-weight: 650;
		line-height: 1.18;
		text-decoration: none;
		text-underline-offset: 0.2em;
	}

	.question:hover {
		text-decoration: underline;
	}

	.practice { display: inline-flex; gap: .18rem; align-items: center; min-height: 36px; margin-top: auto; color: var(--link); font-size: .85rem; font-weight: 630; text-decoration: none; }
	.practice:hover { text-decoration: underline; }
	.written-parts { margin-top: .2rem; }
	.written-parts summary { display: list-item; min-height: 34px; align-content: center; cursor: pointer; color: var(--muted); font-size: .85rem; }
	.part-links { display: flex; flex-wrap: wrap; gap: 0 .7rem; }
	.part-links a { display: inline-flex; min-height: 38px; align-items: center; color: var(--link); font: 500 .84rem var(--mono); text-underline-offset: .2em; }
	@media (any-pointer: coarse) { .written-parts summary, .part-links a { min-height: 44px; } }
	@media (any-pointer: coarse) { .practice, .documents a, .question { min-height: 44px; } }

	li[data-track='1'] { --track-ink: var(--blue); }
	li[data-track='2'] { --track-ink: var(--sage); }
	li[data-track='3'] { --track-ink: var(--amber); }

	.question-number {
		color: var(--track-ink, var(--ink));
		font: 500 0.81rem/1.2 var(--mono);
		letter-spacing: 0.02em;
	}

	li p {
		color: var(--muted);
		font-size: 0.9rem;
		line-height: 1.42;
		margin: 0.45rem 0 0;
	}

	@media (max-width: 760px) {
		article {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.8rem;
		}

		.paper-year,
		.documents {
			display: flex;
			flex-direction: row;
			flex-wrap: wrap;
			align-items: baseline;
		}

		.paper-year {
			justify-content: space-between;
			gap: 0.15rem 1rem;
		}
	}

	@media (max-width: 500px) {
		ol {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.45rem;
		}

		li {
			padding: .32rem .7rem;
		}

		.question {
			flex-direction: row;
			align-items: center;
			gap: 0.75rem;
		}

		li p {
			padding-inline-start: 1.8rem;
			margin-top: 0;
		}
		.practice { margin-inline-start: 1.8rem; }
		.written-parts { margin-inline-start: 1.8rem; }
	}
</style>
