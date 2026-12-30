<script lang="ts">
	import { invalidate } from '$app/navigation';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import { activeSeconds, duration, moveDay, type StudentIdentity, type StudentReport } from '#lib/supervisor/report.js';
	import { count, formatDay, offsetDescription, problemUrl, reportUrl } from './format.js';
	import LearningReview from './LearningReview.svelte';
	import CodingProgress from './CodingProgress.svelte';
	import type { SupervisorProgress } from '#lib/server/supervisor-reports.js';
	import type { readPaperResults } from '#lib/server/paper-results.js';
	import type { WrittenResult } from '#lib/progress/text-completion.js';
	import type { QualityEntry } from '#lib/supervisor/code-quality.js';
	import type { SupervisorAnalysis } from '#lib/server/supervisor-analysis.js';
	import DayActivity from './DayActivity.svelte';
	import ActivityTrend from './ActivityTrend.svelte';
	import EventTimeline from './EventTimeline.svelte';
	import ExerciseActivity from './ExerciseActivity.svelte';
	import StudentFeedbackPanel from '#lib/supervisor/feedback/StudentFeedback.svelte';
	import type { StudentFeedback } from '#lib/feedback/model.js';
	import StudentStreaks from './StudentStreaks.svelte';
	import ReportTotals from './ReportTotals.svelte';

	let { student, date, today, days, report, analysis, quality, feedback, progress, paperMarks, written }: {
		student: StudentIdentity;
		date: string | null;
		today: string | null;
		days: 7 | 28;
		report: Promise<StudentReport | null>;
		analysis: Promise<SupervisorAnalysis | null>;
		quality: Promise<QualityEntry[] | null>;
		feedback?: Promise<StudentFeedback[] | null>;
		progress: Promise<SupervisorProgress | null>;
		paperMarks: ReturnType<typeof readPaperResults>;
		written: Promise<WrittenResult[] | null>;
	} = $props();
	const root = $derived('/student/' + encodeURIComponent(student.uid));
	const rosterUrl = '/';
	const metrics = ['Active time', 'Code runs', 'Submissions', 'First solves'];
	let loaded = $state.raw<{ request: typeof report; value: StudentReport | null }>();
	let lastPoints = $state.raw<{ uid: string; points: number }>();
	const detail = $derived(loaded?.request === report ? loaded.value : undefined);
	const points = $derived(detail?.points ?? (lastPoints?.uid === student.uid ? lastPoints.points : undefined));
	$effect(() => {
		const request = report;
		void request.then((value) => {
			if (request !== report) return;
			loaded = { request, value };
			if (value) lastPoints = { uid: value.student.uid, points: value.points };
		});
	});

	function figures(detail: StudentReport | null | undefined) {
		if (!detail) return ['—', '—', '—', '—'];
		const tracked = detail.day.trackedDays > 0;
		return [
			tracked ? duration(activeSeconds(detail.day)) : '—',
			tracked ? count(detail.day.counts.run) : '—',
			count(detail.day.submissions),
			count(detail.day.solved)
		];
	}
</script>

