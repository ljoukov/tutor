<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Gem from '@lucide/svelte/icons/gem';
	import History from '@lucide/svelte/icons/history';
	import Lock from '@lucide/svelte/icons/lock';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import QualityGem from '#lib/components/QualityGem.svelte';
	import PracticeActivity from '#lib/components/PracticeActivity.svelte';
	import ProgressAchievements from '#lib/components/sections/ProgressAchievements.svelte';
	import ProgressOverview from '#lib/components/sections/ProgressOverview.svelte';
	import ProgressTime from '#lib/components/sections/ProgressTime.svelte';
	import ProgressTrack from '#lib/components/sections/ProgressTrack.svelte';
	import { getPaperLock } from '#lib/papers/lock.svelte.js';
	import { getProgress } from '#lib/progress/context.svelte.js';
	import { localDay } from '#lib/progress/activity.js';
	import { progressOverview } from '#lib/progress/overview.js';
	import { qualityMilestones } from '#lib/progress/quality.js';
	import type { PageProps } from './$types';
	import { onMount } from 'svelte';

	let { data }: PageProps = $props();
	const practice = getProgress();
	const paperLock = getPaperLock();
	const dates = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
	const overview = $derived(progressOverview(practice.progress, practice.now));
	const loading = $derived(!practice.progressReady);
	const offlineWithoutResults = $derived(practice.syncStatus === 'offline' && practice.activityStatus === 'unavailable');
	const showActivity = $derived(practice.syncStatus !== 'locked' && !paperLock.active);
	const reviewed = $derived(overview.quality.rated.length);
	const perfectSolutions = $derived(overview.quality.rated.filter(({ gems }) => gems === 3).length);
	const gems = $derived(overview.quality.gems);

	onMount(() => { void practice.refreshProgress(); });

	function paperHref(year: number, attempt: string) {
		return resolve('/curriculum/papers/sit/[year]', { year: String(year) }) + '?' + new URLSearchParams({ attempt });
	}
</script>

