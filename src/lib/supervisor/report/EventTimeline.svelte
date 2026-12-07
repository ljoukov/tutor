<script lang="ts">
	import { localTime, problemUrl } from './format.js';
	import { zoneLabel, type TimelineEvent } from '#lib/supervisor/report.js';

	let { events, uid, date }: { events: TimelineEvent[]; uid: string; date: string } = $props();
	const focusEvents = new Set(['Left BIO','Returned to BIO','Started a break','Ended a break','Reason for leaving']);
	let filter = $state('all');
	let limit = $state(12);
	const visible = $derived(filter === 'all' ? events : events.filter((event) => focusEvents.has(event.label)));
</script>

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
	{#if visible.length}
		<ol>
			{#each visible.slice(0,limit) as event (event.id)}
				<li>
					<time datetime={new Date(event.at).toISOString()} title={zoneLabel(event.offset)}>{localTime(event.at, event.offset)}</time>
					<span class="event">
						<strong>{event.label}</strong>
						{#if event.subject && event.problemId}
							<a href={problemUrl(uid, event.problemId, event.id, date)}>{event.subject}</a>
						{:else if event.subject}<span>{event.subject}</span>{/if}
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
	time { font:400 .82rem var(--mono); color:var(--muted); }
	.event { display:flex; flex-wrap:wrap; gap:.1rem .7rem; align-items:baseline; line-height:1.46; }
	.event strong { font-weight:600; }
	.event span, .detail, .empty { color:var(--muted); }
	.event span, .detail { font-size:.89rem; overflow-wrap:anywhere; }
	.detail { text-align:right; }
	.more { margin-top:.7rem; font-size:.88rem; }
	@media(max-width:520px) {
		li { grid-template-columns:4.1rem minmax(0,1fr); gap:.1rem .45rem; }
		time { font-size:.73rem; }
		.event { display:grid; }
		.detail { grid-column:2; text-align:left; }
	}
	@media(any-pointer:coarse) { select { min-height:44px; } }
</style>
