<script lang="ts">
	import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
	import { duration, type StudentReport, type TrendDay } from '#lib/supervisor/report.js';
	import { formatDay, reportUrl } from './format.js';
	import ProblemLink from './ProblemLink.svelte';

	let { report }: { report: StudentReport } = $props();
	type Metric = 'activeSeconds' | 'submissions' | 'solved' | 'rating';
	const metrics: { key: Metric; label: string }[] = [
		{ key: 'activeSeconds', label: 'Active time' },
		{ key: 'submissions', label: 'Submissions' },
		{ key: 'solved', label: 'First solves' },
		{ key: 'rating', label: 'Highest first-solve rating' }
	];
	let metric = $state<Metric>('activeSeconds');
	const firstSolves = $derived(report.trend.flatMap(day => day.firstSolves));
	const tiers = ['Easy', 'Medium', 'Hard'] as const;
	const counts = $derived(tiers.map(difficulty => ({
		difficulty, count: firstSolves.filter(problem => problem.rating?.difficulty === difficulty).length
	})));
	const unrated = $derived(report.period.solved - counts.reduce((sum, tier) => sum + tier.count, 0));
	const highest = $derived(Math.max(0, ...report.trend.map(amount)));
	const step = $derived(metric === 'activeSeconds' ? 300 : metric === 'rating' ? 200 : 2);
	const maximum = $derived(Math.max(step, Math.ceil(highest / step) * step));
	const mid = $derived(Math.floor((report.trend.length - 1) / 2));
	const label = $derived(metrics.find((entry) => entry.key === metric)!.label);

	function amount(day: TrendDay) {
		if (metric === 'rating') return Math.max(0, ...day.firstSolves.map(problem => problem.rating?.score ?? 0));
		return day[metric];
	}

	function dayTitle(day: TrendDay) {
		const value = metric === 'activeSeconds' ? day.recorded ? duration(day.activeSeconds) : 'No time recorded'
			: metric === 'rating' && !amount(day) ? 'No rated first solve' : String(amount(day));
		const solves = day.firstSolves.map(({title, rating}) => rating ? title + ' · ' + rating.difficulty + ' ' + rating.score : title);
		return [formatDay(day.date) + ' · ' + value, ...solves].join('\n');
	}
</script>

