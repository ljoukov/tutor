<script lang="ts">
	import { duration, type ExerciseActivity } from '#lib/supervisor/report.js';
	import { count } from './format.js';

	let { exercises, tracked }: { exercises: ExerciseActivity[]; tracked: boolean } = $props();
	let expanded = $state(false);
	const visible = $derived(expanded ? exercises : exercises.slice(0, 5));
	const mostFailures = $derived(exercises.reduce<ExerciseActivity | null>(
		(highest, row) => row.failedCases > (highest?.failedCases ?? 0) ? row : highest, null
	));
</script>

<section aria-labelledby="exercise-activity-title">
	<h2 id="exercise-activity-title">By exercise</h2>
	{#if tracked && mostFailures}
		<p>{count(mostFailures.failedCases)} of {count(mostFailures.cases)} test {mostFailures.cases === 1 ? 'case' : 'cases'} failed on <strong>{mostFailures.title}</strong>.</p>
	{/if}
	<table aria-label="Activity by exercise">
		<thead><tr>
			<th scope="col">Exercise</th><th scope="col">Active time</th><th scope="col">Runs</th>
			<th scope="col">Tests failed / run</th><th scope="col">Submissions accepted / made</th>
		</tr></thead>
		<tbody>
			{#each visible as row (row.id)}
				<tr>
					<th scope="row"><a href={'https://bio.eviworld.com/practice/' + encodeURIComponent(row.id)} target="_blank" rel="noopener noreferrer"
						aria-label={`${row.title} (opens in a new tab)`}>{row.title}</a></th>
					<td><span aria-hidden="true">Active time</span>{tracked ? duration(row.seconds) : '—'}</td>
					<td><span aria-hidden="true">Runs</span>{tracked ? count(row.runs) : '—'}</td>
					<td><span aria-hidden="true">Tests failed / run</span>{tracked ? count(row.failedCases) + ' / ' + count(row.cases) : '—'}</td>
					<td><span aria-hidden="true">Accepted / submitted</span>{count(row.accepted)} / {count(row.submissions)}</td>
				</tr>
			{/each}
		</tbody>
	</table>
	{#if exercises.length > 5}
		<button type="button" aria-expanded={expanded} onclick={() => expanded = !expanded}>
			{expanded ? 'Show fewer exercises' : 'Show all ' + count(exercises.length) + ' exercises'}
		</button>
	{/if}
</section>

<style>
	h2 { margin:0; font-size:clamp(1.65rem,2.8vw,2.2rem); line-height:1.12; }
	p { margin:.45rem 0 .85rem; font-size:.94rem; line-height:1.45; color:var(--muted); }
	p strong { font-weight:600; color:var(--ink); }
	table { width:100%; margin-top:.6rem; border-collapse:collapse; line-height:1.4; }
	th, td { padding:.62rem .5rem; text-align:right; vertical-align:baseline; border-bottom:1px solid var(--line); }
	thead th { font-size:.8rem; color:var(--muted); font-weight:550; }
	th:first-child { text-align:left; padding-left:0; }
	th:last-child, td:last-child { padding-right:0; }
	tbody th { width:38%; font-weight:600; overflow-wrap:anywhere; }
	td { font-size:.92rem; font-variant-numeric:tabular-nums; }
	td span { display:none; }
	a { color:var(--ink); text-underline-offset:.2em; text-decoration:none; }
	a:hover, a:focus-visible { text-decoration:underline; color:var(--link); }
	button { margin-top:.4rem; border:0; padding:.55rem 0; background:transparent; color:var(--link); font-weight:600; }
	@media(max-width:620px) {
		thead { position:absolute; clip-path:inset(50%); width:1px; height:1px; overflow:hidden; }
		table, tbody { display:block; }
		tbody tr { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.35rem .8rem; padding:.6rem 0; border-bottom:1px solid var(--line); }
		tbody th { grid-column:1 / -1; width:auto; }
		th, td { border:0; padding:0; text-align:left; }
		td span { display:block; font-size:.74rem; color:var(--muted); }
	}
	@media(any-pointer:coarse) { button { min-height:44px; } }
</style>
