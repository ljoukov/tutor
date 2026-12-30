<script lang="ts">
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import { aspects, qualityTrend, type QualityEntry } from '#lib/supervisor/code-quality.js';
	import ProblemLink from './ProblemLink.svelte';
	import QualityLink from './QualityLink.svelte';

	let { uid, entries, refreshing, unavailable, retry }: {
		uid: string; entries?: QualityEntry[]; refreshing: boolean; unavailable: boolean; retry: () => void;
	} = $props();
	const solvedDay = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
	const dates = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
	const tiers = ['Easy', 'Medium', 'Hard'];
	let tier = $state('');
	let expanded = $state(false);
	const rows = $derived((entries ?? []).filter(({ problem }) => !tier || problem.rating?.difficulty === tier));
	const trend = $derived(qualityTrend(rows));
	const missing = $derived(rows.filter((row) => row.noCode).length);
	const unrated = $derived(rows.length - missing - trend.total);
</script>

{#snippet period(group: ReturnType<typeof qualityTrend>['recent'])}
	{#if group.size && group.from && group.to}
		<small>{dates.formatRange(new Date(group.from), new Date(group.to))}</small>
		{#if group.low}<small>Rated <span class="range">{group.low}{group.high !== group.low ? '–' + group.high : ''}</span></small>{/if}
	{/if}
{/snippet}

{#snippet score(clear: number, size: number)}
	<div class="score">
		<span class="bar" aria-hidden="true">
			{#each Array(size) as _, index (index)}<span class:filled={index < clear}></span>{/each}
		</span>
		<span>{clear} / {size}</span>
	</div>
{/snippet}

<section aria-labelledby="code-quality" aria-busy={refreshing || (!entries && !unavailable)}>
	<header>
		<h2 id="code-quality">Code quality</h2>
		{#if entries?.length}
			<select aria-label="Filter code quality by difficulty" bind:value={tier} onchange={() => expanded = false}>
				<option value="">All difficulties</option>
				{#each tiers as value (value)}
					{@const count = entries.filter(({ problem }) => problem.rating?.difficulty === value).length}
					<option {value} disabled={!count}>{value} ({count})</option>
				{/each}
			</select>
		{/if}
	</header>
	{#if !entries && !unavailable}
		<LoadingStatus label="Loading code quality" compact />
	{:else if entries && !entries.length}
		<p>Code reviews start with the first accepted solution.</p>
	{:else if entries}
		<p class="intro"><strong>First solutions reviewed · {trend.total} of {rows.length}</strong>
			Short contest names are fine when their meaning is clear.
			{#if missing}{missing} {missing === 1 ? 'solution has' : 'solutions have'} no complete code saved.{/if}
		</p>
		{#if trend.total}
			<div class="chart">
				<table>
					<thead>
						<tr>
							<th scope="col">Clear solutions</th>
							{#if trend.earlier.size}<th scope="col">Previous {trend.earlier.size}{@render period(trend.earlier)}</th>{/if}
							<th scope="col">Latest {trend.recent.size}{@render period(trend.recent)}</th>
							{#if trend.earlier.size}<th scope="col">Change</th>{/if}
						</tr>
					</thead>
					<tbody>
						{#each trend.measures as measure (measure.key)}
							{@const change = measure.recent - measure.earlier}
							<tr>
								<th scope="row">{measure.label}</th>
								{#if trend.earlier.size}<td class="earlier">{@render score(measure.earlier, trend.earlier.size)}</td>{/if}
								<td>{@render score(measure.recent, trend.recent.size)}</td>
								{#if trend.earlier.size}
									<td class="change" class:up={change > 0} class:down={change < 0}>{change > 0 ? '+' + change : change || 'Same'}</td>
								{/if}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p class="caption">Each count shows how often the review found no issue in that area.
				{#if !trend.earlier.size}A comparison needs four reviewed solutions.
				{:else if !tier}Filter by difficulty to compare similar problems.{/if}
			</p>
		{/if}
		{#if !refreshing && unrated}
			<p class="prompt"><a href="#learning-review">Run a learning review</a> to look for saved code on {unrated} {unrated === 1 ? 'unreviewed problem' : 'unreviewed problems'}{unrated > 24 ? ', up to 24 per run' : ''}.</p>
		{/if}
		<ul aria-label="First accepted solutions">
			{#each rows.slice(0, expanded ? undefined : 5) as row (row.attemptId)}
				<li>
					<div class="problem">
						<time datetime={row.date}>{solvedDay.format(new Date(row.date))}</time>
						<ProblemLink {uid} problem={row.problem} date={row.date} event={'saved-' + row.attemptId} />
						{#if !row.noCode}
							<div><QualityLink {uid} problemId={row.problem.id} date={row.date} attemptId={row.attemptId} /></div>
						{/if}
					</div>
					<div>
						{#if row.review}
							{@const review = row.review}
							{@const issues = aspects.filter(({ key }) => review[key] !== 'clear')}
							<div class="findings">
								{#each issues as aspect (aspect.key)}
									{@const serious = review[aspect.key] === 'concern'}
									<span class:serious>{aspect.label} · {serious ? 'Concern' : 'Refine'}</span>
								{:else}
									<span class="clear">Clear in all four areas</span>
								{/each}
							</div>
							<p>{review.note}</p>
						{:else}
							<p class="muted">{row.noCode ? 'Complete code unavailable' : refreshing ? 'Checking saved code…' : 'No detailed review yet'}
								{#if row.previousScore} · Original score {row.previousScore} / 3{/if}
							</p>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
		{#if rows.length > 5}
			<button class="more" type="button" aria-expanded={expanded} onclick={() => expanded = !expanded}>
				{expanded ? 'Show latest 5' : 'Show all ' + rows.length + ' solutions'}
			</button>
		{/if}
	{/if}
	{#if refreshing}<LoadingStatus label="Reviewing saved solutions" compact />{/if}
	{#if unavailable}
		<p role="status">{entries ? 'Could not refresh code quality.' : 'Code quality is temporarily unavailable.'}
			<button type="button" class="more" onclick={retry}>Try again</button>
		</p>
	{/if}
</section>

<style>
	section { min-height: 9rem; }
	header { display: flex; align-items: center; justify-content: space-between; gap: .4rem; flex-wrap: wrap; margin-bottom: .5rem; }
	h2 { font-size: clamp(1.65rem, 2.8vw, 2.2rem); }
	select { background: var(--panel); color: var(--ink); border: 1px solid var(--line); padding: .3rem .45rem; min-height: 36px; border-radius: .35rem; font-size: .85rem; }
	p { font-size: .92rem; line-height: 1.5; }
	.intro, .caption, .muted, time { color: var(--muted); }
	.intro strong { color: var(--ink); font-weight: 630; margin-inline-end: .25rem; }
	.chart { background: var(--panel); border: 1px solid var(--line); border-radius: .6rem; padding: .4rem clamp(.5rem, 2vw, 1.3rem); margin-top: .8rem; }
	table { overflow-wrap: normal; width: 100%; border-collapse: collapse; font-size: .9rem; font-variant-numeric: tabular-nums; }
	th, td { padding: .55rem .4rem; text-align: left; vertical-align: middle; }
	th { font-weight: 640; }
	th:first-child { padding-left: 0; width: 23%; }
	thead th { vertical-align: top; }
	small { display: block; color: var(--muted); font-weight: 460; line-height: 1.45; font-size: .81rem; }
	.range { white-space: nowrap; }
	tbody tr { border-block-start: 1px solid var(--line); }
	.score, .bar { display: flex; align-items: center; gap: .55rem; }
	.score { white-space: nowrap; font-weight: 620; }
	.bar { width: min(59%, 10rem); gap: .18rem; }
	.bar > span { flex: 1; height: .58rem; background: var(--progress-track); border-radius: .15rem; }
	.bar .filled { background: var(--sage); }
	.earlier .filled { background: var(--muted); }
	th:last-child, .change { text-align: right; padding-right: 0; }
	th:nth-child(2):last-child { text-align: left; }
	.change { color: var(--muted); font-size: .84rem; }
	.up, .down { font-weight: 700; color: var(--sage); }
	.down { color: var(--amber); }
	.caption { font-size: .83rem; margin: .42rem 0 .8rem; }
	.prompt { margin-block: .75rem; }
	a, .more { color: var(--link); text-underline-offset: .18em; }
	.more { background: none; border: 0; padding: .35rem 0; min-height: 36px; font-size: .88rem; font-weight: 650; }
	.more:hover { text-decoration: underline; }
	ul { margin: .7rem 0 0; padding: 0; list-style: none; }
	li { border-block-start: 1px solid var(--line); display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2.1fr); gap: .55rem 1.2rem; align-items: start; padding: .8rem 0; }
	.problem { font-weight: 630; font-size: .95rem; }
	time { display: block; font-size: .78rem; font-weight: 500; margin-bottom: .18rem; }
	.findings { display: flex; gap: .4rem 1rem; flex-wrap: wrap; margin-bottom: .2rem; }
	.findings span { color: var(--amber); font-weight: 640; font-size: .83rem; }
	.findings .serious { color: var(--editor-error); }
	.findings .clear { color: var(--sage); }
	@media(max-width: 680px) {
		li { grid-template-columns: minmax(0,1fr); }
		table { font-size: .81rem; }
		small { font-size: .73rem; }
		th, td { padding: .55rem .18rem; }
		.score { align-items: start; flex-direction: column; gap: .25rem; }
		.bar { width: min(88%, 7rem); gap: .1rem; }
	}
	@media(max-width: 385px) {
		th, td { padding-inline: .12rem; }
		th, .change { font-size: .77rem; }
		.chart { padding-inline: .35rem; }
	}
	@media(any-pointer: coarse) { select, .more { min-height: 44px; } }
</style>
