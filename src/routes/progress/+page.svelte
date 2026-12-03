<script lang="ts">
	import { resolve } from '$app/paths';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import CloudCheck from '@lucide/svelte/icons/cloud-check';
	import NotebookText from '@lucide/svelte/icons/notebook-text';
	import PracticeActivity from '#lib/components/PracticeActivity.svelte';
	import ProgressTrack from '#lib/components/sections/ProgressTrack.svelte';
	import { questions, questionTrack } from '#lib/curriculum/index.js';
	import { bioTracks, units } from '#lib/curriculum/units.js';
	import { getProgress } from '#lib/progress/context.svelte.js';
	import type { QuestionProgress } from '#lib/progress/model.js';

	const practice = getProgress();
	const unitsById = new Map(units.map((unit) => [unit.id, unit]));
	const formatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
	const statusCopy = {
		local: 'Saved on this device',
		locked: 'Session expired',
		synced: 'Progress synced',
		offline: 'Sync pending'
	} as const;

	let entries = $derived(questions.map((question) => ({
		question,
		unit: unitsById.get(question.unitId),
		record: practice.progress[question.id] as QuestionProgress | undefined
	})));
	let attempted = $derived(entries.flatMap((entry) => entry.record ? [{ ...entry, record: entry.record }] : []));
	let solved = $derived(attempted.filter((entry) => entry.record.solved).length);
	let submissions = $derived(attempted.reduce((count, entry) => count + entry.record.attempts, 0));
	let tracks = $derived(bioTracks.map((track) => ({
		...track,
		exercises: entries.filter((entry) => questionTrack(entry.question) === track.number).map(({ question, record }) => ({
			id: question.id,
			title: question.title,
			status: record?.solved ? 'Solved' as const : record ? 'In progress' as const : 'Untried' as const
		}))
	})));
	let recent = $derived(attempted.toSorted((first, second) => second.record.latest.recordedAt.localeCompare(first.record.latest.recordedAt)));
</script>

<svelte:head>
	<title>Progress · BIO</title>
	<meta name="description" content="Track your BIO Round One practice and see your latest Python submissions." />
</svelte:head>

<div class="page progress-page">
	<header class="page-heading">
		<h1>Progress</h1>
		{#if practice.syncStatus === 'locked'}
			<a class="sync sign-in" data-sveltekit-reload data-sveltekit-preload-data="false" href="/welcome?returnTo=%2Fprogress">Continue with Google</a>
		{:else}
			<span class="sync" role="status">
				{#if practice.syncStatus === 'synced'}<CloudCheck size={16} aria-hidden="true" />{:else}<NotebookText size={16} aria-hidden="true" />{/if}
				{statusCopy[practice.syncStatus]}
			</span>
		{/if}
	</header>

	<div class="overview">
		<PracticeActivity totals={{ solved, available: questions.length, attempted: attempted.length, submissions }} />
	</div>

	<section class="tracks" aria-labelledby="tracks-title">
		<h2 id="tracks-title">By question type</h2>
		{#each tracks as track (track.number)}
			<ProgressTrack number={track.number} title={track.title} exercises={track.exercises} />
		{/each}
	</section>

	<section class="recent" aria-labelledby="recent-title">
		<h2 id="recent-title">Recent practice</h2>
		{#if recent.length}
			<ul>
				{#each recent as { question, unit, record } (question.id)}
					<li>
						<a href={resolve('/practice/[id]', { id: question.id })}>
							<div class="exercise-title">
								<span>{unit?.title ?? question.skill}</span>
								<strong>{question.title}</strong>
							</div>
							<div class="exercise-case">
								<span class:solved={record.solved}>{record.solved ? 'Solved' : 'In progress'}</span>
								<small>{record.best.passedCases}/{record.best.totalCases} best</small>
							</div>
							<time datetime={record.latest.recordedAt}>{formatter.format(new Date(record.latest.recordedAt))}</time>
							<ChevronRight size={18} aria-hidden="true" />
						</a>
					</li>
				{/each}
			</ul>
		{:else}
			<div class="empty">
				<p>No submissions yet.</p>
				<a href={resolve('/')}>Find a problem</a>
			</div>
		{/if}
	</section>
	<section class="privacy" id="activity-privacy" aria-labelledby="activity-title">
		<h2 id="activity-title">Activity privacy</h2>
		<p>The two BIO supervisors can see your name, email, practice time, edit counts, test and submission results, Ask usage, and time away from BIO. Quiet time on a page is an estimate. A switch might mean checking a paper or taking a break. You can add a reason or skip it.</p>
		<p>Your saved Ask conversations help with follow-up replies and exercise recommendations. Supervisors see when and where you used Ask in BIO. Reports exclude chat text, typed code and browsing destinations.</p>
	</section>
</div>

<style>
  .privacy { max-width:68ch; margin-block:2.5rem 1rem; scroll-margin-top:6rem; border-top:1px solid var(--line); padding-top:1.35rem; }
  .privacy p { line-height:1.5; font-size:.9rem; color:var(--muted); margin:.55rem 0; }
	.progress-page { padding-block: clamp(1.75rem, 4vw, 3.75rem); }
	.page-heading { display: flex; flex-wrap: wrap; gap: 0.75rem 1.25rem; align-items: baseline; justify-content: space-between; margin-bottom: 1.3rem; }
	h2 { margin-bottom: 0.85rem; }
	.sync { display: inline-flex; color: var(--muted); align-items: center; gap: 0.45rem; font-size: 0.88rem; }
	.sign-in { min-height: 44px; color: var(--link); text-underline-offset: .2em; }
	.overview { padding: clamp(1rem, 2.4vw, 1.8rem); border: 1px solid var(--hero-line); border-radius: 0.65rem; background: var(--hero); color: var(--hero-ink); }
	.tracks, .recent { margin-top: clamp(1.8rem, 4vw, 2.8rem); }
	.tracks { border-bottom: 1px solid var(--line); }
	.recent ul { list-style: none; padding: 0; margin: 0; border-bottom: 1px solid var(--line); }
	.recent li a {
		display: grid;
		grid-template-columns: minmax(8rem, 1fr) minmax(5.5rem, 0.25fr) auto auto;
		align-items: center;
		gap: clamp(0.5rem, 2vw, 1.3rem);
		border-top: 1px solid var(--line);
		padding: 0.8rem 0.25rem;
		color: inherit;
		text-decoration: none;
	}
	.recent li a:hover { background: var(--hover); }
	.exercise-title, .exercise-case { display: grid; gap: 0.18rem; }
	.exercise-title span, .exercise-case small, time { color: var(--muted); font-size: 0.85rem; }
	.exercise-case span { font-size: 0.88rem; font-weight: 650; }
	.exercise-case .solved { color: var(--sage); }
	.empty { border: 1px dashed var(--line); border-radius: 0.65rem; padding: 1.2rem; display: flex; gap: 0.45rem 1.25rem; flex-wrap: wrap; align-items: baseline; justify-content: space-between; }
	.empty p { margin: 0; color: var(--muted); }
	.empty a { color: var(--link); font-weight: 700; text-underline-offset: 0.22em; }
	@media (max-width: 690px) {
		.recent li a { grid-template-columns: minmax(0, 1fr) auto auto; }
		.recent time { display: none; }
	}
</style>
