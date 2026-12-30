<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import type { WorkSnapshot } from '#lib/activity/work-snapshot.js';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import QualityGem from '#lib/components/QualityGem.svelte';
	import { aspects } from '#lib/supervisor/code-quality.js';
	import { qualityScore } from '#lib/supervisor/quality-score.js';
	import { revisedSolution, sourceLines, type QualityDetailState } from '#lib/supervisor/quality-detail.js';
	import { problemUrl } from '#lib/supervisor/report/format.js';
	import { getAsk } from '#lib/tutor/context.svelte.js';
	import { progressAccountHeader } from '#lib/progress/model.js';
	import { findQuestion } from '#lib/curriculum/index.js';
	import { PythonRunner } from '#lib/components/workbench/python/runner.js';
	import { submissionCases } from '#lib/python/submission-cases.js';
	import { reviewContext } from './review-context.js';
	import ReviewCode from './ReviewCode.svelte';

	let { uid, problemId, attemptId, at, snapshot, problemSnapshot, learner = false }: {
		uid: string; problemId: string; attemptId: string; at: number; snapshot?: WorkSnapshot; problemSnapshot?: string; learner?: boolean;
	} = $props();
	const ask = untrack(() => learner ? getAsk() : undefined);
	const question = $derived(findQuestion(problemId));
	let selected = $state<number>();
	let checking = $state<{ done: number; total: number }>();
	let verified = $state<{ code: string; count: number }>();
	let validation = $state<'failed' | 'unavailable'>();
	const runner = new PythonRunner();
	const accepted = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
	const labels = { clear: 'Clear', refine: 'Refine', concern: 'Concern' };
	let result = $state.raw<QualityDetailState>();
	let failed = $state(false);
	let busy = $state(false);
	const review = $derived(result?.review);
	const detail = $derived(result?.detail && (!result.detail.changes.some(change => change.after !== null) || verified)
		? result.detail : undefined);
	const revised = $derived(verified?.code);
	const focus = $derived(detail?.changes.find(change => change.from === selected));
	const reviewLabel = $derived(focus
		? 'Code review · ' + (focus.from === focus.to ? 'Line ' + focus.from : 'Lines ' + focus.from + '–' + focus.to)
		: 'Code review · Accepted solution');

	$effect(() => {
		if (!ask || !question || !snapshot?.text || snapshot.truncated) return;
		const code = snapshot.text;
		const title = question.title;
		return ask.attachExercise(() => ({
			questionId: problemId, title, code, problemSnapshot, result: 'accepted', runOutput: '', reviewLabel,
			reviewContext: reviewContext(code, { status: result?.status ?? 'pending', review, detail }, verified?.count ?? 0, selected)
		}));
	});

	function discuss(from?: number) {
		selected = from;
		ask?.show();
	}

	// No changes enter the DOM or the conversation until the complete revision
	// passes the same cases as Submit. Recheck cached edits against today's bank.
	async function checkRevision() {
		if (!result?.detail || !snapshot || !question) return;
		validation = undefined;
		try {
			const code = revisedSolution(snapshot.text, result.detail.changes);
			const cases = submissionCases(question);
			if (!cases.length) throw new Error('No grading cases');
			const results = await runner.run(code, cases, ({ done, total }) => { checking = { done, total }; });
			if (results.length === cases.length && results.every(item => item.status === 'passed')) {
				verified = { code, count: cases.length };
			} else validation = 'failed';
		} catch {
			validation = 'unavailable';
		} finally {
			checking = undefined;
		}
	}

	const controller = new AbortController();
	let timer: ReturnType<typeof setTimeout>;

	async function load(generate: boolean, started = Date.now(), attempts = 0) {
		busy = true;
		failed = false;
		const path = learner
			? '/api/quality/review?' + new URLSearchParams({ problem: problemId, attempt: attemptId })
			: problemUrl(uid, problemId) + '/quality?' + new URLSearchParams({ attempt: attemptId });
		async function request(method: 'GET' | 'POST') {
			const response = await fetch(path, { method, headers: learner ? { [progressAccountHeader]: uid } : undefined, signal: controller.signal, cache: 'no-store', redirect: 'error' });
			if (!response.ok) throw new Error('Review unavailable');
			return await response.json() as QualityDetailState;
		}
		try {
			result = await request('GET');
			if (result.status === 'available' && generate && attempts < 2) {
				result = await request('POST');
				if (result.status !== 'pending') attempts++;
			}
			if (result.status === 'ready' && result.detail?.changes.some(change => change.after !== null)) {
				if (!controller.signal.aborted) await checkRevision();
			}
			if (result.status === 'pending' || result.status === 'generating' ||
				(result.status === 'available' && generate && attempts < 2)) {
				if (Date.now() - started > 120_000) failed = true;
				else {
					timer = setTimeout(() => load(generate, started, attempts), 2500);
					return;
				}
			}
		} catch {
			failed = true;
		}
		busy = false;
	}

	onMount(() => {
		const requested = page.state.requestCodeReview === page.url.pathname + page.url.search;
		if (requested) void goto(page.url.href, { state: {}, shallow: true, replace: true, reset: false });
		if (snapshot?.text && !snapshot.truncated) void load(requested);
		else result = { status: 'unavailable' };
		return () => {
			controller.abort();
			runner.dispose();
			clearTimeout(timer);
		};
	});
