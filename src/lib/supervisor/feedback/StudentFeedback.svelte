<script lang="ts">
	import { invalidate } from '$app/navigation';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import type { StudentFeedback } from '#lib/feedback/model.js';
	import FeedbackList from './FeedbackList.svelte';

	let { feedback }: { feedback: Promise<StudentFeedback[] | null> } = $props();
	let limit = $state(8);
</script>

<section aria-labelledby="student-feedback">
	<h2 id="student-feedback">Feedback from Ask</h2>
	{#await feedback}
		<div class="status"><LoadingStatus label="Loading feedback" compact /></div>
	{:then reports}
		{#if !reports}
			<div class="status"><p role="alert">Could not load feedback.</p><button class="button" onclick={() => invalidate('bio:student-feedback')}>Try again</button></div>
		{:else if reports.length}
			<FeedbackList reports={reports.slice(0, limit)} />
			{#if reports.length > limit}<button class="button" type="button" onclick={() => limit += 12}>Show more feedback</button>{/if}
		{:else}<p class="status">No feedback has been captured for this student.</p>{/if}
	{/await}
</section>

<style>
	h2 { font-size: clamp(1.65rem, 2.8vw, 2.2rem); }
	.status { min-height: 2.5rem; margin-top: .55rem; color: var(--muted); }
	button { margin-top: .6rem; }
</style>
