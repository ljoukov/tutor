<script lang="ts">
	import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
	import type { Difficulty } from '#lib/curriculum/difficulty.js';
	import { formatDay, localTime, problemUrl } from './format.js';
	import { zoneLabel, type TimelineEvent } from '#lib/supervisor/report.js';

	let { events, uid, date, tracked }: { events: TimelineEvent[]; uid: string; date: string; tracked: boolean } = $props();
	const focusEvents = new Set(['Left BIO','Returned to BIO','Started a break','Ended a break','Reason for leaving']);
	let filter = $state('all');
	let limit = $state(12);
	let tooltipDismissed = $state(false);
	const tooltipPrefix = $props.id();
	const meanings: Record<Difficulty, string> = {
		Easy: 'Direct implementation or a short trace.',
		Medium: 'A modelling choice, a familiar algorithm in a new setting, or interacting rules.',
		Hard: 'A substantial insight, an efficient approach, or tightly interacting constraints.'
	};
	const visible = $derived(filter === 'all' ? events : events.filter((event) => focusEvents.has(event.label)));
</script>

<svelte:window onkeydown={(event) => { if (event.key === 'Escape') tooltipDismissed = true; }} />

<section aria-labelledby="session-timeline-title">
	<header>
		<h2 id="session-timeline-title">Timeline</h2>
		{#if events.length}
			<select aria-label="Timeline events" bind:value={filter} onchange={() => limit=12}>
				<option value="all">All events</option>
				<option value="breaks">Breaks &amp; returns</option>
			</select>
		{/if}
	</header>
	{#if events.length && !tracked && !events.some(({ kind }) => kind)}
		<p class="missing">Run and edit history is unavailable for <time datetime={date}>{formatDay(date, true)}</time>.</p>
	{/if}
	{#if visible.length}
		<ol>
			{#each visible.slice(0,limit) as event, index (event.id)}
				{@const tooltipId = tooltipPrefix + '-difficulty-' + index}
				<li>
					<time datetime={new Date(event.at).toISOString()} title={zoneLabel(event.offset)}>{localTime(event.at, event.offset)}</time>
					<span class="event">
						<strong>{event.label}</strong>
						{#if event.subject && event.problemId}
							<!-- svelte-ignore a11y_no_static_element_interactions (The group only restores the tooltip on hover; its link has keyboard access.) -->
							<span class="problem" onpointerenter={() => { tooltipDismissed = false; }}>
								<a href={problemUrl(uid, event.problemId, event.id, date)} aria-describedby={event.difficulty ? tooltipId : undefined}
									onfocus={() => { tooltipDismissed = false; }}>{event.subject}</a>
								{#if event.difficulty}
									<span class="badge"><DifficultyLabel difficulty={event.difficulty} compact /></span>
									<span id={tooltipId} class="tooltip" role="tooltip" hidden={tooltipDismissed}>
										<strong>{event.difficulty}</strong>
										<span>{meanings[event.difficulty]}</span>
										{#if event.topic}<span class="topic">Topic · {event.topic}</span>{/if}
									</span>
								{/if}
							</span>
						{:else if event.subject}<span class="subject">{event.subject}</span>{/if}
					</span>
					{#if event.detail}<span class="detail">{event.detail}</span>{/if}
				</li>
			{/each}
		</ol>
		{#if visible.length > limit}
			<button class="button more" onclick={() => limit += 24}>Show more events</button>
		{/if}
	{:else}
		<p class="empty">{filter === 'all' ? 'No events recorded for this day.' : 'No breaks or returns recorded for this day.'}</p>
	{/if}
</section>

<style>
	header { display:flex; justify-content:space-between; gap:.5rem; flex-wrap:wrap; align-items:center; margin-bottom:.65rem; }
	h2 { font-size:clamp(1.65rem, 2.8vw, 2.2rem); }
	select { padding:.45rem .4rem; border-radius:.36rem; border:1px solid var(--line); color:var(--ink); background:var(--panel); font-size:.85rem; }
	ol { list-style:none; margin:0; padding:0; border-top:1px solid var(--line); }
	li { display:grid; grid-template-columns:5.3rem 1fr minmax(5rem,auto); align-items:baseline; gap:.35rem .7rem; padding:.52rem .15rem; border-bottom:1px solid var(--line); }
	li time { font:400 .82rem var(--mono); color:var(--muted); }
	.event { display:flex; flex-wrap:wrap; gap:.1rem .7rem; align-items:baseline; line-height:1.46; }
	.event strong { font-weight:600; }
	.subject, .detail, .empty { color:var(--muted); }
	.missing { margin:0 0 .65rem; color:var(--muted); font-size:.89rem; }
	.subject, .detail { font-size:.89rem; overflow-wrap:anywhere; }
	.problem { position:relative; display:inline-flex; flex-wrap:wrap; gap:.15rem .3rem; align-items:baseline; min-width:0; }
	.problem a { overflow-wrap:anywhere; }
	.tooltip { display:none; position:absolute; inset:100% auto auto 0; z-index:3; width:max-content; max-width:16rem;
		gap:.2rem; padding:.55rem .7rem; border:1px solid var(--line); border-radius:.38rem; background:var(--panel); color:var(--ink);
		box-shadow:var(--shadow); font-size:.8rem; line-height:1.4; }
	.topic { color:var(--muted); }
	.detail { text-align:right; }
	.more { margin-top:.7rem; font-size:.88rem; }
	@media(width > 820px) { .problem:is(:hover,:has(a:focus-visible)) .tooltip:not([hidden]) { display:grid; } }
	@media(width <= 820px) { .badge { display:none; } }
	@media(max-width:520px) {
		li { grid-template-columns:4.1rem minmax(0,1fr); gap:.1rem .45rem; }
		li time { font-size:.73rem; }
		.event { display:grid; }
		.detail { grid-column:2; text-align:left; }
	}
	@media(any-pointer:coarse) { select { min-height:44px; } }
</style>