</script>

<section aria-labelledby="review-title">
	<header>
		<div>
			<h2 id="review-title">Code review</h2>
			<p>Accepted {accepted.format(at)} UTC</p>
		</div>
		{#if review}
			{@const score = qualityScore(review)}
			<div class="award">
				<QualityGem artwork={score} size={40} />
				<div>
					<strong>{result?.gems === score ? 'Quality Gems' : 'Review score'} · {score} / 3</strong>
					{#if result?.gems && result.gems !== score}<p>Original award · {result.gems} / 3</p>{/if}
				</div>
			</div>
		{/if}
	</header>
	<div class="assessment" class:waiting={!review && result?.status !== 'unavailable'}>
		{#if review}
			<ul aria-label="Quality ratings">
				{#each aspects as { key, label } (key)}
					<li>{label} <strong class={review[key]}>{labels[review[key]]}</strong></li>
				{/each}
			</ul>
			<p class="note"><strong>Main takeaway</strong> · {review.note}</p>
			{#if ask}
				<button class="button" type="button" onclick={() => discuss()}>Ask about this review</button>
			{/if}
		{/if}
		{#if failed}
			<div class="action"><p role="alert">Couldn’t load the detailed review.</p>
				<button type="button" class="button" onclick={() => load(true)}>Try again</button></div>
		{:else if result?.status === 'unavailable'}
			<p role="status">A full copy of this submission wasn’t saved. Detailed feedback is unavailable.</p>
		{:else if checking}
			<LoadingStatus label={'Testing the suggested revision · ' + checking.done + ' / ' + checking.total} compact />
		{:else if validation === 'failed'}
			<p role="status">The proposed revision didn’t pass every test, so its changes are hidden. Your saved solution is unchanged.</p>
		{:else if validation === 'unavailable'}
			<div class="action"><p role="alert">Couldn’t check the proposed revision. Its changes are hidden.</p>
				<button type="button" class="button" onclick={checkRevision}>Retry tests</button></div>
		{:else if busy || !result}
			<LoadingStatus label={!result ? 'Loading review' : result.status === 'pending' ? 'Waiting for the initial assessment' : 'Preparing code examples'} compact />
		{:else if result.status === 'available'}
			<button type="button" class="button" onclick={() => load(true)}>Generate details</button>
		{/if}
	</div>

	{#if result && busy && snapshot?.text}
		<details><summary>Read the submitted solution</summary><ReviewCode label="Submitted solution" code={snapshot.text} /></details>
	{/if}
	{#if detail && snapshot}
		<aside><h3>What works</h3><p>{detail.strength}</p></aside>
		{#each detail.changes as change (change.from)}
			<article>
				<h3>{aspects.find(({ key }) => key === change.aspect)?.label} <span>· {change.from === change.to ? 'Line ' + change.from : 'Lines ' + change.from + '–' + change.to}</span>
				</h3>
				<p>{change.explanation}</p>
				<div class:pair={change.after !== null}>
					<ReviewCode label={change.after === null ? 'Submitted code' : 'Before'} start={change.from}
						code={sourceLines(snapshot.text).slice(change.from - 1, change.to).join('\n')} />
					{#if change.after !== null}
						<ReviewCode label="Suggested change" start={change.from} code={change.after} />
					{/if}
				</div>
				{#if ask}
					<button type="button" class="button ask-change" onclick={() => discuss(change.from)}>
						{change.after === null ? 'Ask about these lines' : 'Ask about this change'}
					</button>
				{/if}
			</article>
		{/each}
		<aside><h3>{learner ? 'Try tracing this' : 'Check together'}</h3><p>{detail.check}</p></aside>
	{/if}

	{#if snapshot?.text && (failed || (result && !busy))}
		<section class="complete" aria-label="Complete code">
			<h3>{snapshot.truncated ? 'Saved excerpt' : 'Full solution'}</h3>
			{#if verified}<p class="passed">Suggested revision passed all {verified.count} tests. The original submission is unchanged.</p>{/if}
			<div class:pair={!!revised}>
				<ReviewCode label="Submitted solution" code={snapshot.text} />
				{#if revised}<ReviewCode label="Suggested revision" code={revised} />{/if}
			</div>
		</section>
	{/if}
</section>

<style>
	summary { cursor: pointer; color: var(--link); padding-block: .65rem; }
	section { min-width: 0; overflow-wrap: anywhere; line-height: 1.45; }
	header, .award, .action { display: flex; flex-wrap: wrap; align-items: center; gap: .55rem 1rem; }
	header { align-items: flex-start; justify-content: space-between; border-top: 2px solid var(--line); padding-top: 1.1rem; }
	p, h3 { margin: 0; }
	header p, h3 span, .complete p { color: var(--muted); font-size: .9rem; font-weight: 500; }
	.award { gap: .55rem; }
	.assessment { display: grid; gap: .85rem; margin-block: 1rem; justify-items: start; }
	.waiting { min-height: 7.5rem; align-content: center; }
	ul { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); width: 100%; margin: 0; padding: 0; list-style: none; border-block: 1px solid var(--line); }
	li { display: flex; align-items: baseline; gap: .25rem .7rem; flex-wrap: wrap; padding: .75rem .4rem .75rem 0; font-size: .92rem; }
	.ask-change { justify-self: start; }
	.complete .passed, .clear { color: var(--sage); }
	.refine { color: var(--amber); }
	.concern, [role="alert"] { color: var(--editor-error); }
	p { max-width: 78ch; }
	.note { font-size: 1.06rem; }
	article, .complete { display: grid; min-width: 0; grid-template-columns: minmax(0, 1fr); gap: .78rem; margin-block: 1.55rem; }
	h3 { font-size: 1.28rem; line-height: 1.25; }
	aside { padding: 1rem 1.15rem; background: var(--panel); border-left: 3px solid var(--sage); }
	aside h3 { margin-bottom: .35rem; }
	.pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .8rem; }
	@media (max-width: 510px) {
		header { flex-direction: column; min-height: 8.4rem; justify-content: flex-start; }
	}
	@media (max-width: 820px) {
		.pair { grid-template-columns: minmax(0, 1fr); }
		ul { grid-template-columns: repeat(2, minmax(0, 1fr)); }
		li { flex-direction: column; }
		.waiting { min-height: 15rem; }
	}
</style>
