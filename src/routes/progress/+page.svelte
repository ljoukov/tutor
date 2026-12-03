<script lang="ts">
	import { resolve } from '$app/paths';
	import { ChevronRight, CloudCheck, NotebookText } from '@lucide/svelte';
	import ProgressUnlock from '#lib/components/ProgressUnlock.svelte';
	import ProgressTrack from '#lib/components/sections/ProgressTrack.svelte';
	import { questions } from '#lib/curriculum/index.js';
	import { bioTracks, units } from '#lib/curriculum/units.js';
	import { getProgress } from '#lib/progress/context.svelte.js';
	import type { QuestionProgress } from '#lib/progress/model.js';

	const practice = getProgress();
	const unitsById = new Map(units.map((unit) => [unit.id, unit]));
	const formatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
	const statusCopy = {
		local: 'Saved on this device',
		locked: 'Saved on this device',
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
		exercises: entries.filter((entry) => entry.unit?.track === track.number).map(({ question, record }) => ({
			id: question.id,
			title: question.title,
			status: record?.solved ? 'Solved' as const : record ? 'In progress' as const : 'Untried' as const
		}))
	})));
	let recent = $derived(attempted.toSorted((first, second) => second.record.latest.recordedAt.localeCompare(first.record.latest.recordedAt)));
</script>

<svelte:head>
	<title>Progress · BIO Tutor</title>
	<meta name="description" content="Track your BIO Round One practice and see your latest Python submissions." />
</svelte:head>

<div class="page progress-page">
	<header class="page-heading">
		<h1>Progress</h1>
		<span class="sync" role="status">
			{#if practice.syncStatus === 'synced'}<CloudCheck size={16} aria-hidden="true" />{:else}<NotebookText size={16} aria-hidden="true" />{/if}
			{statusCopy[practice.syncStatus]}
		</span>
	</header>
	{#if practice.syncStatus === 'locked'}<ProgressUnlock />{/if}

	<section class="overview" aria-label="Practice totals">
		<dl>
			<div><dt>Solved</dt><dd>{solved}<span> / {questions.length}</span></dd></div>
			<div><dt>Attempted</dt><dd>{attempted.length}</dd></div>
			<div><dt>Submissions</dt><dd>{submissions}</dd></div>
		</dl>
	</section>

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
				<p>Your submitted exercises will appear here.</p>
				<a href={resolve('/')}>Find a problem</a>
			</div>
		{/if}
	</section>
</div>

<style>
	.progress-page { padding-block: clamp(1.75rem, 4vw, 3.75rem); }
	.page-heading { display: flex; flex-wrap: wrap; gap: 0.75rem 1.25rem; align-items: baseline; justify-content: space-between; margin-bottom: 1.3rem; }
	h1, h2 { margin: 0; line-height: 1; font-family: var(--display); font-weight: 500; }
	h1 { font-size: clamp(3.1rem, 7vw, 5.6rem); letter-spacing: -0.045em; }
	h2 { font-size: clamp(1.85rem, 3.6vw, 2.65rem); margin-bottom: 0.85rem; letter-spacing: -0.035em; }
	.sync { display: inline-flex; color: var(--muted); align-items: center; gap: 0.45rem; font-size: 0.88rem; }
	.overview { border-radius: 0.65rem; background: var(--forest); color: var(--paper); }
	dl { margin: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
	dl div { padding: clamp(0.9rem, 3vw, 2.1rem); }
	dl div + div { border-left: 1px solid color-mix(in srgb, var(--paper) 23%, transparent); }
	dt { font-size: clamp(0.75rem, 2vw, 0.95rem); }
	dd { margin: 0.5rem 0 0; line-height: 0.95; color: var(--lime); font: 500 clamp(2.2rem, 6vw, 4rem)/1 var(--display); }
	dd span { color: var(--paper); font-size: 0.55em; }
	.tracks, .recent { margin-top: clamp(2.2rem, 5vw, 3.7rem); }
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
	.recent li a:hover { background: var(--panel); }
	.exercise-title, .exercise-case { display: grid; gap: 0.18rem; }
	.exercise-title span, .exercise-case small, time { color: var(--muted); font-size: 0.85rem; }
	.exercise-case span { font-size: 0.88rem; font-weight: 650; }
	.exercise-case .solved { color: var(--leaf); }
	.empty { border: 1px dashed var(--line); border-radius: 0.65rem; padding: 1.2rem; display: flex; gap: 0.45rem 1.25rem; flex-wrap: wrap; align-items: baseline; justify-content: space-between; }
	.empty p { margin: 0; color: var(--muted); }
	.empty a { color: var(--forest); font-weight: 700; text-underline-offset: 0.22em; }
</style>
