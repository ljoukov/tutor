<script lang="ts">
	import { paperPartHref, type PaperQuestionLinks } from '#lib/papers/navigation.js';

	let { year, question, current, archive = false }: {
		year: number; question: PaperQuestionLinks; current?: string; archive?: boolean;
	} = $props();
</script>

<div class="parts" class:archive>
	{#if !archive}<span>Q{question.number}</span>{/if}
	{#each question.parts as { part, marks } (part)}
		{@const label = `${year} Q${question.number}(${part})`}
		<a href={paperPartHref(year, question.number, part)}
			aria-label={`Open ${label}`} aria-current={part === current ? 'page' : undefined}
			title={`${label} · ${question.title} · ${part === 'a' ? 'Code' : 'Written'} · ${marks} ${marks === 1 ? 'mark' : 'marks'}`}>
			{archive && part === 'a' ? '(a) Code' : `(${part})`}
		</a>
	{/each}
</div>

<style>
	.parts { display: inline-flex; align-items: center; font-size: .89rem; line-height: 1.2; white-space: nowrap; }
	span { font-weight: 650; margin-inline-end: .32rem; }
	a {
		display: inline-flex; justify-content: center; align-items: center;
		min-height: 34px; min-width: 34px; padding-inline: .28rem;
		color: var(--part-link, var(--link)); border-radius: .32rem; font-weight: 620;
		text-underline-offset: .2em; text-decoration: none;
	}
	.archive { flex-wrap: wrap; }
	.archive a:first-child { padding-inline-start: 0; margin-inline-end: .35rem; }
	a:hover { background: var(--part-hover, var(--hover)); text-decoration: underline; }
	a[aria-current] { background: var(--part-current, var(--accent)); color: var(--part-ink, var(--on-accent)); font-weight: 750; text-decoration: underline; text-decoration-thickness: 2px; }
	@media (any-pointer: coarse) { a { min-width: 44px; min-height: 44px; } }
</style>
