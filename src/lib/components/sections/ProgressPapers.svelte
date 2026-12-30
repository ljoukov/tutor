<script lang="ts">
	import { curriculumTopicHref } from '#lib/curriculum/navigation.js';
	import { roundTopics } from '#lib/curriculum/round-one/index.js';
	import { resolve } from '$app/paths';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import type { PaperResult } from '#lib/server/paper-results.js';

	type Results = { papers: PaperResult[]; paperResultsUnavailable: boolean };
	let { results, supervisor = false }: { results: Results | Promise<Results>; supervisor?: boolean } = $props();
	const dates = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
	const exposure = { reserved: 'Reserved paper', practice: 'Seen before', repeat: 'Repeat sitting', unknown: '' };
	function href(paper: PaperResult) {
		return resolve('/curriculum/papers/sit/[year]', { year: String(paper.year) }) + '?' + new URLSearchParams({ attempt: paper.id });
	}

	function revisit(year: number, number: number, part: string) {
		if (part !== 'a') return '/text/paper-' + year + '-q' + number + part;
		const key = number + '-' + year + part;
		const topic = roundTopics.filter(t => t.techniques.some(item => item.parts.includes(key)))
			.sort((a, b) => b.techniques.filter(item => item.parts.includes(key)).length -
				a.techniques.filter(item => item.parts.includes(key)).length)[0];
		return topic && curriculumTopicHref(topic.id);
	}
</script>

<section aria-labelledby="paper-results-title">
	<header>
		<h2 id="paper-results-title">Timed papers</h2>
		{#if !supervisor}<a href={resolve('/curriculum/papers')}>Choose a paper</a>{/if}
	</header>
	{#await results}
		<div class="status"><LoadingStatus label="Loading timed papers…" compact /></div>
	{:then { papers, paperResultsUnavailable }}
		{#if papers.length}
			{#each papers as paper, index (paper.id)}
				<details open={index === 0}>
					<summary>
						<span class="title">{paper.year} paper</span>
						<time datetime={new Date(paper.endedAt).toISOString()}>{dates.format(paper.endedAt)}</time>
						<strong>{paper.score === null ? 'Marking in progress' : paper.score + ' / ' + paper.maximum}</strong>
					</summary>
					<div class="meta">
						<span>{['Self-marked', exposure[paper.exposure], paper.paused ? 'Paused during paper' : ''].filter(Boolean).join(' · ')}</span>
						{#if !supervisor}<a href={href(paper)}>{paper.score === null ? 'Continue marking' : 'Review answers'}</a>{/if}
					</div>
					{#each paper.questions as question (question.number)}
						{@const remaining = question.parts.filter(part => part.score === null).length}
						<div class="question">
							<strong>Q{question.number}</strong>
							<ul aria-label={'Q' + question.number + ' marks by part'}>
								{#each question.parts as part (part.part)}
									<li>
										<span>({part.part}) {part.part === 'a' ? 'Code' : 'Written'}</span>
										{#if part.score === null}
											<em>{remaining === question.parts.length ? '—/' + part.maximum : 'Pending'}</em>
										{:else if !supervisor && part.score < part.maximum}
											<a href={revisit(paper.year, question.number, part.part)}
												aria-label={'Practise Q' + question.number + '(' + part.part + '), ' + part.score + ' of ' + part.maximum + ' marks'}>{part.score}/{part.maximum} · Practise</a>
										{:else}{part.score}/{part.maximum}{/if}
									</li>
								{/each}
							</ul>
							{#if !remaining}
								<strong>{(question.coding.score ?? 0) + (question.written.score ?? 0)} / {question.coding.maximum + question.written.maximum}</strong>
							{:else}<em>{remaining} left to mark</em>{/if}
						</div>
					{/each}
				</details>
			{/each}
		{:else}
			<p class="status">{paperResultsUnavailable ? 'Paper results are temporarily unavailable.' : 'No timed papers yet.'}</p>
		{/if}
	{:catch}
		<p class="status">Paper results are temporarily unavailable.</p>
	{/await}
</section>

<style>
	section { margin-top: 2rem; }
	header, .meta, .status { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .25rem 1rem; }
	header { margin-bottom: .6rem; }
	h2 { font-size: var(--section-title); }
	a { color: var(--link); font-weight: 610; font-size: .9rem; text-underline-offset: .18em; display: inline-flex; align-items: center; min-height: 44px; }
	details, .status, .question { border-top: 1px solid var(--line); }
	details { font-variant-numeric: tabular-nums; padding-bottom: .15rem; }
	summary { display: grid; grid-template-columns: auto 1fr auto; gap: .35rem 1rem; align-items: center; min-height: 52px; cursor: pointer; font-size: .94rem; }
	summary::-webkit-details-marker { display: none; }
	.title { font-weight: 650; }
	.title:before { content: '▸'; color: var(--link); display: inline-block; margin-right: .5rem; }
	details[open] .title:before { transform: rotate(90deg); }
	time, em, .meta, .status, li span { color: var(--muted); font-style: normal; }
	.status { min-height: 52px; font-size: .92rem; }
	time, .meta { font-size: .87rem; }
	.meta { padding-bottom: .35rem; }
	.question { display: grid; grid-template-columns: auto 1fr auto; align-items: baseline; gap: 1rem; font-size: .94rem; padding-block: .85rem; }
	ul { padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: .55rem 1.5rem; list-style: none; }
	li { font-weight: 580; min-width: 5.5rem; }
	li a { min-height: 0; }
	li span { display: block; font-size: .82rem; font-weight: 460; margin-bottom: .2rem; }
	@media (max-width: 640px) {
		summary { grid-template-columns: 1fr auto; padding-block: .65rem; }
		time { grid-column: 1; padding-left: 1rem; }
		summary strong { grid-column: 2; grid-row: 1 / 3; font-size: .85rem; }
		.question { grid-template-columns: 1fr auto; gap: .5rem; }
		ul { grid-area: 2 / 1 / 3 / 3; display: grid; grid-template-columns: repeat(auto-fit, minmax(4.6rem, 1fr)); gap: .6rem .34rem; }
		li { min-width: 0; font-size: .9rem; }
		li span { font-size: .78rem; }
	}
</style>
