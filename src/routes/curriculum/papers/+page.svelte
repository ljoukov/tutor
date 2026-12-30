<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { tick } from 'svelte';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Search from '@lucide/svelte/icons/search';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import { getProgress } from '#lib/progress/context.svelte.js';
	import { reservedYears } from '#lib/papers/reserve.js';
	import { getPaperLock } from '#lib/papers/lock.svelte.js';
	import PapersEntry from '#lib/components/sections/PapersEntry.svelte';
	import { papers } from '#lib/curriculum/papers.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const lock = getPaperLock();
	const progress = getProgress();
	const pending = $derived(!progress.progressReady && progress.activityStatus === 'loading');
	const reserved = $derived(reservedYears(progress.progress, lock.openedYears));
	const newestFirst = [...papers].sort((a, b) => b.year - a.year);
	let search = $state('');
	const words = $derived(search.toLowerCase().replace(/q([1-3])\(([a-f])\)/g, 'q$1$2').trim().split(/\s+/).filter(Boolean));
	const visible = $derived(newestFirst.map((paper) => ({
		...paper,
		questions: paper.questions.filter(({ title, skill, number, showTitle }) => {
			const parts = data.paperNavigation[paper.year][number - 1].parts;
			const clues = pending || reserved.has(paper.year) ? [] : [showTitle === false ? '' : title, skill];
			const text = [paper.year, ...parts.map(({ part }) => `Q${number}${part}`), ...clues].join(' ').toLowerCase();
			return words.every((word) => text.includes(word));
		})
	})).filter((paper) => paper.questions.length));

	async function jump(year: string, select?: HTMLSelectElement) {
		if (!year) return;
		search = '';
		if (select) select.value = '';
		await tick();
		await goto(`#paper-${year}`);
	}
</script>

<svelte:head>
	<title>Paper practice · BIO</title>
	<meta name="description" content="British Informatics Olympiad Round One question papers, mark schemes and topics by year." />
</svelte:head>

<div class="page paper-archive">
	<div class="archive-top">
		<a class="back" href="/"><ArrowLeft size={16} aria-hidden="true" /> Practice</a>
		<div class="archive-status">
			{#if lock.status === 'loading'}
				<LoadingStatus label="Checking paper status…" compact />
			{:else if lock.status === 'unavailable'}
				<span role="status">Paper status unavailable</span>
				<button class="retry" type="button" onclick={() => invalidate('bio:paper-status')}>Retry</button>
			{:else if lock.active}
				<a class="resume" href={`/curriculum/papers/sit/${lock.active.year}`}>Resume {lock.active.year} paper <ArrowRight size={16} aria-hidden="true" /></a>
			{:else if !pending && reserved.size}
				<span>Reserved</span>
				{#each [...reserved] as year (year)}
					<button class="retry" onclick={() => jump(String(year))} aria-label={'Show reserved ' + year + ' paper'}>{year}</button>
				{/each}
			{/if}
		</div>
	</div>
	<header>
		<div>
			<h1>Paper practice</h1>
			<p>Round One · 3 hours · {newestFirst.at(-1)?.year}–{newestFirst[0]?.year}</p>
		</div>
		<div class="tools">
			<label>
				<Search size={16} aria-hidden="true" />
				<input type="search" aria-label="Find a paper" placeholder="Find a paper" bind:value={search} />
			</label>
			<select aria-label="Jump to year" onchange={(e) => jump(e.currentTarget.value, e.currentTarget)}>
				<option value="">Jump to year</option>
				{#each newestFirst as paper (paper.year)}<option value={paper.year}>{paper.year}{!pending && reserved.has(paper.year) ? ' · Reserved' : ''}</option>{/each}
			</select>
		</div>
	</header>
	{#if visible.length}
		<div class="papers">
			{#each visible as paper (paper.year)}
				<PapersEntry {paper} questions={data.paperNavigation[paper.year]} reserved={reserved.has(paper.year)} {pending} />
			{/each}
		</div>
	{:else}
		<div class="empty"><p role="status">No matching papers.</p><button class="button" onclick={() => search = ''}>Clear search</button></div>
	{/if}
</div>

<style>
	.archive-top { display:flex; align-items:center; justify-content:space-between; gap:.6rem; min-height:44px; margin-bottom:.15rem; }
	.archive-status { display:flex; align-items:center; justify-content:flex-end; gap:.45rem; min-width:0; color:var(--muted); font-size:.85rem; }
	.back,.resume { display:inline-flex; align-items:center; gap:.4rem; min-height:44px; color:var(--link); font-size:.9rem; text-decoration:none; }
	.back:hover,.resume:hover,.retry:hover { text-decoration:underline; }
	.retry { min-width: 42px; min-height:44px; padding-inline:.2rem; border:0; background:none; color:var(--link); }
	header { display: flex; justify-content: space-between; align-items: end; flex-wrap: wrap; gap: .85rem 1.2rem; padding-block-end: 1rem; }
	header p { color: var(--muted); margin-top: .42rem; font-size: .94rem; }
	.tools { display: flex; gap: .45rem; max-width: 100%; }
	.tools label { position: relative; min-width: 0; }
	.tools label :global(svg) { position: absolute; top: 50%; left: .7rem; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
	input, select { min-height: 44px; padding: .4rem .55rem; border: 1px solid var(--line); border-radius: .4rem; background: var(--panel); color: var(--ink); font: inherit; font-size: .9rem; }
	input { width: 16rem; max-width: 100%; padding-inline-start: 2.1rem; }
	select { width: 10.75rem; max-width: 100%; }
	.papers { border-block-start: 1px solid var(--line); }
	.empty { display: flex; align-items: center; gap: 1rem; border-top: 1px solid var(--line); padding-block: 1rem; }
	@media (max-width: 420px) {
		.tools { display: grid; grid-template-columns: minmax(0, 1fr) auto; width: 100%; }
	}
	@media (any-pointer: coarse) { input, select { font-size: 1rem; } }
</style>
