<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { activeSeconds, duration, moveDay, type StudentReport } from '#lib/supervisor/report.js';
	import { count, formatDay, offsetDescription, reportUrl } from './format.js';
	import DayActivity from './DayActivity.svelte';
	import ActivityTrend from './ActivityTrend.svelte';
	import EventTimeline from './EventTimeline.svelte';
	import ExerciseActivity from './ExerciseActivity.svelte';
	import ReportTotals from './ReportTotals.svelte';

	let { report }: { report: StudentReport } = $props();
	const today = $derived(report.date === report.today);
	const student = $derived(report.student);
	const tracked = $derived(report.day.trackedDays > 0);
	const root = $derived('/supervisor/' + encodeURIComponent(student.uid));
	const rosterUrl = $derived('/supervisor' + (today ? '' : '?date=' + report.date));
</script>

<div class="report-page page">
	<header class="identity">
		<a class="back" href={rosterUrl}><ArrowLeft size={15} aria-hidden="true"/> Students</a>
		<h1>{student.name}</h1>
		{#if student.email}<p>{student.email}</p>{/if}
	</header>
	<section class="day" aria-labelledby="day-title">
		<div class="day-head">
			<div>
				<h2 id="day-title">{today ? 'Today' : formatDay(report.date)}</h2>
				<p>{#if today}<time datetime={report.date}>{formatDay(report.date)}</time> · {/if}{offsetDescription(report.offset)}</p>
			</div>
			<div class="date-controls">
				<a href={reportUrl(student.uid, moveDay(report.date, -1), report.days)} aria-label="Previous day" title="Previous day"><ChevronLeft size={18} aria-hidden="true"/></a>
				<form method="GET" action={root}>
					<input type="date" aria-label="Report date" name="date" required max={report.today} value={report.date}/>
					{#if report.days !== 7}<input type="hidden" name="days" value={report.days}/>{/if}
					<button type="submit" aria-label="Show date" title="Show date"><ArrowRight size={15} aria-hidden="true"/></button>
				</form>
				{#if report.date < report.today}
					<a href={reportUrl(student.uid, moveDay(report.date, 1), report.days)} aria-label="Next day" title="Next day"><ChevronRight size={18} aria-hidden="true"/></a>
				{:else}
					<button type="button" aria-label="Next day" disabled><ChevronRight size={18} aria-hidden="true"/></button>
				{/if}
				{#if !today}<a class="today" href={reportUrl(student.uid,null,report.days)}>Today</a>{/if}
			</div>
		</div>
		<dl class="key-figures">
			<div><dt>Active time</dt><dd>{tracked ? duration(activeSeconds(report.day)) : '—'}</dd></div>
			<div><dt>Code runs</dt><dd>{tracked ? count(report.day.counts.run) : '—'}</dd></div>
			<div><dt>Submissions</dt><dd>{count(report.day.submissions)}</dd></div>
			<div><dt>First solves</dt><dd>{count(report.day.solved)}</dd></div>
		</dl>
	</section>
	<div class="signals">
		<ActivityTrend {report}/>
		<DayActivity totals={report.day}/>
	</div>
	{#if report.exercises.length}
		<div class="block">
			{#key student.uid + ':' + report.date}<ExerciseActivity exercises={report.exercises} {tracked}/>{/key}
		</div>
	{/if}
	<div class="block"><ReportTotals {report}/></div>
	<div class="block">
		{#key student.uid + ':' + report.date}<EventTimeline events={report.timeline}/>{/key}
	</div>
</div>

<style>
	.report-page { max-width:1100px; overflow-wrap:anywhere; padding-top:clamp(1rem,3.6vw,2.6rem); }
	.identity { margin-bottom:clamp(1rem,2.4vw,1.75rem); }
	.back { display:inline-flex; align-items:center; gap:.35rem; min-height:36px; margin-bottom:.45rem; color:var(--link); font-size:.9rem; font-weight:600; text-decoration:none; }
	.back:hover, .today:hover { text-decoration:underline; text-underline-offset:.2em; }
	h1 { max-width:100%; overflow-wrap:anywhere; font-size:clamp(2.2rem,1.78rem + 1.9vw,3.25rem); }
	.identity p { overflow-wrap:anywhere; color:var(--muted); font-size:.96rem; line-height:1.5; margin-top:.35rem; }
	.day { padding:clamp(.9rem,2.6vw,1.8rem); border:1px solid var(--hero-line); border-radius:.65rem; color:var(--hero-ink); background:var(--hero); }
	.day-head, .date-controls, .date-controls form { display:flex; align-items:center; }
	.day-head { justify-content:space-between; gap:.65rem 1rem; flex-wrap:wrap; }
	.day-head h2 { font-size:clamp(1.65rem,1.4rem + 1.4vw,2.25rem); }
	.day-head p { font-size:.85rem; line-height:1.5; margin-top:.2rem; color:var(--muted); }
	.date-controls { gap:.2rem; flex-wrap:wrap; min-width:0; max-width:100%; }
	.date-controls a, .date-controls button { display:inline-grid; place-items:center; min-height:38px; min-width:36px; border:1px solid var(--line); border-radius:.35rem; color:var(--ink); background:var(--panel); text-decoration:none; }
	.date-controls form { min-width:0; max-width:100%; border:1px solid var(--line); border-radius:.35rem; background:var(--panel); }
	.date-controls input { display:block; min-width:0; width:8.7rem; max-width:100%; min-height:36px; padding:0 .32rem; border:none; border-radius:.35rem; color:var(--ink); background:var(--panel); font-size:.88rem; }
	.date-controls form button { flex:none; min-height:36px; min-width:30px; color:var(--link); border:0; border-left:1px solid var(--line); border-top-left-radius:0; border-bottom-left-radius:0; }
	.date-controls button:disabled { opacity:.42; cursor:default; }
	.date-controls .today { padding-inline:.45rem; font-size:.85rem; }
	.key-figures { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); margin:1.1rem 0 0; padding-top:.95rem; border-top:1px solid var(--hero-line); gap:.65rem; }
	.key-figures div { display:flex; flex-direction:column-reverse; align-items:flex-start; gap:.26rem; }
	.key-figures dt { font-size:.87rem; color:var(--muted); }
	.key-figures dd { margin:0; font:520 clamp(1.85rem,3.5vw,2.85rem)/1 var(--display); font-variant-numeric:tabular-nums; }
	.signals { display:grid; grid-template-columns:minmax(0,1.35fr) minmax(0,1fr); align-items:start; gap:clamp(1.2rem,4vw,3.6rem); margin-top:clamp(1.4rem,3.2vw,2.25rem); }
	.block { border-top:1px solid var(--line); margin-top:clamp(1rem,2.3vw,1.8rem); padding-top:clamp(1rem,2.3vw,1.6rem); }
	@media(max-width:720px) { .signals { grid-template-columns:minmax(0,1fr); } }
	@media(max-width:520px) {
		.key-figures { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.9rem .6rem; }
		.date-controls { justify-content:flex-start; width:100%; }
		.date-controls input { width:7.6rem; }
	}
	@media(any-pointer:coarse) {
		.back, .date-controls input, .date-controls button, .date-controls a, .date-controls form button { min-height:44px; }
		.date-controls > a:not(.today), .date-controls button, .date-controls form button { min-width:44px; }
	}
</style>
