<script lang="ts">
	import type { PaperQuestionLinks } from '#lib/papers/navigation.js';
	import type { Track } from '#lib/curriculum/types.js';
	import PaperParts from './PaperParts.svelte';

	let { year, questions, question, part, workspace = false }: {
		year: number; questions: PaperQuestionLinks[]; question: Track; part: string; workspace?: boolean;
	} = $props();
</script>

<nav aria-label={`${year} paper questions`} class:workspace>
	{#each questions as item (item.number)}
		<PaperParts {year} question={item} current={item.number === question ? part : undefined} />
	{/each}
</nav>

<style>
	nav { display: flex; align-items: center; flex-wrap: wrap; gap: .2rem 1.3rem; }
	.workspace {
		--part-link: var(--editor-function); --part-hover: var(--editor-active);
		--part-current: var(--editor-function); --part-ink: var(--editor-panel);
		border-block: 1px solid var(--editor-line); padding: .35rem 0; margin-block: .75rem;
	}
</style>