<svelte:head>
	<title>Progress · BIO</title>
	<meta name="description" content="See your BIO Round One topic coverage, practice time, achievements, streaks and timed-paper results." />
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
	{:else if offlineWithoutResults}
		<div class="unavailable" role="status">Progress is temporarily unavailable.</div>
	{:else}
		{#if practice.syncStatus === 'offline'}<p class="pending" role="status">Sync pending</p>{/if}
		<ProgressOverview {overview} {loading} />
		<div class="activity-grid">
			<ProgressAchievements achievements={overview.achievements} {loading} />
			<section class="activity" aria-labelledby="streaks-title">
				<h2 id="streaks-title">Streaks and XP</h2>
				<div class="streak-card"><PracticeActivity {loading} /></div>
			</section>
		</div>
	{/if}

	{#if showActivity && data.user}
		{#key data.user.id}
			<ProgressTime account={data.user.id} today={localDay(practice.now)} />
		{/key}
	{/if}

	{#if showActivity && !offlineWithoutResults}
		<section class="topics" aria-labelledby="topics-title">
			<div class="section-heading topics-heading">
				<h2 id="topics-title">By question</h2>
				<a href={resolve('/curriculum')}>Browse topics <ArrowRight size={15} aria-hidden="true" /></a>
			</div>
			<div class="tracks">
				{#each overview.tracks as track (track.number)}
					<ProgressTrack {track} {loading} />
				{/each}
			</div>
		</section>
		<section class="quality-card" id="quality-gems" aria-labelledby="quality-title">
			<h2 id="quality-title"><Gem size={18} aria-hidden="true" /> Quality Gems</h2>
			<div class="quality-value">
				{#if loading}
					<LoadingStatus label="Loading Quality Gems…" compact />
				{:else if gems}
					<p><strong>{gems}</strong> from {reviewed} {reviewed === 1 ? 'solution' : 'solutions'}</p>
				{:else}
					<p>No Quality Gems yet.</p>
				{/if}
			</div>
			<ul class="quality-milestones" role="list" aria-label="Quality Gem milestones" aria-busy={loading}>
				{#each qualityMilestones as milestone (milestone.id)}
					{@const earned = !loading && ('gems' in milestone ? gems >= milestone.gems : perfectSolutions >= milestone.perfectSolutions)}
					<li class:earned>
						<QualityGem artwork={milestone.id} size={74} loading="lazy" />
						<strong>{milestone.title}</strong>
						<small class="milestone-state">
							{#if earned}Earned
							{:else if !loading}<Lock size={12} aria-hidden="true" /> Locked{/if}
						</small>
						<small>
							{#if 'gems' in milestone}Earn {milestone.gems} {milestone.gems === 1 ? 'gem' : 'gems'}
							{:else}Score 3/3 on {milestone.perfectSolutions} {milestone.perfectSolutions === 1 ? 'solution' : 'solutions'}{/if}
						</small>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if practice.syncStatus !== 'locked'}
		<section class="papers" aria-labelledby="paper-results-title">
			<h2 id="paper-results-title">Timed papers</h2>
			{#await data.paperResults}
				<div class="paper-status"><LoadingStatus label="Loading timed papers…" compact /></div>
			{:then { papers, paperResultsUnavailable }}
				{#if papers.length}
					<ul>
						{#each papers as paper (paper.id)}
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
					<p class="paper-status">{paperResultsUnavailable ? 'Paper results are temporarily unavailable.' : 'No timed papers yet.'}</p>
				{/if}
			{/await}
		</section>
	{/if}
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
	.unavailable { display: grid; place-items: center; min-height: 16rem; background: var(--hero); color: var(--muted); border: 1px solid var(--line); border-radius: .9rem; font-size: .88rem; }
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
	.quality-card { max-width: 36rem; margin-top: clamp(1.4rem, 4vw, 2.25rem); padding: .9rem 1rem 1rem; border: 1px solid var(--line); border-radius: .72rem; background: var(--panel); scroll-margin-block-start: calc(var(--app-bar-height) + .75rem); }
	.quality-card h2 { display: flex; align-items: center; gap: .5rem; }
	.quality-card h2 :global(svg) { color: var(--link); }
	.quality-value { display: grid; align-items: center; min-block-size: 2.4rem; margin-top: .25rem; color: var(--muted); font-size: .9rem; }
	.quality-value strong { font-size: 1.2rem; color: var(--ink); font-variant-numeric: tabular-nums; }
	.quality-milestones { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); list-style: none; padding: .65rem 0 0; margin: 0; border-top: 1px solid var(--line); gap: .9rem .35rem; }
	.quality-milestones li { display: grid; justify-items: center; align-content: start; gap: .12rem; text-align: center; line-height: 1.3; }
	.quality-milestones li :global(img) { filter: grayscale(1); opacity: .28; max-width: 100%; }
	.quality-milestones .earned :global(img) { filter: none; opacity: 1; }
	.quality-milestones strong { font-size: .83rem; font-weight: 630; }
	.quality-milestones small { font-size: .73rem; color: var(--muted); }
	.milestone-state { display: flex; align-items: center; gap: .25rem; min-block-size: 1.3em; font-weight: 630; }
	.papers { max-width: 34rem; margin-top: clamp(1.4rem, 4vw, 2.25rem); }
	.papers h2 { margin-bottom: .65rem; }
	.papers ul { list-style: none; padding: 0; margin: 0; }
	.papers li { border-top: 1px solid var(--line); }
	.papers li a { display: flex; align-items: center; justify-content: space-between; gap: .75rem; min-height: 48px; padding: .43rem 0; color: inherit; text-decoration: none; }
	.papers li a:hover strong { text-decoration: underline; text-underline-offset: .18em; }
	.papers strong { font-size: .9rem; font-weight: 620; }
	.papers time { display: block; color: var(--muted); font-size: .8rem; }
	.score { white-space: nowrap; font: 560 1.46rem/1.2 var(--display); font-variant-numeric: tabular-nums; }
	.score small, .marking, .paper-status { color: var(--muted); line-height: 1.45; }
	.score small { font-family: inherit; font-size: .82rem; font-weight: 500; }
	.marking { font-size: .83rem; text-align: end; }
	.paper-status { min-block-size: 49px; display: flex; align-items: center; border-top: 1px solid var(--line); padding: .43rem 0; font-size: .9rem; }
	@media (max-width: 46rem) { .activity-grid, .tracks { grid-template-columns: minmax(0, 1fr); } }
	@media (max-width: 26rem) { .quality-milestones { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>
