<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import { techniques } from '#lib/curriculum/techniques/index.js';
	import { contests } from '#lib/curriculum/techniques/codeforces.js';
	import { papers, paperReference } from '#lib/curriculum/papers.js';
	import { skills, skillById } from '#lib/curriculum/skills.js';
	import { findQuestion } from '#lib/curriculum/index.js';
	import { codingDifficultyRating, writtenDifficultyRating } from '#lib/curriculum/difficulty.js';
	import { curriculumTopicHref } from '#lib/curriculum/navigation.js';
	import { writtenLocation } from '#lib/tutor/written-location.js';
	import { getPaperLock } from '#lib/papers/lock.svelte.js';
	import { paperPartHref } from '#lib/papers/navigation.js';
	import { getProgress } from '#lib/progress/context.svelte.js';
	import DifficultyLabel from '../DifficultyLabel.svelte';
	import LoadingStatus from '../LoadingStatus.svelte';

	const paper = getPaperLock();
	const practice = getProgress();
	const url = $derived(page.shallow?.url ?? page.url);
	const filters = $derived(url.searchParams);
	const track = $derived(filters.get('question') ?? '');
	const year = $derived(filters.get('year') ?? '');
	const skill = $derived(filters.get('focus') ?? '');
	const terms = $derived((filters.get('find') ?? '').toLowerCase().replace(/q([1-3])\(([a-f])\)/g, 'q$1$2').trim().split(/\s+/));
	const open = $derived(filters.get('method'));
	const remaining = $derived(filters.get('remaining') === '1');
	const keywords: Record<string, string> = {
		'shortest-routes': 'BFS breadth-first graph search', 'count': 'DP dynamic programming memoisation',
		'bounded-counts': 'digit DP dynamic programming', 'rank': 'lexicographic order ranking unranking',
		'repeat-state': 'cycle detection', 'grid-rules': 'grid board', 'nested-input': 'parsing recursion',
		'event-and-constraints': 'constraints event simulation', 'enumerate': 'enumeration search'
	};
	const items = techniques.map(item => ({
		...item,
		search: [keywords[item.skill], item.title, item.recognise, item.method, item.example, skillById(item.skill)?.title,
			...item.exercises.map(id => findQuestion(id)?.title), ...item.papers.map(([y, parts]) =>
				paperReference(y, 'Q' + item.track).label + ' ' + [...parts].map(p => 'Q' + item.track + p).join(' ')),
			...contests.filter(link => link.technique === item.id).map(link => 'Codeforces CF' + link.id + ' ' + link.title)
		].join(' ').toLowerCase()
	}));
	const matches = $derived(items.filter(item =>
		(!track || item.track === Number(track)) && (!skill || item.skill === skill) &&
		(!year || item.papers.some(([y]) => y === Number(year))) && terms.every(word => item.search.includes(word)) &&
		(!remaining || item.exercises.some(id => !practice.progress[id]?.solved))
	));

	function change(key: string, value: string) {
		const params = new URLSearchParams(url.search);
		if (value) params.set(key, value);
		else params.delete(key);
		if (key !== 'method') params.delete('method');
		void goto('/curriculum?' + params, { shallow: true, replace: true, reset: false });
	}

	function resetFilters(event: MouseEvent) {
		if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		void goto('/curriculum?view=techniques', { shallow: true, replace: true, reset: false });
	}
</script>

