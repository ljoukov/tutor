<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import type { ProgressOverview } from '#lib/progress/overview.js';
	import { mixedCheck } from '#lib/progress/round-one.js';
	import { getProgress } from '#lib/progress/context.svelte.js';

	let { overview, loading }: { overview: ProgressOverview; loading: boolean } = $props();
	const id = $props.id();
	const practice = getProgress();
	const check = $derived(!loading && mixedCheck(overview.tracks.flatMap(track => track.skills), practice.progress));
	const totals = $derived(overview.techniques);
</script>

<section aria-labelledby={id} class="overview" aria-busy={loading}>
	<div class="summary">
		<h2 {id}>Round One practice</h2>
		<div class="solves">
			{#if loading}<LoadingStatus label="Loading progress…" compact />
			{:else}
				<span>{overview.solved} coding {overview.solved === 1 ? 'problem' : 'problems'} solved</span>
				{#if overview.steps}<small>Includes {overview.steps} {overview.steps === 1 ? 'stepping stone' : 'stepping stones'}</small>{/if}
			{/if}
		</div>
		<a class="check" href={check ? check.href : '/'}>{check ? 'Try a mixed check' : 'Continue practice'} <ArrowRight size={16} aria-hidden="true" /></a>
	</div>
	<div class="techniques">
		<h3>Techniques</h3>
		<dl>
			{#each [['Practised', totals.practised], ['On my own', totals.solo], ['Used again', totals.transfer]] as [label, value]}
				<div>
					<dt>{label}</dt>
					<dd class:waiting={loading} aria-hidden={loading}>{value}</dd>
				</div>
			{/each}
		</dl>
		<details>
			<summary>How these count</summary>
			<p><b>Practised</b> means you solved a full problem or got a written answer right. Stepping stones count only towards problems solved.</p>
			<p><b>On my own</b> means you passed a fresh check without hints or help. A mixed check hides the topic until you finish.</p>
			<p><b>Used again</b> means you did it independently on a different kind of problem at least 24 hours later.</p>
			<p>Each count includes the next one. One problem can test several techniques. Timed papers have separate marks.</p>
		</details>
	</div>
</section>

<style>
	.overview { display:grid; grid-template-columns: 1fr 1.5fr; gap:1rem clamp(1rem,4vw,3.5rem); padding:clamp(1rem,3vw,1.75rem); background:var(--hero); border:1px solid var(--hero-line); border-radius:.65rem; }
	h2 { font-size:clamp(1.5rem,3vw,2rem); }
	.solves { margin-top:.25rem; min-height:3.5rem; color:var(--hero-muted); line-height:1.5; }
	.solves span, small { display:block; }
	.check { display:inline-flex; justify-content:center; min-width:12rem; align-items:center; gap:.55rem; min-height:44px; padding:.5rem .9rem; background:var(--accent); color:var(--on-accent); text-decoration:none; font-size:.95rem; border-radius:.38rem; font-weight:620; }
	.check:hover { background:var(--accent-hover); }
	h3 { font-size:.93rem; font-weight:600; }
	dl { display:grid; grid-template-columns:repeat(3,1fr); margin:.4rem 0 0; }
	dl > div { display:flex; flex-direction:column-reverse; }
	dl > div + div { border-left:1px solid var(--hero-line); padding-left:clamp(.5rem,2.2vw,1.75rem); }
	dd { font:580 clamp(2rem,4vw,2.75rem)/1.15 var(--display); font-variant-numeric:tabular-nums; margin:0; }
	dt { color:var(--hero-muted); font-size:clamp(.8rem,2.8vw,.94rem); }
	.waiting { color:transparent; background:var(--line); width:1.2em; border-radius:.22rem; clip-path:inset(.12em 0 round .22rem); }
	details { margin-top:.45rem; font-size:.88rem; }
	summary { cursor:pointer; color:var(--link); min-height:36px; padding:.5rem 0; width:fit-content; }
	p { line-height:1.4; margin-top:.5rem; }
	@media(max-width: 43rem) {
		.overview { grid-template-columns:1fr; }
		.techniques { border-top:1px solid var(--hero-line); padding-top:.8rem; }
		summary { margin-bottom:-.5rem; }
		.solves { min-height:4rem; }
	}
</style>
