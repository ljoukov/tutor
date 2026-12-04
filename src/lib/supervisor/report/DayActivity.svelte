<script lang="ts">
	import { duration, type Totals } from '#lib/supervisor/report.js';
	import { modes } from './format.js';

	let { totals }: { totals: Totals } = $props();
	const tracked = $derived(totals.trackedDays > 0);
	const total = $derived(modes.reduce((sum, { key }) => sum + (totals.seconds[key] ?? 0), 0));
</script>

<section class="time" aria-labelledby="day-time-title">
	<h2 id="day-time-title">Time breakdown</h2>
	{#if tracked}
		<div class="duration-bar" aria-hidden="true">
			{#each modes as { key, colour } (key)}
				{#if totals.seconds[key] > 0}
					<span style:width={total ? (100 * totals.seconds[key] / total) + '%' : '0%'} style:background={colour}></span>
				{/if}
			{/each}
		</div>
		<dl>
			{#each modes as { key, label, colour } (key)}
				{#if key !== 'evaluating' || totals.seconds.evaluating > 0}
					<div><dt><i aria-hidden="true" style:background={colour}></i>{label}</dt><dd>{duration(totals.seconds[key])}</dd></div>
				{/if}
			{/each}
		</dl>
		<details>
			<summary>How time is counted</summary>
			<p>Thinking estimates time with the editor in focus between edits. Waiting for tests counts as time on the page. After two minutes without interaction, time counts as idle. Away means the site lost focus. A break starts when the student chooses it.</p>
		</details>
	{:else}
		<p class="empty">No time recorded for this day.</p>
	{/if}
</section>

<style>
	h2 { font-size: clamp(1.65rem, 2.8vw, 2.2rem); line-height: 1.12; margin: 0; }
	.duration-bar { display:flex; width:100%; height:.55rem; overflow:hidden; border-radius:1rem; margin:1rem 0 .55rem; background:var(--progress-track); }
	dl { margin:0; }
	dl div { display:flex; align-items:baseline; justify-content:space-between; gap:.5rem; padding:.38rem 0; border-bottom:1px solid var(--line); }
	dl div:last-child { border:0; }
	dt { display:flex; align-items:center; gap:.55rem; }
	dt i { width:.55rem; height:.55rem; border-radius:2px; flex:none; }
	dd { margin:0; font-variant-numeric:tabular-nums; font-weight:620; }
	details { color:var(--muted); margin-top:.3rem; font-size:.86rem; line-height:1.5; }
	summary { width:fit-content; cursor:pointer; min-height:36px; align-content:center; }
	.empty { margin-top:.8rem; color:var(--muted); }
</style>
