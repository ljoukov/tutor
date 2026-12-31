<script lang="ts">
	import { writtenPractice } from '#lib/progress/written.svelte.js';
	import { resolve } from '$app/paths';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Chart from '@lucide/svelte/icons/chart-no-axes-combined';
	import { trophyCase } from '#lib/progress/trophies.js';
	import RatingHistory from '#lib/components/sections/RatingHistory.svelte';
	import History from '@lucide/svelte/icons/history';
	import PracticeActivity from '#lib/components/PracticeActivity.svelte';
	import ProgressAchievements from '#lib/components/sections/ProgressAchievements.svelte';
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
	const trophies = $derived(trophyCase(practice.progress, overview, results.rows));
	const milestones = $derived(solveMilestones(practice.progress));
	const offlineWithoutResults = $derived(practice.syncStatus === 'offline' && practice.activityStatus === 'unavailable');
	const showActivity = $derived(practice.syncStatus !== 'locked' && !paperLock.active);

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
		<PracticeActivity {loading} />
		{#key data.user?.id}
			<ProgressAchievements {trophies} {milestones} quality={overview.quality} {loading} />
		{/key}
		<ProgressOverview {overview} {loading} />
		<section class="topics" aria-labelledby="topics-title">
			<div class="section-heading topics-heading">
				<h2 id="topics-title">By question</h2>
				<div class="links">
					<a href="#rating-history"><Chart size={16} aria-hidden="true" /> Ratings</a>
					<a href={resolve('/curriculum')}>Browse topics <ArrowRight size={15} aria-hidden="true" /></a>
				</div>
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
			<WrittenProgress results={data.writtenResults} />
			<ProgressPapers results={data.paperResults} />
		{/key}
	{/if}

	{#if showActivity && data.user}
		{#key data.user.id}
			<ProgressTime account={data.user.id} today={localDay(practice.now)} />
		{/key}
	{/if}

</div>

<style>
	.progress-page { max-width: 68rem; padding-block: 2.65rem 3rem; }
	.page-heading, .section-heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: .3rem 1rem; }
	.page-heading { margin-bottom:1rem; }
	.links { display:flex; gap:1.2rem; }
	@media(max-width:33rem) {
		.links { gap:.7rem; }
		.links a { font-size:.8rem; }
		.links a :global(svg) { display:none; }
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
</style>
