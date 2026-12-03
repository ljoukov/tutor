<script lang="ts">
	import { resolve } from '$app/paths';
	import Check from '@lucide/svelte/icons/check';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
	import { codingDifficulty } from '#lib/curriculum/difficulty.js';
	import { chooseExerciseForSkill } from '#lib/curriculum/next-exercise.js';
	import type { Track } from '#lib/curriculum/types.js';
	import { getProgress } from '#lib/progress/context.svelte.js';
	import type { SkillSummary } from '#lib/progress/skill-progress.js';

	let { number, title, skills }: { number: Track; title: string; skills: SkillSummary[] } = $props();
	const practice = getProgress();
	const titleId = $props.id();
	const practised = $derived(skills.filter(({ status }) => status !== 'unseen').length);
	const topics = $derived(skills.map((skill) => ({
		skill,
		problem: chooseExerciseForSkill(skill.id, practice.progress, practice.now)
	})));
</script>

<section class="track" id={'progress-track-' + number} data-track={number} aria-labelledby={titleId}>
	<header>
		<h2 id={titleId}><span>Q{number}</span>{' '}{title}</h2>
		<p>{practised} of {skills.length} topics practised</p>
	</header>
	<ul>
		{#each topics as { skill, problem } (skill.id)}
			<li>
				<a href={problem?.href ?? resolve('/curriculum') + '?topic=' + encodeURIComponent(skill.id)}>
					<div class="topic">
						<span class="topic-name">{skill.title}</span>
						<div class="problem-title">
							<strong>{problem?.question.title ?? 'Browse problems'}</strong>
							{#if problem}<DifficultyLabel difficulty={codingDifficulty(problem.question.id)} />{/if}
						</div>
						{#if skill.status === 'independent'}
							<span class="independent"><Check size={13} aria-hidden="true" /> Solved independently</span>
						{/if}
					</div>
					<ChevronRight class="disclosure" size={17} aria-hidden="true" />
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.track { min-width: 0; border: 1px solid var(--line); border-top: 2px solid var(--track-ink); border-radius: .55rem; background: var(--panel); }
	.track[data-track='1'] { --track-ink: var(--blue); }
	.track[data-track='2'] { --track-ink: var(--sage); }
	.track[data-track='3'] { --track-ink: var(--amber); }
	header { padding: .9rem 1rem .75rem; }
	h2 { display: flex; align-items: baseline; gap: .5rem; font-family: inherit; font-size: 1.04rem; font-weight: 650; line-height: 1.33; letter-spacing: -.012em; }
	h2 span { color: var(--track-ink); font: 550 .82rem/1.3 var(--mono); }
	header p { margin-top: .3rem; color: var(--muted); font-size: .82rem; }
	ul { list-style: none; padding: 0; margin: 0; }
	li { border-block-start: 1px solid var(--line); }
	a { display: flex; align-items: center; justify-content: space-between; gap: .55rem; min-height: 58px; padding: .58rem 1rem; color: inherit; text-decoration: none; }
	li:last-child a { border-radius: 0 0 .48rem .48rem; }
	a:hover, a:focus-visible { background: var(--hover); }
	a:focus-visible { outline-offset: -3px; }
	a:hover strong { text-decoration: underline; text-underline-offset: .16em; }
	.topic { min-width: 0; display: grid; gap: .12rem; overflow-wrap: anywhere; }
	.topic-name { color: var(--muted); font-size: .79rem; line-height: 1.3; }
	.problem-title { display: flex; flex-wrap: wrap; align-items: baseline; gap: .18rem .55rem; }
	strong { font-size: .94rem; font-weight: 650; line-height: 1.35; }
	a :global(.disclosure) { color: var(--link); flex: none; }
	.independent { display: flex; align-items: center; gap: .27rem; margin-top: .14rem; color: var(--sage); font-size: .75rem; }
</style>