<section class="trend" aria-labelledby="activity-trend-title">
	<header>
		<h2 id="activity-trend-title">Activity trend</h2>
		<nav aria-label="Trend period">
			{#each [7,28] as days (days)}
				<a href={reportUrl(report.student.uid, report.date, days)} aria-current={report.days === days ? 'true' : undefined}>{days} days</a>
			{/each}
		</nav>
	</header>
	<div class="metric-picker">
		<label for="trend-metric">Show</label>
		<select id="trend-metric" bind:value={metric}>
			{#each metrics as option (option.key)}<option value={option.key}>{option.label}</option>{/each}
		</select>
	</div>
	<div class="chart" role="img" aria-label={`${label}, ${formatDay(report.trend[0].date)} to ${formatDay(report.date)}. Daily values are in the table below.`}>
		<div class="axis" aria-hidden="true">
			<span>{metric === 'activeSeconds' ? duration(maximum) : maximum}</span>
			<span>{metric === 'activeSeconds' ? duration(maximum / 2) : maximum / 2}</span>
			<span>0</span>
		</div>
		<div class="bars" aria-hidden="true" style:grid-template-columns={`repeat(${report.days}, minmax(0,1fr))`}>
			{#each report.trend as day (day.date)}
				<div class="slot" title={dayTitle(day)}>
					<span class:unrecorded={metric === 'activeSeconds' && !day.recorded} class:selected={day.date === report.date}
						class:missing={metric === 'rating' && !amount(day)}
						style:height={(metric === 'activeSeconds' && !day.recorded ? 0 : 100 * amount(day) / maximum) + '%'}></span>
				</div>
			{/each}
		</div>
		<div class="dates" aria-hidden="true">
			<small>{formatDay(report.trend[0].date,true)}</small><small>{formatDay(report.trend[mid].date,true)}</small><small>{formatDay(report.date,true)}</small>
		</div>
	</div>
	{#if report.period.solved}
		<p class="mix">
			First solves
			{#each counts as tier (tier.difficulty)}
				<span><b>{tier.count}</b> <DifficultyLabel difficulty={tier.difficulty}/></span>
			{/each}
			{#if unrated}<span>{unrated} unrated</span>{/if}
		</p>
	{:else if metric === 'rating'}
		<p class="mix">No first solves in this period.</p>
	{/if}
	<details class="values">
		<summary>{firstSolves.length ? 'Daily values and first solves' : 'Daily values'}</summary>
		<table>
			<thead><tr><th scope="col">Date</th><th scope="col">Active time</th><th scope="col">Submissions</th><th scope="col">First solves</th></tr></thead>
			{#each report.trend.toReversed() as day (day.date)}
				<tbody>
					<tr>
						<th scope="rowgroup"><a href={reportUrl(report.student.uid, day.date, report.days)}>{formatDay(day.date,true)}</a></th>
						<td>{#if day.recorded}{duration(day.activeSeconds)}{:else}<span aria-label="No time recorded">—</span>{/if}</td>
						<td>{day.submissions}</td><td>{day.solved}</td>
					</tr>
					{#if day.firstSolves.length}
						<tr><td class="solves" colspan="4">
							<ul aria-label={'First solves on ' + formatDay(day.date)}>
								{#each day.firstSolves as problem (problem.id)}
									<li><ProblemLink uid={report.student.uid} {problem} event={problem.event} date={day.date}/></li>
								{/each}
							</ul>
						</td></tr>
					{/if}
				</tbody>
			{/each}
		</table>
	</details>
</section>

<style>
	section { min-width:0; }
	header { display:flex; flex-wrap:wrap; gap:.3rem 1rem; align-items:center; justify-content:space-between; }
	h2 { font-size:clamp(1.65rem, 2.8vw, 2.2rem); line-height:1.12; }
	nav { display:flex; border:1px solid var(--line); border-radius:.42rem; overflow:hidden; }
	nav a { display:inline-grid; place-items:center; min-height:36px; padding:0 .65rem; text-decoration:none; font-size:.83rem; font-weight:610; color:var(--muted); }
	nav a[aria-current] { background:var(--soft); color:var(--ink); }
	nav a:focus-visible { outline-offset:-3px; }
	.metric-picker { margin-top:.55rem; display:flex; align-items:center; gap:.45rem; font-size:.85rem; color:var(--muted); }
	select { border:1px solid var(--line); background:var(--panel); color:var(--ink); border-radius:.35rem; padding:.2rem; min-height:32px; }
	.chart { display:grid; grid-template-columns:auto minmax(0,1fr); grid-template-rows:7.75rem auto; column-gap:.45rem; padding:.9rem 0 .2rem; }
	.axis { display:flex; flex-direction:column; align-items:end; justify-content:space-between; color:var(--muted); font:400 .69rem var(--mono); line-height:1; }
	.bars { display:grid; align-content:stretch; border-block:1px solid var(--line); background:linear-gradient(to bottom, transparent calc(50% - .5px), var(--line) calc(50% - .5px), var(--line) calc(50% + .5px), transparent calc(50% + .5px)); }
	.slot { display:flex; justify-content:center; align-items:flex-end; height:100%; }
	.slot span { display:block; width:68%; max-width:2.15rem; min-height:2px; border-radius:.23rem .23rem 0 0; background:var(--sage); }
	.slot .selected { background:var(--link); }
	.slot .unrecorded { background:repeating-linear-gradient(to right,var(--muted) 0 2px, transparent 2px 4px); }
	.slot .missing { min-height:0; }
	.dates { grid-column:2; display:flex; justify-content:space-between; padding-top:.38rem; color:var(--muted); }
	.dates small { font:400 .69rem var(--mono); }
	.mix { display:flex; flex-wrap:wrap; align-items:baseline; gap:.1rem .65rem; margin-top:.55rem; font-size:.82rem; color:var(--muted); }
	.mix b { color:var(--ink); font-variant-numeric:tabular-nums; }
	summary { cursor:pointer; color:var(--link); font-size:.88rem; font-weight:600; width:fit-content; min-height:40px; align-content:center; }
	table { border-collapse:collapse; width:100%; }
	thead, tbody { border-bottom:1px solid var(--line); }
	th, td { font-size:.85rem; font-variant-numeric:tabular-nums; text-align:right; padding:.35rem .15rem; }
	th { font-weight:600; overflow-wrap:normal; }
	th:first-child { text-align:left; }
	.solves { text-align:left; padding-top:0; }
	ul { display:flex; flex-wrap:wrap; gap:.18rem .85rem; list-style:none; padding:0; margin:0; }
	li { min-width:0; }
	td span { color:var(--muted); }
	th a { white-space:nowrap; color:var(--link); text-underline-offset:.18em; }
	@media(any-pointer:coarse) { nav a, select, summary { min-height:44px; } th a { display:inline-flex; align-items:center; min-height:44px; } }
</style>
