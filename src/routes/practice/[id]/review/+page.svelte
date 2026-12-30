<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import SolutionReview from '#lib/components/quality/SolutionReview.svelte';
	import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
	import { getPaperLock } from '#lib/papers/lock.svelte.js';
	import { getProgress } from '#lib/progress/context.svelte.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const paper = getPaperLock();
	const practice = getProgress();
	const identity = $derived([data.uid, data.question.id, data.attemptId].join('/'));
	const requested = $derived(page.state.requestCodeReview === page.url.pathname + page.url.search);
	let rechecked = $state('');
	let refreshing = $state(false);

	// A link from the results screen can arrive just before the progress write commits.
	function waitForSave() {
		const key = identity;
		const timer = setTimeout(async () => {
			// Keep the explicit click until SolutionReview can consume it.
			try { await invalidate('bio:review-submission', true); }
			finally { rechecked = key; }
		}, 1500);
		return () => clearTimeout(timer);
	}

	async function retry() {
		if (!paper.allowsAssistance || practice.syncStatus === 'locked' || data.user?.id !== data.uid) {
			location.reload();
			return;
		}
		refreshing = true;
		try {
			await practice.refreshProgress();
			await invalidate('bio:review-submission', true);
		} finally {
			refreshing = false;
		}
	}
</script>

<svelte:head><title>Code review · {data.question.title} · BIO</title></svelte:head>

<div class="page review">
	<a class="back" href={resolve('/practice/[id]', { id: data.question.id })}>
		<ArrowLeft size={16} aria-hidden="true" />Back to problem
	</a>
	<header>
		<h1>{data.question.title}</h1>
		<DifficultyLabel rating={codingDifficultyRating(data.question.id)} />
	</header>

	{#snippet loading()}
		<div class="status"><h2>Code review</h2><LoadingStatus label="Loading your submission…" compact /></div>
	{/snippet}
	{#snippet notice(message: string, canRetry = true)}
		<div class="status">
			<h2>Code review</h2>
			<p role="status">{message}</p>
			{#if canRetry}
				<button class="button" type="button" disabled={refreshing} onclick={retry}>{refreshing ? 'Checking…' : 'Try again'}</button>
			{/if}
		</div>
	{/snippet}

	{#key identity}
		{#if data.user?.id !== data.uid || practice.syncStatus === 'locked'}
			{@render notice('Your account has changed. Reload to see your submissions.')}
		{:else if paper.active}
			{@render notice('Code reviews open after you finish your timed paper.', false)}
		{:else if paper.status === 'unavailable'}
			{@render notice('Couldn’t check your timed paper.')}
		{:else if !paper.allowsAssistance}
			{@render loading()}
		{:else}
			{#await data.submission}
				{@render loading()}
			{:then saved}
				{#if saved.status === 'accepted'}
					<SolutionReview learner uid={data.uid} problemId={data.question.id} attemptId={data.attemptId}
						at={saved.at} snapshot={saved.snapshot} problemSnapshot={saved.problemSnapshot} />
				{:else if saved.status === 'locked'}
					{@render notice('Code reviews open after you finish your timed paper.')}
				{:else if saved.status === 'missing' && requested && rechecked !== identity}
					<div {@attach waitForSave}>{@render loading()}</div>
				{:else if saved.status === 'missing'}
					{@render notice('We couldn’t find this accepted submission in your account. If you just submitted, give it a moment to sync.')}
				{:else}
					{@render notice('Couldn’t load your submission.')}
				{/if}
			{:catch}
				{@render notice('Couldn’t load your submission.')}
			{/await}
		{/if}
	{/key}
</div>

<style>
	.review { max-width: 68rem; }
	.back { display: inline-flex; align-items: center; gap: .4rem; min-height: 44px; color: var(--link); text-decoration: none; font-weight: 600; }
	.back:hover { text-decoration: underline; text-underline-offset: .2em; }
	header { display: flex; flex-wrap: wrap; align-items: baseline; gap: .45rem .85rem; margin: .35rem 0 1.35rem; }
	h1 { overflow-wrap: anywhere; }
	.status { display: grid; align-content: start; justify-items: start; gap: .7rem; border-top: 2px solid var(--line); padding-top: 1.1rem; min-height: 16rem; }
	p { color: var(--muted); line-height: 1.5; max-width: 62ch; }
</style>
