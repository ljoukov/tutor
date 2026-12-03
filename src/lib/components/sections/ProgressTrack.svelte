<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Circle from '@lucide/svelte/icons/circle';
	import CircleDot from '@lucide/svelte/icons/circle-dot';
	import type { SkillSummary } from '#lib/progress/skill-progress.js';

	let { number, title, skills }: { number: number; title: string; skills: SkillSummary[] } = $props();
	const labels = {
		unseen: 'First check',
		practising: 'Practising',
		ready: 'Ready for a check',
		independent: 'Solved independently'
	} as const;
</script>

<section class="track" data-track={number} aria-labelledby={'progress-track-' + number}>
	<h2 id={'progress-track-' + number}><span>Q{number}</span>{' '}{title}</h2>
	<ul>
		{#each skills as skill (skill.id)}
			<li>
				<strong>{skill.title}</strong>
				<span class="status" data-status={skill.status}>
					{#if skill.status === 'independent'}
						<Check size={14} strokeWidth={2.2} aria-hidden="true" />
					{:else if skill.status === 'unseen'}
						<Circle size={11} aria-hidden="true" />
					{:else}
						<CircleDot size={13} aria-hidden="true" />
					{/if}
					{labels[skill.status]}
				</span>
			</li>
		{/each}
	</ul>
</section>

<style>
	.track { min-width: 0; border-block-start: 2px solid var(--track-ink); }
	.track[data-track='1'] { --track-ink: var(--blue); }
	.track[data-track='2'] { --track-ink: var(--sage); }
	.track[data-track='3'] { --track-ink: var(--amber); }
	h2 { display: flex; align-items: baseline; gap: .56rem; margin: .82rem 0 .7rem; font-family: inherit; font-size: 1.05rem; font-weight: 650; line-height: 1.36; letter-spacing: -.01em; }
	h2 span { color: var(--track-ink); font: 550 .82rem/1.3 var(--mono); }
	ul { list-style: none; padding: 0; margin: 0; }
	li { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: .25rem .55rem; padding: .7rem 0; border-block-start: 1px solid var(--line); font-size: .91rem; }
	li:last-child { border-block-end: 1px solid var(--line); }
	strong { font-weight: 580; }
	.status { display: inline-flex; gap: .33rem; align-items: center; color: var(--muted); font-size: .8rem; white-space: nowrap; }
	.status :global(svg) { flex: none; }
	.status[data-status='practising'] :global(svg) { color: var(--blue); }
	.status[data-status='ready'] { color: var(--amber); }
	.status[data-status='independent'] { color: var(--sage); font-weight: 580; }
	@media (max-width: 48rem) {
		li { padding: .56rem 0; }
		h2 { margin-top: .72rem; }
	}
</style>
