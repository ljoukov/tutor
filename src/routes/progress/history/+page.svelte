<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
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
	const attempts = $derived(data.attempts ?? latest);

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
	<h1>Exercise history</h1>

	{#if data.attempts === null}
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
							{#if attempt.available}<a href={resolve('/text/[id]', { id: attempt.questionId })}>{attempt.title}</a>
							{:else}<span>{attempt.title}</span>{/if}
						{:else if question}
							<a href={resolve('/practice/[id]', { id: question.id })}>{question.title}</a>
						{:else}
							<span>Past exercise</span>
						{/if}
					</div>
					<div class="result">
						{#if attempt.kind === 'text'}
							<span class:accepted={attempt.verdict === 'correct'}>{verdictLabels[attempt.verdict]}</span>
						{:else if attempt.passed}
							<span class="accepted">Accepted</span>
						{:else}
							<span>{attempt.passedCases} / {attempt.totalCases} cases</span>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	{:else if data.attempts !== null}
		<p class="note">{data.beyondLatest ? 'No older submissions.' : 'No submissions yet.'}</p>
	{/if}

	{#if data.beyondLatest || data.older}
		<nav aria-label="Submission history pages">
			{#if data.beyondLatest}<a href={resolve('/progress/history')}>Latest submissions</a>{/if}
			{#if data.older}
				<a class="older" href={resolve('/progress/history') + '?before=' + encodeURIComponent(data.older)}>
					Older submissions<ChevronRight size={16} aria-hidden="true" />
				</a>
			{/if}
		</nav>
	{/if}
</div>

<style>
	.history { max-width: 58rem; }
	.back, nav a {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 44px;
		color: var(--link);
		text-decoration: none;
		font-weight: 600;
	}
	.back:hover, nav a:hover, .exercise a:hover { text-decoration: underline; text-underline-offset: 0.2em; }
	h1 { margin: 0.35rem 0 1.35rem; }
	.note { color: var(--muted); }
	.journal { list-style: none; padding: 0; margin: 0; border-bottom: 1px solid var(--line); }
	.journal li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.85rem;
		padding: 0.85rem 0;
		border-top: 1px solid var(--line);
	}
	.exercise { display: grid; gap: 0.22rem; min-width: 0; }
	.exercise a, .exercise span { font-weight: 650; color: var(--ink); text-decoration: none; overflow-wrap: anywhere; }
	.exercise a { width: fit-content; }
	time, .result { font-size: 0.87rem; color: var(--muted); }
	.accepted { color: var(--sage); font-weight: 650; }
	nav { display: flex; flex-wrap: wrap; gap: 0.45rem 1rem; margin-top: 1rem; }
	.older { margin-inline-start: auto; }
</style>
