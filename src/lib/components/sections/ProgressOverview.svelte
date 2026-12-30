<script lang="ts">
	import ArrowDownRight from '@lucide/svelte/icons/arrow-down-right';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import type { ProgressOverview } from '#lib/progress/overview.js';

	let { overview, loading }: { overview: ProgressOverview; loading: boolean } = $props();
	const titleId = $props.id();
</script>

<section class="overview" aria-labelledby={titleId}>
	<div class="summary">
		<h2 id={titleId}>Core topics covered</h2>
		<p class="total" aria-hidden={loading}><span class="total-count" class:pending={loading}>{overview.covered}</span><span class="total-scale"> / {overview.total}</span></p>
		<div class="solved">
			{#if loading}<LoadingStatus label="Loading progress…" compact />
			{:else}{overview.solved} coding {overview.solved === 1 ? 'problem' : 'problems'} solved{/if}
		</div>
		<p class="rule">One accepted solution covers its topic. A linked exercise can help with more than one question.</p>
	</div>

	<div class="map">
		{#each overview.tracks as track (track.number)}
			<a class="track" data-track={track.number} href={'#progress-track-' + track.number}
				aria-label={loading ? `Q${track.number} ${track.title}` : `Q${track.number} ${track.title}, ${track.covered} of ${track.skills.length} topics covered`}>
				<span class="name"><b>Q{track.number}</b> {track.title}</span>
				<span class="amount">
					<span class="amount-count" class:pending={loading} aria-hidden={loading}>
						{track.covered}<span class="amount-scale"> / {track.skills.length}</span>
					</span>
					<ArrowDownRight size={14} aria-hidden="true" />
				</span>
				<span class="rail" style:--cells={track.skills.length} aria-hidden="true">
					{#each track.skills as skill (skill.id)}
						<span class="cell" data-stage={loading ? 'unstarted' : skill.stage}></span>
					{/each}
				</span>
				<span class="evidence">{loading ? '–' : track.practice.solved} / {track.practice.total} linked exercises solved</span>
			</a>
		{/each}
		<a class="techniques" href="/curriculum?view=techniques">Explore past-paper techniques</a>
	</div>
</section>

<style>
	.evidence { grid-column: 1/-1; color: var(--hero-muted); font-size: .85rem; }
	.techniques { justify-self: start; color: var(--link); text-underline-offset: .18em; font-size: .91rem; }

	.overview {
		--enamel: light-dark(#faf5ed, #1c252e);
		display: grid;
		grid-template-columns: minmax(15rem, .78fr) minmax(0, 1.6fr);
		align-items: stretch;
		gap: clamp(1.5rem, 4vw, 3.6rem);
		padding: clamp(1.25rem, 3.3vw, 2.55rem);
		border: 1px solid var(--hero-line);
		border-radius: .9rem;
		background:
			radial-gradient(ellipse at 0 4%, color-mix(in srgb, var(--accent) 24%, transparent), transparent 57%),
			linear-gradient(125deg, var(--enamel), var(--hero));
	}
	.summary {
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: start;
	}
	h2 { font: 650 .98rem/1.4 'Instrument Sans Variable', sans-serif; letter-spacing: .005em; }
	.total {
		margin: .6rem 0 .15rem;
		font: 520 clamp(4rem, 3rem + 3.6vw, 6.2rem)/.94 var(--display);
		font-variant-numeric: lining-nums tabular-nums;
		letter-spacing: -.045em;
		white-space: nowrap;
	}
	.total-scale { font-size: .41em; font-weight: 510; color: var(--hero-muted); letter-spacing: -.025em; }
	.total-count, .amount-count { position: relative; }
	.pending, .pending .amount-scale { color: transparent; }
	.pending::after { content: ''; position: absolute; inset-inline: 0; inset-block-start: 50%; translate: 0 -50%; block-size: .68em; border-radius: .12em; background: var(--soft); }
	.solved { display: flex; align-items: center; min-block-size: 1.5rem; margin-top: .32rem; font-size: .97rem; font-weight: 630; }
	.rule { margin-top: .36rem; font-size: .88rem; line-height: 1.35; color: var(--hero-muted); }
	.map { display: grid; align-content: center; min-width: 0; }
	.track {
		--tone: var(--blue);
		--tint: var(--blue-soft);
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: baseline;
		gap: .43rem .6rem;
		min-height: 59px;
		padding: .48rem .48rem .63rem;
		margin-inline: -.48rem;
		text-decoration: none;
		border-radius: .47rem;
	}
	.track[data-track='2'] { --tone: var(--sage); --tint: var(--sage-soft); }
	.track[data-track='3'] { --tone: var(--amber); --tint: var(--amber-soft); }
	.track:hover, .track:focus-visible { background: color-mix(in srgb, var(--tint) 57%, transparent); }
	.name { min-width: 0; font-size: .96rem; font-weight: 600; }
	.name b { margin-right: .48rem; color: var(--tone); font: 580 .87em var(--mono); }
	.amount {
		display: flex;
		gap: .3rem;
		align-items: center;
		font: 560 .85rem/1.1 var(--mono);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.amount-scale, .amount :global(svg) { color: var(--muted); }
	.rail {
		display: grid;
		grid-template-columns: repeat(var(--cells), minmax(0, 1fr));
		grid-column: 1 / -1;
		gap: .3rem;
	}
	.cell {
		min-width: 0;
		height: .8rem;
		border: 1px solid color-mix(in srgb, var(--tone) 22%, var(--hero-line));
		border-radius: .23rem;
		background: color-mix(in srgb, var(--tint) 44%, var(--hero));
	}
	.cell:not([data-stage='unstarted']) {
		--fill: color-mix(in srgb, var(--tone) 63%, var(--tint));
		background: linear-gradient(180deg, color-mix(in srgb, var(--fill) 73%, white), var(--fill) 70%);
		border-color: color-mix(in srgb, var(--tone) 65%, var(--fill));
		box-shadow: inset 0 1px #fff4, 0 1px .38rem color-mix(in srgb, var(--tone) 21%, transparent);
	}
	.cell[data-stage='solo'] { --fill: color-mix(in srgb, var(--tone) 88%, var(--tint)); }
	.cell[data-stage='transfer'] {
		--fill: var(--tone);
		box-shadow: inset 0 1px #fff9, 0 0 .66rem color-mix(in srgb, var(--tone) 36%, transparent);
	}
	@media (max-width: 43rem) {
		.overview { grid-template-columns: minmax(0, 1fr); gap: 1rem; }
		.total { margin-top: .45rem; }
		.track { gap: .38rem .5rem; min-height: 49px; }
		.name { font-size: .88rem; }
		.name b { margin-right: .28rem; }
		.rail { gap: .25rem; }
		.cell { height: .66rem; }
	}
</style>
