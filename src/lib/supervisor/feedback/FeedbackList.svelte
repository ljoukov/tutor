<script lang="ts">
	import { feedbackLabels, type StudentFeedback } from '#lib/feedback/model.js';
	import { problemUrl, reportUrl } from '../report/format.js';

	let { reports }: { reports: (StudentFeedback & { name?: string })[] } = $props();
	const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
</script>

<ul class="reports">
	{#each reports as report (report.id)}
		{@const date = new Date(report.at)}
		<li>
			<header><strong>{feedbackLabels[report.kind]}</strong><time datetime={date.toISOString()}>{day.format(date)}</time></header>
			<p>{report.summary}</p>
			<div class="links">
				{#if report.name}<a href={reportUrl(report.learnerId, null, 7)}>{report.name}</a>{/if}
				<a href={problemUrl(report.learnerId, report.scope.split('/')[1] ?? 'general-ask', 'ask-' + report.turnId)}>View Ask message</a>
			</div>
		</li>
	{/each}
</ul>

<style>
	.reports { list-style: none; margin: .65rem 0 0; padding: 0; border-top: 1px solid var(--line); }
	li { padding: .8rem .1rem; border-bottom: 1px solid var(--line); }
	header, .links { display: flex; flex-wrap: wrap; gap: .3rem .7rem; align-items: baseline; }
	header { justify-content: space-between; }
	strong { font-weight: 650; color: var(--sage); font-size: .87rem; }
	time { color: var(--muted); font: .75rem var(--mono); }
	p { margin: .32rem 0 .4rem; overflow-wrap: anywhere; line-height: 1.45; }
	.links { font-size: .84rem; }
	.links a { color: var(--link); text-underline-offset: .16em; }
</style>
