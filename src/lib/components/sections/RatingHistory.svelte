<script lang="ts">
	import { resolve } from '$app/paths';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Star from '@lucide/svelte/icons/star';
	import type { Track } from '#lib/curriculum/index.js';
	import type { ProgressMap } from '#lib/progress/model.js';
	import { ratedSolves, ratingHistory } from '#lib/progress/rating-history.js';
	import DifficultyLabel from '../DifficultyLabel.svelte';

	let { progress, loading }: { progress: ProgressMap; loading: boolean } = $props();
	const id = $props.id();
	const filters = [undefined, 1, 2, 3] as const;
	const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
	const day = (value: string) => date.format(new Date(value));
	let track = $state<Track>();
	let selected = $state<string>();
	const solves = $derived(ratedSolves(progress));
	const history = $derived(ratingHistory(solves, track));
	const points = $derived(history.points);
	const chosen = $derived(points.findIndex(point => point.id === selected));
	const index = $derived(chosen === -1 ? points.length - 1 : chosen);
	const current = $derived(points[index]);
	const highest = $derived(points.find(point => point.rating.score === history.peak));
	const source = $derived(current?.rating.source === 'codeforces' ? 'Codeforces' : 'BIO estimate');
	const trend = $derived(points.length >= 6 && points.slice(4).map(point => point.x + ',' + point.averageY).join(' '));
</script>