<section aria-labelledby="methods-title">
	<h2 id="methods-title">Round One techniques</h2>
	<p class="intro">Find a method from the 2007–2026 papers, try a small example and check your reasoning. Recent papers come first.</p>
	<div class="filters">
		<input type="search" aria-label="Search techniques" placeholder="Search methods or problems" value={filters.get('find') ?? ''}
			oninput={event => change('find', event.currentTarget.value)} />
		<select aria-label="Question" value={track} onchange={event => change('question', event.currentTarget.value)}>
			<option value="">All questions</option>
			{#each [1, 2, 3] as n}<option value={String(n)}>Q{n}</option>{/each}
		</select>
		<select aria-label="Paper year" value={year} onchange={event => change('year', event.currentTarget.value)}>
			<option value="">All years</option>
			{#each [...papers].reverse() as entry}<option value={String(entry.year)}>{entry.year}</option>{/each}
		</select>
		<select aria-label="Core topic" value={skill} onchange={event => change('focus', event.currentTarget.value)}>
			<option value="">All topics</option>
			{#each skills as option}<option value={option.id}>{option.title}</option>{/each}
		</select>
	</div>
	<div class="tools">
		<label><input type="checkbox" checked={remaining} disabled={!practice.progressReady && !remaining}
			onchange={e => change('remaining', e.currentTarget.checked ? '1' : '')} /> Unsolved practice</label>
		{#if track || year || skill || filters.get('find') || remaining}<a href="/curriculum?view=techniques" onclick={resetFilters}>Reset filters</a>{/if}
	</div>
	{#if paper.active}
		<p role="status">Technique guides reopen after your timed paper.</p>
	{:else if paper.status === 'unavailable' || (remaining && practice.activityStatus === 'unavailable')}
		<p role="status">Couldn’t check your {paper.status === 'unavailable' ? 'paper status' : 'progress'}. <a data-sveltekit-reload href={url.href}>Try again</a></p>
	{:else if !paper.allowsAssistance || (remaining && !practice.progressReady)}
		<LoadingStatus label="Checking practice availability" compact />
	{:else}
		<p class="count" role="status">{matches.length} {matches.length === 1 ? 'technique' : 'techniques'}</p>
		{#each matches as item (item.id)}
			{@const reference = item.papers.find(([y]) => y === Number(year)) ?? item.papers[0]}
			{@const solved = item.exercises.filter(id => practice.progress[id]?.solved).length}
			{@const active = open === item.id}
			<div class="entry" class:active>
				<h3>
					<button type="button" aria-expanded={active} onclick={() => change('method', active ? '' : item.id)}>
						<span class="source" data-track={item.track}>{reference[0]} Q{item.track}({reference[1].split('').join(',')})</span>
						<span class="title">{item.title}</span>
						<span class="tally" class:complete={practice.progressReady && solved === item.exercises.length}>
							{practice.progressReady ? solved : practice.activityStatus === 'unavailable' ? '?' : '–'} / {item.exercises.length} solved
						</span>
						<ChevronDown size={17} aria-hidden="true"/>
					</button>
				</h3>
				{#if active}
					<div class="body">
						<div class="explain">
							<p class="cue">{item.recognise}</p>
							<p>{item.method}</p>
							<div class="example"><h4>Worked example</h4><p>{item.example}</p></div>
							<h4>Check yourself</h4><p>{item.check}</p>
							<details><summary>See the answer</summary><p>{item.answer}</p></details>
						</div>
						<div class="links">
							{#if item.foundations?.length}<h4>Stepping stones</h4>{/if}
							{#each item.exercises as id}
								{#if id === item.practice[0]}<h4>Practise in Python</h4>{/if}
								{@const exercise = findQuestion(id)}
								{#if exercise}
									<div><a href={'/practice/' + id}>{exercise.title}</a>
										<DifficultyLabel rating={codingDifficultyRating(id)} compact />
										{#if practice.progressReady && practice.progress[id]?.solved}<span class="complete">Solved</span>{/if}
									</div>
								{/if}
							{/each}
							{#each contests.filter(link => link.technique === item.id) as link}
								<div><a href={link.url} target="_blank" rel="noreferrer">Codeforces {link.id} · {link.title} <ArrowUpRight size={13} /></a>
									<DifficultyLabel rating={link.rating} compact />
								</div>
							{/each}
							<h4>Past papers and written practice</h4>
							{#each item.papers as [y, parts]}
								{@const source = paperReference(y, `Q${item.track}(${parts[0]})`)}
								{#if parts.includes('a')}
									<div><a href={paperPartHref(y, item.track)}>{source.label}</a></div>
								{/if}
								{#each [...parts].filter(p => p !== 'a') as part}
									{@const id = y + '-q' + item.track + part}
									<div class="written">
										<span><a href={writtenLocation(url, 'paper-' + id)}>{part === parts[0] ? source.label : `${y} Q${item.track}(${part})`}</a>
											<DifficultyLabel rating={writtenDifficultyRating('paper-' + id)} compact /></span>
										<span><a href={writtenLocation(url, id)} aria-label={'Practice variant of ' + y + ' Q' + item.track + '(' + part + ')'}>Practice variant</a>
											<DifficultyLabel rating={writtenDifficultyRating(id)} compact /></span>
									</div>
								{/each}
							{/each}
							<h4>Core topic</h4>
							<a href={curriculumTopicHref(item.skill)}>{skillById(item.skill)?.title}</a>
						</div>
					</div>
				{/if}
			</div>
		{:else}
			<p>No techniques match these filters. <a href="/curriculum?view=techniques" onclick={resetFilters}>Show all techniques</a></p>
		{/each}
	{/if}
</section>

<style>
	section { min-height: 65vh; line-height: 1.45; }
	.intro, .count, .tally { color: var(--muted); }
	.intro { max-width: 66ch; margin-top: .4rem; }
	.filters { display: grid; grid-template-columns: 2fr 1fr .85fr 1.6fr; gap: .65rem; margin-top: 1.2rem; }
	.filters > * { font: inherit; min-width: 0; width: 100%; min-height: 44px; border: 1px solid var(--line); border-radius: .38rem; padding: .45rem .6rem; color: var(--ink); background: var(--panel); }
	.tools, label { display: flex; gap: .6rem; align-items: center; flex-wrap: wrap; min-height: 44px; }
	.tools { justify-content: space-between; font-size: .91rem; }
	input[type=checkbox] { width: 1.05rem; height: 1.05rem; accent-color: var(--sage); }
	.count { margin: .8rem 0 .5rem; font-size: .86rem; font-weight: 620; }
	a, summary { color: var(--link); text-underline-offset: .18em; }
	.entry { border-top: 1px solid var(--line); }
	.entry:last-child { border-bottom: 1px solid var(--line); }
	h3, h4 { font-family: inherit; letter-spacing: normal; margin: 0; font-size: 1rem; }
	button { width: 100%; border: 0; background: transparent; color: var(--ink); display: grid; grid-template-columns: 9.3rem 1fr auto auto; align-items: center; gap: .85rem; text-align: left; padding: 1rem .75rem; font: inherit; line-height: 1.35; cursor: pointer; }
	button:hover { background: var(--hover); }
	.active { background: var(--panel); }
	.active button :global(svg) { transform: rotate(180deg); }
	.source { font: 550 .82rem var(--mono); }
	.source[data-track='1'] { color: var(--blue); }
	.source[data-track='2'] { color: var(--sage); }
	.source[data-track='3'] { color: var(--amber); }
	.title { font-weight: 650; }
	.tally { min-inline-size: 6.1rem; font-variant-numeric: tabular-nums; text-align: right; }
	.tally, .complete { font-size: .85rem; font-weight: 560; }
	.complete { color: var(--sage); }
	.body { display: grid; grid-template-columns: minmax(0, 1.8fr) minmax(15rem, 1fr); gap: clamp(1rem, 4vw, 3rem); padding: .5rem 1.3rem 1.35rem; overflow-wrap: anywhere; }
	.body p { margin: .3rem 0 .85rem; }
	.cue { font-weight: 600; }
	.example { background: var(--hero); padding: .95rem 1.1rem; margin-block: 1.1rem; border-radius: .4rem; }
	.example p { margin-bottom: 0; }
	.links > div { display: flex; flex-wrap: wrap; align-items: baseline; gap: .35rem .6rem; padding-block: .45rem; border-bottom: 1px solid var(--line); font-size: .94rem; }
	.written { justify-content: space-between; }
	.written > span { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: .25rem; }
	.links h4:not(:first-child) { margin-top: 1.1rem; }
	.links > a { display: inline-block; margin-top: .5rem; }
	summary { cursor: pointer; min-height: 40px; }
	@media (max-width: 820px) {
		.filters { grid-template-columns: 1fr 1fr; }
		.filters input, .filters select:last-child { grid-column: 1/-1; }
		.body { grid-template-columns: minmax(0, 1fr); padding: .3rem .7rem 1.1rem; }
		button { grid-template-columns: 1fr auto auto; gap: .35rem .55rem; padding: .85rem .45rem; }
		.title { grid-row: 2; grid-column: 1/3; }
		button :global(svg) { grid-column: 3; grid-row: 1/3; }
	}
</style>
