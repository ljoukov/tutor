<script lang="ts">
	import { curriculumBankHref } from '#lib/curriculum/navigation.js';
	import { writtenDifficultyRating } from '#lib/curriculum/difficulty.js';
	import type { WrittenResult } from '#lib/progress/text-completion.js';
	import DifficultyLabel from '../DifficultyLabel.svelte';
	import LoadingStatus from '../LoadingStatus.svelte';
	import { problemUrl } from '#lib/supervisor/report/format.js';

	let { results, student }: { results: Promise<WrittenResult[] | null>; student?: string } = $props();
	const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });
	const marks = { correct: 'Correct', partial: 'Partial', incorrect: 'Try again', unmarked: 'Ungraded' };
	const id = $props.id();
</script>

<section aria-labelledby={id}>
	<header>
		<h2 {id}>Written practice</h2>
		{#if !student}<a href={curriculumBankHref({ kind: 'written' })}>Find questions</a>{/if}
	</header>
	{#await results}
		<div><LoadingStatus label="Loading written results…" compact /></div>
	{:then items}
		{#if !items}
			<p role="status">Written results are unavailable.</p>
		{:else if items.length}
			<details>
				<summary>{items.filter(item => item.verdict === 'correct').length} correct from {items.length} {items.length === 1 ? 'question' : 'questions'}</summary>
				<ul>
					{#each items as item (item.id)}
						<li>
							<div>
								<a href={student ? problemUrl(student, item.id) : '/text/' + encodeURIComponent(item.id)}>{item.title}</a>
								<DifficultyLabel rating={writtenDifficultyRating(item.id)} compact />
								{#if item.techniques.length}<small>{item.techniques.join(' · ')}</small>{/if}
							</div>
							<div><b>{marks[item.verdict]}</b><time datetime={item.at}>{date.format(Date.parse(item.at))}</time></div>
						</li>
					{/each}
				</ul>
			</details>
		{:else}
			<p>No written answers yet.</p>
		{/if}
	{/await}
</section>

<style>
	section { margin-block-start: 2rem; }
	header, li { display: flex; justify-content: space-between; align-items: baseline; gap: .4rem .9rem; flex-wrap: wrap; }
	header { padding-bottom: .5rem; border-bottom: 1px solid var(--line); }
	a { color: var(--link); text-underline-offset: .15em; }
	header a, p, details { font-size: .92rem; }
	summary, p { line-height: 1.5; padding-block: .75rem; color: var(--muted); }
	summary { cursor: pointer; color: var(--ink); }
	ul { margin: 0; padding: 0; }
	li { padding-block: .6rem; border-top: 1px solid var(--line); }
	li div:first-child { flex: 1 1 16rem; }
	time, small { display: block; font-size: .83rem; color: var(--muted); }
</style>