<section id="rating-history" aria-labelledby={id} aria-busy={loading}>
	<header>
		<h2 {id}>Problem ratings</h2>
		<div class="filters" role="group" aria-label="Filter ratings by question">
			{#each filters as choice}
				<button type="button" aria-pressed={track === choice} aria-label={choice ? 'Q' + choice + ' ratings' : 'All ratings'} disabled={loading}
					onclick={() => { track = choice; selected = undefined; }}>
					{choice ? 'Q' + choice : 'All'}
				</button>
			{/each}
		</div>
	</header>

	<div class="panel">
		<dl>
			<div><dt>Rated solves</dt><dd class:pending={loading} aria-hidden={loading}>{history.count}</dd></div>
			<div>
				<dt>Highest</dt>
				<dd class:pending={loading} aria-hidden={loading}>
					{#if highest && !loading}
						<button class="highest" type="button" aria-label={'Show highest rated solve, ' + history.peak}
							title={'Show ' + highest.title}
							onclick={() => selected = highest?.id}>
							{history.peak}<Star size={16} fill="var(--accent)" aria-hidden="true" />
						</button>
					{:else}—{/if}
				</dd>
			</div>
			<div><dt>{points.length < 5 ? 'Average' : 'Last 5 avg'}</dt><dd class:pending={loading} aria-hidden={loading}>{history.recent ?? '—'}</dd></div>
		</dl>
		{#if loading || !current}
			<div class="empty" role="status">
				{#if loading}Loading problem ratings…
				{:else if track}No rated Q{track} solves yet.
				{:else}Your first rated solve will appear here.{/if}
			</div>
		{:else}
			<div class="key">
				<span>First solves in order</span>
				{#if trend}
					<span class="average">5-solve average</span>
				{/if}
				{#if history.change !== undefined}
					<span class="change">{history.change > 0 ? '+' : ''}{history.change} vs previous 5</span>
				{/if}
			</div>
			<div class="plot" class:dense={points.length > 55}>
				{#each history.ticks as tick, i}
					<div class="gridline" aria-hidden="true" style:top={25 * i + '%'}><span>{tick}</span></div>
				{/each}
				{#if trend}
					<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
						<defs>
							<linearGradient id={id + '-shade'} x1="0" x2="0" y1="0" y2="1">
								<stop stop-color="var(--accent)" stop-opacity=".28" />
								<stop offset="1" stop-color="var(--accent)" stop-opacity=".03" />
							</linearGradient>
						</defs>
						<polygon points={points[4].x + ',100 ' + trend + ' 100,100'} fill={'url(#' + id + '-shade)'} />
						<polyline points={trend} fill="none" stroke="var(--link)" stroke-width="2.5"
							stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
					</svg>
				{/if}
				{#each points as point (point.id)}
					<span aria-hidden="true" class="dot" style:left={point.x + '%'} style:top={point.y + '%'}></span>
				{/each}
				{#if highest && highest !== current}
					<span aria-hidden="true" class="star" style:left={highest.x + '%'} style:top={highest.y + '%'}>
						<Star size={18} fill="var(--accent)" />
					</span>
				{/if}
				<div aria-hidden="true" class="guide" style:left={current.x + '%'}>
					<span class="cursor" style:top={current.y + '%'}></span>
				</div>
				{#if points.length > 1}
					<input type="range" min="0" max={points.length - 1} value={index} aria-label="Explore problem ratings"
						aria-valuetext={day(current.day) + ', ' + current.title + ', ' + current.rating.difficulty + ', ' + current.rating.score + ', ' + source}
						oninput={event => selected = points[event.currentTarget.valueAsNumber]?.id} />
				{/if}
			</div>
			<div class="dates" aria-hidden="true">
				<span>{day(points[0].day)}</span>
				{#if points[0].day !== points.at(-1)?.day}<span>{day(points[points.length - 1].day)}</span>{/if}
			</div>
			<div class="evidence">
				<div aria-live="polite" aria-atomic="true">
					<div class="problem">
						<a href={resolve('/practice/[id]', { id: current.id })}>{current.title}</a>
						<DifficultyLabel rating={current.rating} />
					</div>
					<p><time datetime={current.day}>{day(current.day)}</time> · Q{current.track} · {source}</p>
				</div>
				{#if points.length > 1}
					<div class="controls">
						<button type="button" aria-label="Previous rated solve" disabled={index === 0}
							onclick={() => selected = points[index - 1].id}><ChevronLeft size={20} /></button>
						<button type="button" aria-label="Next rated solve" disabled={index === points.length - 1}
							onclick={() => selected = points[index + 1].id}><ChevronRight size={20} /></button>
					</div>
				{/if}
			</div>
		{/if}
	</div>
</section>

<style>
	section { margin-top: clamp(1.4rem, 4vw, 2.25rem); scroll-margin-block-start: calc(var(--app-bar-height) + .75rem); }
	header, .evidence, .key, .dates, .problem { display: flex; align-items: center; flex-wrap: wrap; gap: .35rem .7rem; }
	header, .evidence, .dates { justify-content: space-between; }
	header { margin-bottom: .55rem; }
	.filters, .controls { display: flex; align-items: center; }
	button { display: grid; place-items: center; border: 0; background: transparent; color: var(--link); min-width: 44px; min-height: 44px; border-radius: .42rem; font-size: .9rem; font-weight: 640; }
	button:hover:enabled { background: var(--hover); }
	button[aria-pressed=true], button[aria-pressed=true]:hover { color: var(--blue); background: var(--blue-soft); }
	button:disabled { cursor: default; }
	.controls button:disabled { opacity: .4; }
	.highest { position: relative; display: flex; gap: .16rem; padding: 0; font: inherit; min-height: initial; color: var(--link); }
	.highest::after { content: ''; position: absolute; width: 100%; height: 44px; }
	.star { position: absolute; display: flex; color: var(--link); transform: translate(-50%, -50%); }
	.panel { padding: clamp(.85rem, 2.5vw, 1.4rem) clamp(.85rem, 3vw, 1.65rem) .7rem; border: 1px solid var(--line); border-radius: .7rem; background: var(--panel); }
	dl { display: grid; grid-template-columns: repeat(3, 1fr); margin: 0; }
	dl > div { display: flex; flex-direction: column-reverse; }
	dl > div + div { border-left: 1px solid var(--line); padding-left: clamp(.6rem, 3vw, 2rem); }
	dd { margin: 0; font: 580 clamp(1.75rem, 4vw, 2.35rem)/1.1 var(--display); font-variant-numeric: tabular-nums; }
	dt, .key, .dates, .gridline span, .evidence p, .empty { color: var(--muted); font-size: clamp(.78rem, 2.6vw, .88rem); }
	.pending { width: 1.6em; color: transparent; background: var(--line); clip-path: inset(.12em 0 round .22rem); }
	.empty { display: grid; place-items: center; min-height: 5rem; text-align: center; }
	[aria-busy=true] .empty { min-height: calc(clamp(8rem, 16vw, 11rem) + 11rem); }
	.key { margin-top: 1.25rem; gap: .4rem 1rem; }
	.key span { display: inline-flex; align-items: center; gap: .36rem; }
	.key span:first-child::before, .average::before { content: ''; width: .48rem; height: .48rem; background: var(--blue); border-radius: 100%; }
	.average::before { width: 1rem; height: 3px; background: var(--link); border-radius: 1rem; }
	.change { margin-left: auto; color: var(--link); font-weight: 600; font-variant-numeric: tabular-nums; }
	.plot { position: relative; height: clamp(8rem, 16vw, 11rem); margin: 1.55rem .65rem 0 2.8rem; }
	.gridline { position: absolute; width: 100%; border-top: 1px dashed var(--line); }
	.gridline span { position: absolute; transform: translate(-100%, -50%); padding-right: .7rem; font-variant-numeric: tabular-nums; }
	.plot > svg, input { position: absolute; inset: 0; width: 100%; height: 100%; }
	.plot > svg { overflow: visible; }
	.dot, .cursor { position: absolute; width: .6rem; height: .6rem; border-radius: 50%; background: var(--blue); border: 1px solid var(--panel); transform: translate(-50%, -50%); }
	.dense .dot { width: .4rem; height: .4rem; border: none; }
	.guide { position: absolute; height: 100%; border-left: 1px solid var(--blue); }
	.cursor { width: .9rem; height: .9rem; border: 2px solid var(--panel); box-shadow: 0 0 0 2px var(--blue); }
	input { appearance: none; margin: 0; opacity: 0; cursor: ew-resize; touch-action: pan-y pinch-zoom; }
	input::-webkit-slider-thumb { appearance: none; width: 1px; height: 100%; }
	input::-moz-range-thumb { width: 1px; height: 100%; }
	.plot:has(:focus-visible) { outline: 2px solid var(--link); outline-offset: .68rem; border-radius: .12rem; }
	.dates { margin: 1.1rem 0 .9rem 2.8rem; }
	.dates span:only-child { margin-inline: auto; }
	.evidence { border-top: 1px solid var(--line); padding-top: .6rem; min-height: 4rem; flex-wrap: nowrap; }
	.evidence > div:first-child { min-width: 0; }
	.problem a { font-weight: 630; color: var(--link); text-underline-offset: .16em; overflow-wrap: anywhere; }
	.evidence p { margin-top: .22rem; }
	@media (max-width: 34rem) {
		.filters { width: 100%; }
		.filters button { flex: 1; }
		.key { gap: .35rem .65rem; }
		.change { margin-left: 0; }
		.evidence { align-items: flex-start; }
		.controls { margin-right: -.6rem; }
	}
	@media (max-width: 23rem) {
		dd { font-size: 1.55rem; }
		.highest { gap: .1rem; }
		.highest :global(svg) { width: .8rem; }
	}
</style>
