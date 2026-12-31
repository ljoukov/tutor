<script lang="ts">
	import { writtenPractice } from '#lib/progress/written.svelte.js';
	import { resolve } from '$app/paths';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Gem from '@lucide/svelte/icons/gem';
	import TrophyIcon from '@lucide/svelte/icons/trophy';
	import Chart from '@lucide/svelte/icons/chart-no-axes-combined';
	import { trophyCase } from '#lib/progress/trophies.js';
	import RatingHistory from '#lib/components/sections/RatingHistory.svelte';
	import History from '@lucide/svelte/icons/history';
	import Lock from '@lucide/svelte/icons/lock';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import QualityGem from '#lib/components/QualityGem.svelte';
	import PracticeActivity from '#lib/components/PracticeActivity.svelte';
	import ProgressAchievements from '#lib/components/sections/ProgressAchievements.svelte';
	import SolveMilestones from '#lib/components/sections/SolveMilestones.svelte';
	import { solveMilestones } from '#lib/progress/solve-milestones.js';
	import ProgressOverview from '#lib/components/sections/ProgressOverview.svelte';
	import ProgressTime from '#lib/components/sections/ProgressTime.svelte';
	import ProgressPapers from '#lib/components/sections/ProgressPapers.svelte';
	import WrittenProgress from '#lib/components/sections/WrittenProgress.svelte';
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
	let question = $state(1);
	let expanded = $state<string[]>([]);
	const results = writtenPractice(() => data.writtenResults, () => data.user?.id);
	export const snapshot = {
		capture: () => ({ question, expanded: [...expanded] }),
		restore: (state: {question: number; expanded: string[]}) => {
			question = state.question;
			expanded = state.expanded;
		}
	};
	const overview = $derived(progressOverview(practice.progress, practice.now, paperLock.openedYears, results.rows));
	const loading = $derived(!practice.progressReady);
	const trophies = $derived(trophyCase(practice.progress, overview));
	const milestones = $derived(solveMilestones(practice.progress));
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
	{#if showActivity && !offlineWithoutResults}
		<nav class="shortcuts" aria-label="Progress sections">
			<a href="#rating-history"><Chart size={17} aria-hidden="true" /> Problem ratings</a>
			<a href="#trophies"><TrophyIcon size={17} aria-hidden="true" /> Trophies</a>
			<a href="#quality-gems"><Gem size={16} aria-hidden="true" /> Gems</a>
		</nav>
	{/if}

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
		<section class="topics" aria-labelledby="topics-title">
			<div class="section-heading topics-heading">
				<h2 id="topics-title">By question</h2>
				<a href={resolve('/curriculum')}>Browse topics <ArrowRight size={15} aria-hidden="true" /></a>
			</div>
			<div class="choices" role="group" aria-label="Choose a question" aria-busy={loading}>
				{#each overview.tracks as track (track.number)}
					{@const description = 'question-progress-' + track.number}
					<button type="button" data-track={track.number} aria-pressed={question === track.number}
						aria-label={'Q' + track.number} aria-describedby={description} onclick={() => question = track.number}>
						<strong>Q{track.number}</strong>
						<span id={description} hidden>
							{track.title}. {loading ? 'Loading progress…' : `${track.covered} of ${track.skills.length} topics practised`}
						</span>
						<span class="count" class:loading aria-hidden="true">
							<b>{track.covered}</b> of {track.skills.length} topics <span>practised</span>
						</span>
						<span class="rail" class:loading aria-hidden="true">
							{#each track.skills as _, index}
								<span class:filled={!loading && index < track.covered} style:--index={index}></span>
							{/each}
						</span>
					</button>
				{/each}
			</div>
			{#key question}
				<ProgressTrack bind:expanded track={overview.tracks[question - 1]} {loading} />
			{/key}
		</section>
		{#key data.user?.id}
			<RatingHistory progress={practice.progress} {loading} />
			<ProgressAchievements {trophies} {loading} />
			<SolveMilestones groups={milestones} {loading} />
			<WrittenProgress results={data.writtenResults} />
			<ProgressPapers results={data.paperResults} />
		{/key}
	{/if}

	{#if showActivity && data.user}
		{#key data.user.id}
			<ProgressTime account={data.user.id} today={localDay(practice.now)} />
		{/key}
	{/if}

	{#if showActivity && !offlineWithoutResults}
		<div class="activity-grid">
			<section class="activity" aria-labelledby="streaks-title">
				<h2 id="streaks-title">Streaks and XP</h2>
				<div class="streak-card"><PracticeActivity {loading} /></div>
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
		</div>
	{/if}

</div>

<style>
	.progress-page { max-width: 68rem; padding-block: 2.65rem 3rem; }
	.page-heading, .section-heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: .3rem 1rem; }
	.shortcuts { display:flex; column-gap:clamp(.8rem,3vw,1.65rem); flex-wrap:wrap; margin-bottom:.8rem; }
	.shortcuts a { display:inline-flex; gap:.36rem; align-items:center; min-height:44px; color:var(--link); font-weight:590; font-size:.91rem; text-decoration:none; }
	@media(max-width:28rem) {
		.shortcuts a { font-size:.82rem; gap:.22rem; }
		.shortcuts { justify-content:space-between; column-gap:.3rem; }
	}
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
	.choices { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:clamp(.2rem, 1vw, .75rem); border-bottom:1px solid var(--line); }
	.choices button {
		--tone:var(--blue);
		display:grid; grid-template-columns:auto 1fr; align-items:baseline; gap:.65rem .3rem;
		border:0; border-bottom:3px solid transparent; border-radius:.48rem .48rem 0 0;
		padding:.85rem clamp(.4rem, 1.6vw, 1.1rem) 1rem; background:none; color:var(--tone);
	}
	.choices button[data-track="2"] { --tone:var(--sage); }
	.choices button[data-track="3"] { --tone:var(--amber); }
	.choices button:hover { background:var(--hover); }
	.choices button[aria-pressed=true] { border-color:var(--tone); background:color-mix(in srgb, var(--tone) 9%, var(--paper)); }
	.choices strong { font:600 1.05rem/1.2 var(--mono); }
	.count { color:var(--muted); font-size:.91rem; line-height:1.3; font-variant-numeric:tabular-nums; text-align:end; }
	.count b { color:var(--ink); font-weight:650; }
	.count.loading { color:transparent; background:var(--line); clip-path:inset(calc(50% - .4em) 0 calc(50% - .4em) 55% round .15rem); }
	.count.loading b { color:transparent; }
	.rail { grid-column:1/-1; display:flex; gap:clamp(2px, .32vw, 4px); height:.78rem; }
	.rail > span { flex:1; border-radius:.2rem; background:color-mix(in srgb, var(--tone) 14%, var(--progress-track)); }
	.rail.loading { background:var(--line); border-radius:.2rem; }
	.rail.loading > span { visibility:hidden; }
	.rail .filled { background:var(--tone); box-shadow:inset 0 1px #fff4, inset 0 -1px #0002; }
	@media (prefers-reduced-motion:no-preference) {
		.rail .filled { transform-origin:left; animation:fill .32s cubic-bezier(.2,.8,.25,1) calc(32ms * var(--index)) backwards; }
		@keyframes fill { from { transform:scaleX(0); opacity:.4; } }
	}
	@media (max-width:46rem) {
		.choices button { grid-template-columns:1fr; gap:.38rem; padding:.65rem .3rem .78rem; }
		.count { text-align:center; font-size:.82rem; }
		.count.loading { clip-path:inset(calc(50% - .4em) 10% round .15rem); }
		.rail { height:.68rem; }
		.rail > span { border-radius:.12rem; }
	}
	@media (max-width:35rem) {
		.count { font-size:clamp(.75rem, 3.4vw, .85rem); }
		.count span { display:block; }
	}
	.activity-grid {
		margin-top: clamp(1.4rem, 4vw, 2.25rem);
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.32fr);
		align-items: start;
		gap: 1.35rem clamp(1rem, 2.2vw, 1.65rem);
	}
	.activity { min-width: 0; }
	.activity h2 { margin-bottom: .55rem; }
	.streak-card { padding: .9rem 1rem 1rem; background: var(--panel); border: 1px solid var(--line); border-radius: .72rem; }
	.quality-card { max-width: 36rem; padding: .9rem 1rem 1rem; border: 1px solid var(--line); border-radius: .72rem; background: var(--panel); scroll-margin-block-start: calc(var(--app-bar-height) + .75rem); }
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
	@media (max-width: 46rem) { .activity-grid { grid-template-columns: minmax(0, 1fr); } }
	@media (max-width: 26rem) { .quality-milestones { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>
