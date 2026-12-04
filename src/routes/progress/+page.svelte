<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import History from '@lucide/svelte/icons/history';
	import PracticeActivity from '#lib/components/PracticeActivity.svelte';
	import ProgressAchievements from '#lib/components/sections/ProgressAchievements.svelte';
	import ProgressOverview from '#lib/components/sections/ProgressOverview.svelte';
	import ProgressTrack from '#lib/components/sections/ProgressTrack.svelte';
	import { getPaperLock } from '#lib/papers/lock.svelte.js';
	import { getProgress } from '#lib/progress/context.svelte.js';
	import { progressOverview } from '#lib/progress/overview.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const practice = getProgress();
	const paperLock = getPaperLock();
	const dates = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
	const overview = $derived(progressOverview(practice.progress, practice.now));
	const offlineWithoutResults = $derived(practice.syncStatus === 'offline' && Object.keys(practice.progress).length === 0);

	function paperHref(year: number, attempt: string) {
		return resolve('/curriculum/papers/sit/[year]', { year: String(year) }) + '?' + new URLSearchParams({ attempt });
	}
</script>

<svelte:head>
	<title>Progress · BIO</title>
	<meta name="description" content="See your BIO Round One topic coverage, achievements, streaks and timed-paper results." />
</svelte:head>

