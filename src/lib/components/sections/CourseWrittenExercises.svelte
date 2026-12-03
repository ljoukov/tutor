<script lang="ts" module>
	export interface CourseWrittenExercise {
		id: string;
		prompt: string;
		answer: string;
		skill: string;
		source?: string;
	}
</script>

<script lang="ts">
	import { ChevronDown } from '@lucide/svelte';
	import WrittenPractice from './WrittenPractice.svelte';

	let { exercises }: { exercises: CourseWrittenExercise[] } = $props();
</script>

{#if exercises.length}
	<ul class="exercises" aria-label="Written practice">
		{#each exercises as { id, prompt, answer, skill, source } (id)}
			<li>
				<details>
					<summary>
						<span>{skill}</span>
						<span class="chevron"><ChevronDown size={16} aria-hidden="true" /></span>
					</summary>
					<div class="body">
						<WrittenPractice {id} {prompt} {answer} />
						{#if source}
							<p class="source">
								{#if /^https?:\/\//i.test(source)}
									<a href={source} target="_blank" rel="noopener noreferrer">Source exercise</a>
								{:else}
									{source}
								{/if}
							</p>
						{/if}
					</div>
				</details>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.exercises { list-style: none; margin: 0; padding: 0; border-block-start: 1px solid var(--line); }
	details { border-block-end: 1px solid var(--line); }
	summary {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: .6rem;
		min-height: 60px;
		padding: .85rem .45rem;
		border-radius: .35rem;
		font-size: 1rem;
		line-height: 1.42;
		font-weight: 550;
		cursor: pointer;
		list-style: none;
	}
	summary > span:first-of-type { overflow-wrap: anywhere; }
	summary::-webkit-details-marker { display: none; }
	summary:hover { background: var(--hover); }
	.chevron { display: inline-flex; color: var(--muted); }
	details[open] > summary .chevron { transform: rotate(180deg); }
	.body { padding: 0 .75rem .7rem; border-top: 1px solid var(--line); }
	.source { color: var(--muted); font-size: .88rem; line-height: 1.5; overflow-wrap: anywhere; }
	.source a { color: var(--link); text-underline-offset: .2em; }
</style>
