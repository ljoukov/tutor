<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import Layers from '@lucide/svelte/icons/layers';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import FeedbackList from '#lib/supervisor/feedback/FeedbackList.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let starting = $state(false);
	let watchUntil = $state(0);
	let requestedAt = $state(0);
	type Dashboard = Awaited<PageProps['data']['dashboard']>;
	let loaded = $state.raw<{ selection: string; value: Dashboard }>();
	const selection = $derived(JSON.stringify([data.theme, data.requestPage]));
	const visible = $derived(loaded?.selection === selection ? loaded.value : undefined);
	$effect(() => {
		const request = data.dashboard;
		const key = selection;
		void request.then((value) => {
			if (request === data.dashboard) loaded = { selection: key, value };
		});
	});
	const format = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
	function details(theme: string | null, index = 0) {
		const query = new URLSearchParams();
		if (theme) query.set('theme', theme);
		if (index) query.set('page', String(index));
		return '/feedback' + (query.size ? '?' + query : '');
	}
	$effect(() => {
		if (watchUntil <= Date.now()) return;
		const request = data.dashboard;
		let current = true;
		let timer: ReturnType<typeof setTimeout>;
		void request.then((dashboard) => {
			if (!current) return;
			if (dashboard && !dashboard.running && (!dashboard.pending || dashboard.failed && dashboard.startedAt >= requestedAt)) {
				watchUntil = 0;
				return;
			}
			timer = setTimeout(() => void invalidate('bio:feedback'), 3500);
		});
		return () => { current = false; clearTimeout(timer); };
	});
</script>

<svelte:head><title>Feedback · BIO Supervisor</title></svelte:head>
<div class="page feedback">
	<header class="title"><h1>Student feedback</h1></header>
	{#if visible === undefined}
		<div class="pending"><LoadingStatus label="Loading feedback" /></div>
	{:else}
		{@const dashboard = visible}
		{#if !dashboard}
			<p role="alert">Could not load feedback.</p>
			<button class="button" type="button" onclick={() => invalidate('bio:feedback')}>Try again</button>
		{:else}
			{@const selected = dashboard.themes.find(({ id }) => id === data.theme)}
			<div class="summary-bar">
				<div>
					<strong>{dashboard.pending} awaiting summary</strong>
					{#if dashboard.completedAt}<span>Last summarized {format.format(dashboard.completedAt)} UTC</span>{/if}
					{#if dashboard.failed && dashboard.pending && !dashboard.running}<span>Last summary attempt did not finish.</span>{/if}
				</div>
				<form method="POST" use:enhance={() => {
					starting = true;
					requestedAt = Date.now() - 1000;
					return async ({ result, update }) => {
						starting = false;
						if (result.type === 'success' && result.data?.queued) watchUntil = Date.now() + 240_000;
						await update({ reset: false });
					};
				}}>
					<button class="button" type="submit" disabled={!dashboard.pending || dashboard.running || starting || watchUntil > Date.now()}>
						<Layers size={16} aria-hidden="true" />
						{dashboard.running || starting || watchUntil > Date.now() ? 'Summarizing…' : 'Summarize new feedback'}
					</button>
				</form>
			</div>
			{#if form?.message}<p class="notice" role="status">{form.message}</p>{/if}
			{#if selected}
				<section class="source-section" aria-labelledby="source-heading">
					<a class="back" href="/feedback">All feedback</a>
					<h2 id="source-heading">{selected.title}</h2>
					<p>{selected.finding}</p><p><strong>Suggested next step</strong> {selected.nextStep}</p>
					<h3>Source reports</h3>
					<FeedbackList reports={dashboard.reports} />
				</section>
			{:else}
				<div class="board">
					<section aria-labelledby="themes-title">
						<h2 id="themes-title">Themes</h2>
						{#if dashboard.themes.length}
							<ul class="themes">
								{#each dashboard.themes as theme (theme.id)}
									<li>
										<h3><a href={details(theme.id)}>{theme.title}</a></h3>
										<p class="counts">{theme.reports} {theme.reports === 1 ? 'report' : 'reports'} from {theme.students} {theme.students === 1 ? 'student' : 'students'}</p>
										<p>{theme.finding}</p><p><strong>Suggested next step</strong> {theme.nextStep}</p>
									</li>
								{/each}
							</ul>
						{:else}<p class="empty">No themes have been summarized yet.</p>{/if}
					</section>
					<section aria-labelledby="inbox-title">
						<h2 id="inbox-title">New feedback</h2>
						{#if dashboard.reports.length}<FeedbackList reports={dashboard.reports} />
						{:else}<p class="empty">No reports awaiting summary.</p>{/if}
					</section>
				</div>
			{/if}
			{#if dashboard.pages > 1}
				<nav class="pages" aria-label="Feedback pages">
					{#if dashboard.page > 0}<a href={details(data.theme, dashboard.page - 1)}>Previous reports</a>{/if}
					{#if dashboard.page + 1 < dashboard.pages}<a href={details(data.theme, dashboard.page + 1)}>More reports</a>{/if}
				</nav>
			{/if}
		{/if}
	{/if}
</div>

<style>
	.feedback { max-width: 1100px; }
	h1 { font-size: clamp(2.2rem, 1.78rem + 1.9vw, 3.25rem); }
	h2 { font-size: clamp(1.65rem, 2.8vw, 2.2rem); }
	.summary-bar, .pending { margin: .85rem 0 1.3rem; padding: .85rem; min-height: 5rem; background: var(--hero); border: 1px solid var(--hero-line); border-radius: .5rem; }
	.summary-bar { display: flex; align-items: center; justify-content: space-between; gap: .65rem; flex-wrap: wrap; }
	.summary-bar > div { display: grid; gap: .18rem; }
	.summary-bar span, .counts, .empty, .notice { color: var(--muted); font-size: .86rem; }
	.summary-bar button { display: inline-flex; align-items: center; gap: .4rem; }
	.board { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 1.2rem clamp(1.1rem, 3.8vw, 3.6rem); align-items: start; }
	.board > section, .source-section { border-top: 2px solid var(--line); padding-top: .7rem; min-width: 0; }
	.themes { list-style: none; margin: .55rem 0 0; padding: 0; }
	.themes li { border-bottom: 1px solid var(--line); padding: .75rem .1rem .85rem; }
	h3 { font-size: 1.12rem; }
	h3 a, .back { color: var(--link); text-underline-offset: .16em; }
	p { margin: .42rem 0; overflow-wrap: anywhere; line-height: 1.46; }
	.source-section h3 { margin-top: 1.15rem; }
	.pages { display: flex; gap: .85rem; margin-top: .7rem; }
	@media (max-width: 720px) { .board { grid-template-columns: 1fr; } }
</style>
