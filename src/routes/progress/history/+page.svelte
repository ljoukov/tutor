<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import LearnerReviewLink from '#lib/components/quality/LearnerReviewLink.svelte';
	import { codingDifficultyRating, writtenDifficultyRating } from '#lib/curriculum/difficulty.js';
	import { findQuestion } from '#lib/curriculum/index.js';
	import { getProgress } from '#lib/progress/context.svelte.js';
	import type { PracticeAttempt } from '#lib/progress/model.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const practice = getProgress();
	const formatter = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
	const verdictLabels = { correct: 'Correct', partial: 'Partly correct', incorrect: 'Try again', reviewed: 'Reviewed' };
	const latest = $derived(Object.values(practice.progress).map(({ latest }) => ({ ...latest, kind: 'code' as const }))
		.sort((first, second) => second.recordedAt.localeCompare(first.recordedAt)));

	function formatDate(attempt: Pick<PracticeAttempt, 'recordedAt' | 'utcOffsetMinutes'>) {
		const recordedAt = Date.parse(attempt.recordedAt);
		if (!Number.isFinite(recordedAt)) return 'Date unavailable';
		return formatter.format(recordedAt + (attempt.utcOffsetMinutes ?? 0) * 60_000);
	}
</script>

<svelte:head>
	<title>Exercise history · BIO</title>
</svelte:head>

<div class="page history">
	<a class="back" href={resolve('/progress')}><ArrowLeft size={16} aria-hidden="true" />Progress</a>
	<header>
		<h1>Exercise history</h1>
		{#if data.beyondLatest}<a class="back" href={resolve('/progress/history')}>Latest submissions</a>{/if}
	</header>

	{#snippet pendingHistory()}
		<div class="journal-pending">
			<div class="journal-status"><LoadingStatus label="Loading submissions…" compact /></div>
			<ul class="journal skeleton" aria-hidden="true">
				{#each [1, 2, 3] as row (row)}
					<li><div class="exercise"><span></span><span></span></div></li>
				{/each}
			</ul>
		</div>
	{/snippet}

	<div class="journal-body">
		{#await data.history}
			{@render pendingHistory()}
		{:then history}
			{@const attempts = history.attempts ?? latest}
			{#if history.attempts === null && !attempts.length && !practice.progressReady}
				{@render pendingHistory()}
			{:else}
				{#if history.attempts === null}
					<p class="note">{attempts.length ? 'Showing the latest saved coding submission for each exercise.' : 'Submission history is unavailable right now.'}</p>
				{/if}

				{#if attempts.length}
					<ul class="journal" aria-label="Submissions">
						{#each attempts as attempt (attempt.kind + '/' + attempt.attemptId)}
							{@const question = attempt.kind === 'code' ? findQuestion(attempt.questionId) : null}
							<li>
								<div class="exercise">
									<time datetime={attempt.recordedAt}>{formatDate(attempt)}</time>
									{#if attempt.kind === 'text'}
										{#if attempt.available}
											<a href={resolve('/text/[id]', { id: attempt.questionId })}>
												<span>{attempt.title}</span>&nbsp;<DifficultyLabel rating={writtenDifficultyRating(attempt.questionId)} compact />
											</a>
										{:else}<span>{attempt.title}</span>{/if}
									{:else if question}
										<a href={resolve('/practice/[id]', { id: question.id })}>
											<span>{question.title}</span>&nbsp;<DifficultyLabel rating={codingDifficultyRating(question.id)} compact />
										</a>
									{:else}
										<span>Past exercise</span>
									{/if}
								</div>
								<div class="result">
									{#if attempt.kind === 'text'}
										<span class:accepted={attempt.verdict === 'correct'}>{verdictLabels[attempt.verdict]}</span>
									{:else if attempt.passed}
										<span class="accepted">Accepted</span>
										{#if question}
											<LearnerReviewLink questionId={question.id} attemptId={attempt.attemptId} />
										{/if}
									{:else}
										<span>{attempt.passedCases} / {attempt.totalCases} cases</span>
									{/if}
								</div>
							</li>
						{/each}
					</ul>
				{:else if history.attempts !== null}
					<p class="note">{data.beyondLatest ? 'No older submissions.' : 'No submissions yet.'}</p>
				{/if}
			{/if}

			{#if history.older}
				<nav aria-label="Submission history pages">
					<a href={resolve('/progress/history') + '?before=' + encodeURIComponent(history.older)}>
						Older submissions<ChevronRight size={16} aria-hidden="true" />
					</a>
				</nav>
			{/if}
		{/await}
	</div>
</div>

<style>
	.history { max-width: 58rem; --history-row: 4.5rem; }
	header { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .4rem 1rem; margin: .35rem 0 1.35rem; }
	.back, nav a {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 44px;
		color: var(--link);
		text-decoration: none;
		font-weight: 600;
	}
	.back:hover, nav a:hover { text-decoration: underline; text-underline-offset: 0.2em; }
	.note { color: var(--muted); margin: .2rem 0 .75rem; }
	.journal-body { min-block-size: calc(3 * var(--history-row) + 1px); }
	.journal-pending { position: relative; }
	.journal-status { position: absolute; inset: 0 0 auto auto; display: grid; place-items: center; min-block-size: var(--history-row); }
	.journal { list-style: none; padding: 0; margin: 0; border-bottom: 1px solid var(--line); }
	.journal li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.85rem;
		min-block-size: var(--history-row);
		padding: 0.85rem 0;
		border-top: 1px solid var(--line);
	}
	.skeleton .exercise { gap: .45rem; }
	.skeleton span { display: block; border-radius: .25rem; block-size: .65rem; inline-size: min(30%, 7rem); background: var(--soft); }
	.skeleton span:last-child { block-size: .92rem; inline-size: min(43%, 12rem); }
	.exercise { display: grid; gap: 0.22rem; min-width: 0; }
	.exercise a, .exercise span { font-weight: 650; color: var(--ink); text-decoration: none; overflow-wrap: anywhere; }
	.exercise a { width: fit-content; }
	.exercise a span { text-decoration: underline; text-underline-offset: .18em; text-decoration-thickness: 1px; }
	.exercise a:hover span { color: var(--link); }
	time, .result { font-size: 0.87rem; color: var(--muted); }
	.result { display: grid; justify-items: end; }
	.accepted { color: var(--sage); font-weight: 650; }
	nav { display: flex; justify-content: end; margin-top: 1rem; }
	@media (max-width: 27rem) { .skeleton li:first-child span { max-inline-size: 40%; } }
</style>
