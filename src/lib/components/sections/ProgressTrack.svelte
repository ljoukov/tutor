<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
	import { codingDifficulty } from '#lib/curriculum/difficulty.js';
	import { curriculumBankHref } from '#lib/curriculum/navigation.js';
	import { chooseUnsolvedExerciseForSkill, unsolvedCodingForTopic } from '#lib/curriculum/topic-practice.js';
	import type { Track } from '#lib/curriculum/types.js';
	import { getProgress } from '#lib/progress/context.svelte.js';
	import type { SkillSummary } from '#lib/progress/skill-progress.js';

	let { number, title, skills }: { number: Track; title: string; skills: SkillSummary[] } = $props();
	const practice = getProgress();
	const titleId = $props.id();
	const independent = $derived(skills.filter(({ status }) => status === 'independent').length);
	const topics = $derived(skills.map((skill) => ({
		skill,
		problem: practice.progressReady ? chooseUnsolvedExerciseForSkill(skill.id, practice.progress, practice.now) : undefined,
		available: !practice.progressReady || unsolvedCodingForTopic(skill.id, practice.progress).length > 0
	})));
</script>

<section class="track" id={'progress-track-' + number} data-track={number} aria-labelledby={titleId}>
	<header>
		<h2 id={titleId}><span>Q{number}</span>{' '}{title}</h2>
		{#if practice.progressReady}<p>{independent} of {skills.length} topics solved independently</p>{/if}
	</header>
	<ul>
		{#each topics as { skill, problem, available } (skill.id)}
			<li>
				<header class="topic">
					<h3>{skill.title}</h3>
					{#if skill.status === 'independent'}
						<span class="evidence independent"><Check size={13} aria-hidden="true" /> Solved independently</span>
					{:else if skill.status !== 'unseen'}
						<span class="evidence">{skill.status === 'ready' ? 'Practised' : 'Attempted'}</span>
					{/if}
				</header>
				{#if problem}
					<a class="recommended" href={problem.href}>
						<span>{problem.question.title}</span>
						<DifficultyLabel difficulty={codingDifficulty(problem.question.id)} />
						<ChevronRight size={16} aria-hidden="true" />
					</a>
				{/if}
				<a class="browse" href={curriculumBankHref({ skill: skill.id, status: available ? 'unsolved' : 'solved' })}
					aria-label={(available ? 'More problems for ' : 'Solved problems for ') + skill.title}>
					{available ? 'More problems' : 'Review solved problems'} <ChevronRight size={14} aria-hidden="true" />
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
	.track > header { padding: .9rem 1rem .76rem; }
	h2 { display: flex; align-items: baseline; gap: .5rem; font-family: inherit; font-size: 1.04rem; font-weight: 650; line-height: 1.33; letter-spacing: -.012em; }
	h2 span { color: var(--track-ink); font: 550 .82rem/1.3 var(--mono); }
	header p { margin-top: .3rem; color: var(--muted); font-size: .82rem; }
	ul { list-style: none; padding: 0; margin: 0; }
	li { border-block-start: 1px solid var(--line); padding: .5rem 1rem .12rem; }
	.topic { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: .2rem .6rem; }
	h3 { font-family: inherit; font-size: .94rem; font-weight: 660; line-height: 1.35; letter-spacing: 0; }
	a { display: flex; align-items: center; gap: .35rem; min-height: 38px; text-decoration: none; }
	a:hover, a:focus-visible { color: var(--link); }
	a:hover span:first-child, .browse:hover { text-decoration: underline; text-underline-offset: .16em; }
	a :global(svg) { flex: none; }
	.recommended { color: var(--ink); gap: .22rem .55rem; flex-wrap: wrap; font-size: .89rem; }
	.recommended span:first-child { overflow-wrap: anywhere; }
	.recommended :global(svg) { margin-left: auto; color: var(--link); }
	.browse { color: var(--link); width: fit-content; font-size: .82rem; font-weight: 620; }
	.evidence { color: var(--muted); display: inline-flex; align-items: center; gap: .27rem; font-size: .75rem; }
	.independent { color: var(--sage); }
	@media (max-width: 40rem), (any-pointer: coarse) { a { min-height: 44px; } }
</style>
