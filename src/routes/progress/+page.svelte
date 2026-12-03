<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import History from '@lucide/svelte/icons/history';
	import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
	import PracticeActivity from '#lib/components/PracticeActivity.svelte';
	import ProgressTrack from '#lib/components/sections/ProgressTrack.svelte';
	import { codingDifficulty } from '#lib/curriculum/difficulty.js';
	import { chooseNextExercise } from '#lib/curriculum/next-exercise.js';
	import type { Track } from '#lib/curriculum/types.js';
	import { bioTracks } from '#lib/curriculum/units.js';
	import { getPaperLock } from '#lib/papers/lock.svelte.js';
	import { getProgress } from '#lib/progress/context.svelte.js';
	import { summarizeSkills } from '#lib/progress/skill-progress.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const practice = getProgress();
	const paperLock = getPaperLock();
	const dates = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
	let selectedTrack = $state<Track>(1);

	const skills = $derived(summarizeSkills(practice.progress, practice.now));
	const next = $derived(chooseNextExercise(practice.progress, practice.recommendation, undefined, practice.now));
	const nextUp = $derived(paperLock.active
		? {
			title: `${paperLock.active.year} paper`,
			label: 'Resume sitting',
			href: paperHref(paperLock.active.year, paperLock.active.id)
		}
		: next
			? { title: next.question.title, difficulty: codingDifficulty(next.question.id), label: 'Open problem', href: next.href }
			: { title: 'Problem bank', label: 'Find a problem', href: resolve('/curriculum') + '#exercises' });

	function paperHref(year: number, attempt: string) {
		return resolve('/curriculum/papers/sit/[year]', { year: String(year) }) + '?' + new URLSearchParams({ attempt });
	}
</script>

<svelte:head>
	<title>Progress · BIO</title>
	<meta name="description" content="See your BIO Round One skills, next practice and timed-paper results." />
</svelte:head>

<div class="page progress-page">
	<header class="page-heading">
		<h1>Progress</h1>
		<a class="history" href={resolve('/progress/history')}><History size={17} aria-hidden="true" /> Exercise history</a>
	</header>

	{#if practice.syncStatus === 'locked'}
		<a class="resume" data-sveltekit-reload data-sveltekit-preload-data="false" href={resolve('/welcome') + '?returnTo=%2Fprogress'}>Continue with Google</a>
	{:else}
		<section class="next" aria-labelledby="next-title">
			<div>
				<p>Next up</p>
				<div class="next-title"><h2 id="next-title">{nextUp.title}</h2><DifficultyLabel difficulty={nextUp.difficulty} /></div>
			</div>
			<a class="button open" href={nextUp.href}>{nextUp.label} <ArrowRight size={16} aria-hidden="true" /></a>
		</section>
	{/if}
	{#if practice.syncStatus === 'offline'}<p class="pending" role="status">Sync pending</p>{/if}

	{#if practice.syncStatus !== 'locked' && !paperLock.active}
		<section class="practice-by-question" aria-label="Practice by question type">
			<div class="track-picker" role="group" aria-label="BIO question type">
				{#each bioTracks as track (track.number)}
					<button type="button" aria-controls={'progress-track-' + track.number}
						aria-pressed={selectedTrack === track.number} onclick={() => selectedTrack = track.number}>Q{track.number}</button>
				{/each}
			</div>
			<div class="tracks">
				{#each bioTracks as track (track.number)}
					<div class="track-panel" class:current={selectedTrack === track.number}>
						<ProgressTrack number={track.number} title={track.title} skills={skills.filter((skill) => skill.track === track.number)} />
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<div class="secondary">
		<section class="papers" aria-labelledby="paper-results-title">
			<div class="section-heading">
				<h2 id="paper-results-title">Timed papers</h2>
				<a href={resolve('/curriculum/papers')}>Paper archive <ArrowRight size={15} aria-hidden="true" /></a>
			</div>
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
				<p class="empty">{data.paperResultsUnavailable ? 'Paper results are temporarily unavailable.' : 'Completed sittings appear here.'}</p>
			{/if}
		</section>

		<section class="activity" aria-labelledby="streaks-title">
			<h2 id="streaks-title">Streaks and XP</h2>
			<PracticeActivity />
		</section>
	</div>

	<details class="privacy" id="activity-privacy" open={page.url.hash === '#activity-privacy'}>
		<summary>Activity privacy</summary>
		<p>The two BIO supervisors can see your name, email, practice time, edit counts, test and submission results, Ask usage, and time away from BIO. Quiet time on a page is an estimate. A switch might mean checking a paper or taking a break. You can add a reason or skip it.</p>
		<p>Your saved Ask conversations help with follow-up replies and exercise recommendations. Supervisors see when and where you used Ask in BIO. Reports exclude chat text, typed code and browsing destinations.</p>
	</details>
</div>

<style>
	.progress-page { max-width: 77rem; padding-block: clamp(1.7rem, 4vw, 3.15rem) 3rem; }
	.page-heading, .section-heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: .3rem 1rem; }
	.page-heading { margin-bottom: clamp(.9rem, 2vw, 1.45rem); }
	.history, .section-heading a, .resume { display: inline-flex; min-height: 44px; align-items: center; gap: .43rem; color: var(--link); text-decoration: none; font-size: .89rem; font-weight: 590; }
	a:hover { text-decoration: underline; text-underline-offset: .18em; }
	.next { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .8rem 1.35rem; padding: clamp(1rem, 2.6vw, 1.5rem); border: 1px solid var(--hero-line); border-radius: .57rem; background: var(--hero); }
	.next p { color: var(--hero-muted); margin: 0 0 .28rem; font-size: .88rem; }
	.next-title { display: flex; flex-wrap: wrap; align-items: baseline; gap: .15rem .75rem; }
	.next h2 { font-size: clamp(1.43rem, 1.1rem + 1.25vw, 2rem); overflow-wrap: anywhere; }
	.open { flex: none; min-height: 44px; gap: .5rem; color: var(--on-accent); background: var(--accent); border-color: transparent; }
	.open:hover { color: var(--on-accent); background: var(--accent-hover); border-color: transparent; text-decoration: none; }
	.pending { color: var(--muted); font-size: .83rem; margin-top: .4rem; }
	.practice-by-question { margin-top: clamp(1.45rem, 4vw, 2.5rem); }
	.tracks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(1rem, 2.6vw, 2rem); }
	.track-picker { display: none; }
	.secondary { margin-top: clamp(1.5rem, 4vw, 2.55rem); display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.3rem clamp(1rem, 3vw, 2rem); }
	.papers, .activity { padding: .9rem 1rem 1rem; background: var(--panel); border: 1px solid var(--line); border-radius: .6rem; }
	.activity h2 { margin: .28rem 0 .75rem; }
	.secondary h2 { font-size: 1.45rem; }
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
	@media (max-width: 56rem) {
		.tracks { grid-template-columns: minmax(0, 1fr); }
		.track-panel:not(.current) { display: none; }
		.track-picker { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); padding: .2rem; gap: .2rem; margin-bottom: .85rem; background: var(--soft); border-radius: .55rem; }
		.track-picker button { min-height: 44px; border: 1px solid transparent; border-radius: .36rem; background: transparent; color: var(--muted); font-size: .9rem; font-weight: 650; }
		.track-picker button:hover { color: var(--ink); }
		.track-picker button[aria-pressed='true'] { background: var(--panel); color: var(--ink); border-color: var(--line); }
	}
	@media (max-width: 49rem) { .secondary { grid-template-columns: minmax(0, 1fr); } }
</style>