{#snippet dayPanel(detail?: StudentReport | null)}
	{@const day = detail?.date ?? date ?? today}
	{@const current = detail?.today ?? today}
	{@const isToday = !day || day === current}
	{@const values = figures(detail)}
	<section class="day" aria-labelledby="day-title">
		<div class="day-head">
			<div>
				<h2 id="day-title">{isToday ? 'Today' : formatDay(day)}</h2>
				<p>{#if isToday && day}<time datetime={day}>{formatDay(day)}</time> · {/if}{offsetDescription(detail ? detail.offset : student.offset)}</p>
			</div>
			<div class="date-controls">
				{#if day}
					<a href={reportUrl(student.uid, moveDay(day, -1), days)} aria-label="Previous day" title="Previous day"><ChevronLeft size={18} aria-hidden="true"/></a>
				{:else}
					<button type="button" aria-label="Previous day" disabled><ChevronLeft size={18} aria-hidden="true"/></button>
				{/if}
				<form method="GET" action={root}>
					<input type="date" aria-label="Report date" name="date" required max={current ?? undefined} value={day ?? ''}/>
					{#if days !== 7}<input type="hidden" name="days" value={days}/>{/if}
					<button type="submit" aria-label="Show date" title="Show date"><ArrowRight size={15} aria-hidden="true"/></button>
				</form>
				{#if day && current && day < current}
					<a href={reportUrl(student.uid, moveDay(day, 1), days)} aria-label="Next day" title="Next day"><ChevronRight size={18} aria-hidden="true"/></a>
				{:else}
					<button type="button" aria-label="Next day" disabled><ChevronRight size={18} aria-hidden="true"/></button>
				{/if}
				{#if !isToday}<a class="today" href={reportUrl(student.uid,null,days)}>Today</a>{/if}
			</div>
		</div>
		<dl class="key-figures">
			{#each metrics as metric, i (metric)}
				<div><dt>{metric}</dt><dd>
					{#if detail === undefined}<span class="placeholder figure" aria-hidden="true"></span>{:else}{values[i]}{/if}
				</dd></div>
			{/each}
		</dl>
	</section>
{/snippet}

<div class="report-page page">
	<header class="identity">
		<a class="back" href={rosterUrl}><ArrowLeft size={15} aria-hidden="true"/> Students</a>
		<div class="profile-heading">
			<div>
				<h1>{student.name}</h1>
				{#if student.email}<p>{student.email}</p>{/if}
			</div>
			<dl class="profile-xp" aria-busy={points === undefined && detail === undefined}>
				<dt>Total XP</dt>
				<dd>
					{#if points !== undefined}{count(points)}
					{:else if detail === undefined}<span class="placeholder figure" aria-hidden="true"></span>
					{:else}<span aria-label="XP unavailable">—</span>{/if}
				</dd>
			</dl>
		</div>
		<div class="review-links">
			<a class="review-link" href="#coding-progress">Round One progress</a>
			<a class="review-link" href="#code-quality">Code quality</a>
			<a class="review-link" href="#learning-review">Learning review</a>
			{#if feedback}<a class="review-link" href="#student-feedback">Feedback</a>{/if}
			<a class="review-link" href={problemUrl(student.uid, 'general-ask', undefined, date)}>General Ask</a>
		</div>
	</header>
	{@render dayPanel(detail)}
	<StudentStreaks streaks={detail === null ? null : detail?.streaks} uid={student.uid} {days}
		date={detail?.date ?? date ?? today} today={detail?.today ?? today} />
	{#if detail === undefined}
		<div class="signals pending">
			<section aria-hidden="true">
				<h2>Activity trend</h2>
				<div class="placeholder chart-placeholder"></div>
			</section>
			<section aria-hidden="true">
				<h2>Time breakdown</h2>
				<div class="placeholder breakdown-placeholder"></div>
			</section>
			<div class="loading-message"><LoadingStatus label="Loading student activity" compact /></div>
		</div>
	{:else if detail}
		<div class="signals">
			<ActivityTrend report={detail}/>
			<DayActivity totals={detail.day}/>
		</div>
		{#if detail.exercises.length}
			<div class="block">
				{#key student.uid + ':' + detail.date}<ExerciseActivity uid={student.uid} date={detail.date} exercises={detail.exercises} tracked={detail.day.trackedDays > 0}/>{/key}
			</div>
		{/if}
		<div class="block"><ReportTotals report={detail}/></div>
		<div class="block">
			{#key student.uid + ':' + detail.date}<EventTimeline uid={student.uid} date={detail.date} events={detail.timeline} tracked={detail.day.trackedDays > 0}/>{/key}
		</div>
	{:else}
		<div class="empty"><p role="alert">Could not load student activity.</p><button class="button" type="button" onclick={() => invalidate('bio:supervisor-report')}>Try again</button></div>
	{/if}
	<div class="block">
		{#key student.uid}<CodingProgress uid={student.uid} {date} {progress} {paperMarks} {written} />{/key}
	</div>
	<div class="block">
		{#key student.uid}<LearningReview {analysis} {quality} uid={student.uid} {date} />{/key}
	</div>
	{#if feedback}<div class="block"><StudentFeedbackPanel {feedback} /></div>{/if}
</div>

<style>
	.report-page { max-width:1100px; overflow-wrap:anywhere; padding-top:clamp(1rem,3.6vw,2.6rem); }
	.identity { margin-bottom:clamp(1rem,2.4vw,1.75rem); }
	.back { display:inline-flex; align-items:center; gap:.35rem; min-height:36px; margin-bottom:.45rem; color:var(--link); font-size:.9rem; font-weight:600; text-decoration:none; }
	.back:hover, .today:hover { text-decoration:underline; text-underline-offset:.2em; }
	h1 { max-width:100%; overflow-wrap:anywhere; font-size:clamp(2.2rem,1.78rem + 1.9vw,3.25rem); }
	.profile-heading { display:flex; align-items:flex-start; justify-content:space-between; gap:.85rem; }
	.profile-xp { display:flex; flex-direction:column-reverse; align-items:flex-end; gap:.18rem; flex:none; min-width:4.5rem; margin:0; }
	.profile-xp dt { color:var(--muted); font-size:.82rem; }
	.profile-xp dd { margin:0; color:var(--ink); font:540 clamp(1.55rem,3.1vw,2.25rem)/1 var(--display); font-variant-numeric:tabular-nums; }
	.review-links { display:flex; flex-wrap:wrap; gap:.9rem; }
	.review-link { display:inline-flex; min-height:36px; align-items:center; font-size:.9rem; color:var(--link); }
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
	.placeholder { display:block; border-radius:.32rem; background:var(--progress-track); }
	.figure { width:3rem; height:.78em; margin-block:.11em; }
	.pending { position:relative; }
	.pending h2 { font-size:clamp(1.65rem,2.8vw,2.2rem); line-height:1.12; }
	.chart-placeholder { height:9.85rem; margin-top:2.2rem; }
	.breakdown-placeholder { height:11rem; margin-top:1rem; }
	.loading-message { position:absolute; inset:0; display:grid; place-items:center; background:color-mix(in srgb,var(--paper) 65%,transparent); }
	.empty { display:flex; align-items:center; flex-wrap:wrap; gap:.7rem; margin-top:1.4rem; color:var(--muted); }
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
