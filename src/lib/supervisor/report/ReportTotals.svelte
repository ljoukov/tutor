<script lang="ts">
	import { activeSeconds, duration, onPageSeconds, type StudentReport, type Totals } from '#lib/supervisor/report.js';
	import { count, formatDay, modes } from './format.js';

	let { report }: { report: StudentReport } = $props();
	const tabs = ['Activity', 'Time', 'Runs', 'Submissions'] as const;
	type Tab = typeof tabs[number];
	type Row = { label: string; value: (totals: Totals) => number; independent?: boolean; time?: boolean };
	const outcomes = [
		['passed', 'Passed'], ['wrong-answer', 'Wrong answer'], ['syntax-error', 'Syntax error'],
		['runtime-error', 'Runtime error'], ['timeout', 'Timed out'], ['stopped', 'Stopped'], ['runner-error', 'Runner error']
	] as const;
	const rows: Record<Tab, Row[]> = {
		Activity: [
			{label: 'Solved for the first time', value: t => t.solved, independent: true},
			{label: 'Accepted submissions', value: t => t.accepted, independent: true},
			{label: 'Saved submissions', value: t => t.submissions, independent: true},
			{label: 'Runs', value: t => t.counts.run},
			{label: 'Edits', value: t => t.edits},
			{label: 'Characters added', value: t => t.inserted},
			{label: 'Characters removed', value: t => t.deleted},
			{label: 'Ask opened', value: t => t.counts.askOpen},
			{label: 'Questions sent to Ask', value: t => t.counts.askTurn},
			{label: 'Switched away from BIO', value: t => t.counts.interruption},
			{label: 'Returns', value: t => t.counts.return},
			{label: 'Reasons given on return', value: t => t.counts.returnReason},
			{label: 'Breaks started', value: t => t.counts.breakStart},
			{label: 'Breaks ended', value: t => t.counts.breakEnd}
		],
		Time: [
			{label: 'On page', value: onPageSeconds, time: true},
			{label: 'Active time', value: activeSeconds, time: true},
			...modes.map(({ key, label }) => ({ label, value: (t: Totals) => t.seconds[key] ?? 0, time: true })),
			{label: 'Days recorded', value: t => t.trackedDays, independent: true}
		],
		Runs: [
			{label: 'Total runs', value: t => t.counts.run},
			{label: 'Test cases run', value: t => t.runCases},
			{label: 'Failed test cases', value: t => t.failedRunCases},
			...outcomes.map(([key, label]) => ({label, value: (t: Totals) => t.runOutcomes[key] ?? 0}))
		],
		Submissions: [
			{label: 'Saved submissions', value: t => t.submissions, independent: true},
			{label: 'Accepted submissions', value: t => t.accepted, independent: true},
			{label: 'Solved for the first time', value: t => t.solved, independent: true},
			{label: 'Submit actions recorded', value: t => t.counts.submit},
			{label: 'Test cases run', value: t => t.submitCases},
			{label: 'Failed test cases', value: t => t.failedSubmitCases},
			...outcomes.map(([key, label]) => ({label, value: (t: Totals) => t.submitOutcomes[key] ?? 0}))
		]
	};
	const id = $props.id();
	let selected = $state<Tab>('Activity');
	const periods = $derived([report.day, report.period, report.lifetime]);
	function switchTab(event: KeyboardEvent, index: number) {
		const destinations: Record<string, number> = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 };
		const next = destinations[event.key];
		if (next === undefined) return;
		event.preventDefault();
		selected = tabs[next];
		document.getElementById(`${id}-${selected}`)?.focus();
	}
</script>

<section class="totals" aria-labelledby={`${id}-heading`}>
	<header>
		<h2 id={`${id}-heading`}>Totals</h2>
		<div class="tabs" role="tablist" aria-label="Compare totals">
			{#each tabs as tab, index (tab)}
				<button type="button" role="tab" id={`${id}-${tab}`} aria-selected={selected === tab} aria-controls={`${id}-table`} tabindex={selected === tab ? 0 : -1} onclick={() => selected = tab} onkeydown={event => switchTab(event, index)}>{tab}</button>
			{/each}
		</div>
	</header>
	<div class="table-scroll" role="tabpanel" tabindex="0" id={`${id}-table`} aria-labelledby={`${id}-${selected}`}>
		<table>
			<caption class="sr-only">{selected} for {formatDay(report.date)}, the {report.days} days ending on that date and all time</caption>
			<thead><tr><th scope="col">Measure</th><th scope="col">{formatDay(report.date, true)}</th><th scope="col">{report.days} days</th><th scope="col">All time</th></tr></thead>
			<tbody>
				{#each rows[selected] as row (row.label)}
					<tr><th scope="row">{row.label}</th>
						{#each periods as totals}
							<td>{#if row.independent || totals.trackedDays > 0}{row.time ? duration(row.value(totals)) : count(row.value(totals))}{:else}<span class="missing" aria-hidden="true">—</span><span class="sr-only">No activity recorded</span>{/if}</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	{#if periods.some(t => !t.trackedDays)}<p class="note">A dash means activity tracking has no records for that period. Saved submissions include earlier attempts.</p>{/if}
</section>

<style>
	.totals { min-width: 0; }
	.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
	header { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: .4rem 1rem; }
	h2 { margin: 0; font-size: clamp(1.65rem, 2.8vw, 2.2rem); line-height: 1.12; }
	.tabs { display: inline-flex; flex-wrap: wrap; gap: .1rem; }
	button { background: transparent; border: 0; color: var(--muted); font: inherit; font-size: .88rem; cursor: pointer; border-radius: .3rem; padding: .4rem .55rem; min-height: 38px; }
	button[aria-selected='true'] { background: var(--hover); color: var(--ink); font-weight: 650; }
	button:hover { color: var(--ink); }
	.table-scroll { overflow-x: auto; margin-top: .6rem; }
	table { width: 100%; border-collapse: collapse; color: var(--ink); font-size: .94rem; line-height: 1.4; }
	th,td { padding: .47rem .4rem; text-align: right; vertical-align: baseline; }
	th:first-child { padding-inline-start: 0; text-align: left; }
	th:last-child, td:last-child { padding-inline-end: 0; }
	thead th { color: var(--muted); font-size: .83rem; font-weight: 600; white-space: nowrap; border-bottom: 1px solid var(--line); }
	tbody th { overflow-wrap: anywhere; font-weight: 450; }
	tbody tr + tr { border-top: 1px solid var(--line); }
	td { font-variant-numeric: tabular-nums; white-space: nowrap; }
	.missing,.note { color: var(--muted); }
	.note { margin: .65rem 0 0; font-size: .83rem; line-height: 1.5; }
	@media (max-width: 460px) {
		header { display: block; }
		.tabs { margin-top: .35rem; }
		th,td { padding-inline: .23rem; }
		table { font-size: .86rem; }
	}
	@media (any-pointer: coarse) { button { min-height: 44px; } }
</style>