<div class="page progress-page">
	<header class="page-heading">
		<h1>Progress</h1>
		<a class="history" href={resolve('/progress/history')}><History size={17} aria-hidden="true" /> Exercise history</a>
	</header>

	{#if practice.syncStatus === 'locked'}
		<a class="resume" data-sveltekit-reload data-sveltekit-preload-data="false" href={resolve('/welcome') + '?returnTo=%2Fprogress'}>Continue with Google</a>
	{:else if paperLock.active}
		<section class="sitting" aria-labelledby="sitting-title">
			<h2 id="sitting-title">{paperLock.active.year} paper</h2>
			<a class="button open" href={paperHref(paperLock.active.year, paperLock.active.id)}>Resume sitting <ArrowRight size={16} aria-hidden="true" /></a>
		</section>
	{:else if !practice.progressReady}
		<div class="loading" role="status">Loading progress…</div>
	{:else if offlineWithoutResults}
		<div class="loading" role="status">Progress is temporarily unavailable.</div>
	{:else}
		{#if practice.syncStatus === 'offline'}<p class="pending" role="status">Sync pending</p>{/if}
		<ProgressOverview {overview} />
		<div class="activity-grid">
			<ProgressAchievements achievements={overview.achievements} />
			<section class="activity" aria-labelledby="streaks-title">
				<h2 id="streaks-title">Streaks and XP</h2>
				<div class="streak-card"><PracticeActivity /></div>
			</section>
		</div>

		<section class="topics" aria-labelledby="topics-title">
			<div class="section-heading topics-heading">
				<h2 id="topics-title">By question</h2>
				<a href={resolve('/curriculum')}>Browse topics <ArrowRight size={15} aria-hidden="true" /></a>
			</div>
			<div class="tracks">
				{#each overview.tracks as track (track.number)}
					<ProgressTrack {track} />
				{/each}
			</div>
		</section>
	{/if}

	{#if practice.syncStatus !== 'locked' && (data.papers.length || data.paperResultsUnavailable)}
		<section class="papers" aria-labelledby="paper-results-title">
			<h2 id="paper-results-title">Timed papers</h2>
			{#if data.papers.length}
				<ul>
					{#each data.papers as paper (paper.id)}
						<li>
							<a href={paperHref(paper.year, paper.id)}>
								<span><strong>{paper.year} paper</strong><time datetime={new Date(paper.endedAt).toISOString()}>{dates.format(paper.endedAt)}</time></span>
								{#if paper.score === null}<span class="marking">Continue marking</span>
								{:else}<span class="score">{paper.score}<small> / {paper.maximum}</small></span>{/if}
							</a>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="empty">Paper results are temporarily unavailable.</p>
			{/if}
		</section>
	{/if}

	<details class="privacy" id="activity-privacy" open={page.url.hash === '#activity-privacy'}>
		<summary>Activity privacy</summary>
		<p>The two BIO supervisors can see your name, email, practice time, edit counts, test and submission results, Ask usage, and time away from BIO. Quiet time on a page is an estimate. A switch might mean checking a paper or taking a break. You can add a reason or skip it.</p>
		<p>Your saved Ask conversations help with follow-up replies and exercise recommendations. Supervisors see when and where you used Ask in BIO. Reports exclude chat text, typed code and browsing destinations.</p>
	</details>
</div>

<style>
	.progress-page { max-width: 68rem; padding-block: clamp(1.35rem, 3.5vw, 2.65rem) 3rem; }
	.page-heading, .section-heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: .3rem 1rem; }
	.page-heading { margin-bottom: clamp(.9rem, 2vw, 1.45rem); }
	.history, .section-heading a, .resume { display: inline-flex; min-height: 44px; align-items: center; gap: .43rem; color: var(--link); text-decoration: none; font-size: .89rem; font-weight: 590; }
	a:hover { text-decoration: underline; text-underline-offset: .18em; }
	.sitting { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .8rem 1.35rem; padding: clamp(1rem, 2.6vw, 1.5rem); border: 1px solid var(--hero-line); border-radius: .57rem; background: var(--hero); }
	.sitting h2 { font-size: clamp(1.43rem, 1.1rem + 1.25vw, 2rem); }
	.open { flex: none; min-height: 44px; gap: .5rem; color: var(--on-accent); background: var(--accent); border-color: transparent; }
	.open:hover { color: var(--on-accent); background: var(--accent-hover); border-color: transparent; text-decoration: none; }
	.pending { color: var(--muted); font-size: .83rem; margin-bottom: .55rem; }
	.loading { display: grid; place-items: center; min-height: 16rem; background: var(--hero); color: var(--muted); border: 1px solid var(--line); border-radius: .9rem; font-size: .88rem; }
	.topics { margin-top: clamp(1.55rem, 3vw, 2.3rem); }
	.topics-heading { margin-bottom: .4rem; }
	.tracks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(1rem, 2.6vw, 2rem); align-items: start; }
	.activity-grid {
		margin-top: clamp(1.4rem, 4vw, 2.25rem);
		display: grid;
		grid-template-columns: minmax(0, 1.46fr) minmax(0, 1fr);
		align-items: start;
		gap: 1.35rem clamp(1rem, 2.2vw, 1.65rem);
	}
	.activity { min-width: 0; }
	.activity h2 { margin-bottom: .55rem; }
	.papers, .streak-card { padding: .9rem 1rem 1rem; background: var(--panel); border: 1px solid var(--line); border-radius: .72rem; }
	.papers { max-width: 34rem; margin-top: clamp(1.4rem, 4vw, 2.25rem); }
	.papers h2 { margin-bottom: .65rem; }
	.papers ul { list-style: none; padding: 0; margin: .15rem 0 0; }
	.papers li { border-top: 1px solid var(--line); }
	.papers li a { display: flex; align-items: center; justify-content: space-between; gap: .75rem; min-height: 48px; padding: .43rem 0; color: inherit; text-decoration: none; }
	.papers li a:hover strong { text-decoration: underline; text-underline-offset: .18em; }
	.papers strong { font-size: .9rem; font-weight: 620; }
	.papers time { display: block; color: var(--muted); font-size: .8rem; }
	.score { white-space: nowrap; font: 560 1.46rem/1.2 var(--display); font-variant-numeric: tabular-nums; }
	.score small, .marking, .empty { color: var(--muted); line-height: 1.45; }
	.score small { font-family: inherit; font-size: .82rem; font-weight: 500; }
	.marking { font-size: .83rem; text-align: end; }
	.empty { font-size: .9rem; padding: .58rem 0 .1rem; }
	.privacy { max-width: 68ch; margin-top: 1.2rem; scroll-margin-top: 6rem; color: var(--muted); font-size: .88rem; }
	.privacy summary { cursor: pointer; width: fit-content; min-height: 44px; padding-block: .75rem; }
	.privacy p { line-height: 1.55; margin: .15rem 0 .6rem; }
	@media (max-width: 46rem) { .activity-grid, .tracks { grid-template-columns: minmax(0, 1fr); } }
</style>
