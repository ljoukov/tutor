<script lang="ts">
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import type { ProgressOverview } from '#lib/progress/overview.js';

	let { track, loading }: { track: ProgressOverview['tracks'][number]; loading: boolean } = $props();
	const titleId = $props.id();
	const levels = { unstarted: 0, covered: 1, solo: 2, transfer: 3 };
	const labels = { unstarted: 'Not started', covered: 'Covered', solo: 'Solved solo', transfer: 'Solved in a new context' };
</script>

<section class="track" id={'progress-track-' + track.number} data-track={track.number} aria-labelledby={titleId}>
	<h2 id={titleId}><span>Q{track.number}</span> {track.title}</h2>
	<ul>
		{#each track.skills as skill (skill.id)}
			<li data-stage={loading ? undefined : skill.stage}>
				<a href={'/curriculum?topic=' + encodeURIComponent(skill.id)}>
					<span class="steps" aria-hidden="true">
						{#each [1, 2, 3] as level (level)}
							<i class:filled={!loading && levels[skill.stage] >= level}></i>
						{/each}
					</span>
					<span class="detail">
						<span class="title">{skill.title}</span>
						{#if loading}<span class="status skeleton" aria-hidden="true"></span>
						{:else}
							<span class="status" class:sr={skill.stage === 'unstarted' && !skill.attempted}>
								{skill.stage === 'unstarted' && skill.attempted ? 'Attempted' : labels[skill.stage]}
							</span>
						{/if}
					</span>
					<ArrowUpRight size={15} aria-hidden="true" />
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.track { min-width: 0; scroll-margin-top: 6.6rem; border-top: 2px solid var(--tone); --tone: var(--blue); --tint: var(--blue-soft); }
	.track[data-track='2'] { --tone: var(--sage); --tint: var(--sage-soft); }
	.track[data-track='3'] { --tone: var(--amber); --tint: var(--amber-soft); }
	h2 {
		min-height: 3.45rem;
		display: flex;
		align-items: center;
		gap: .57rem;
		font: 650 1rem/1.25 'Instrument Sans Variable', sans-serif;
		letter-spacing: -.008em;
	}
	h2 span { color: var(--tone); font: 550 .83rem/1.4 var(--mono); flex: none; }
	ul { padding: 0; margin: 0; list-style: none; border-top: 1px solid var(--line); }
	li { border-bottom: 1px solid var(--line); }
	a {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: .6rem;
		min-height: 49px;
		padding: .38rem .27rem;
		text-decoration: none;
	}
	a:hover { background: var(--hover); }
	.detail { display: block; }
	.title { display: block; font-size: .93rem; font-weight: 615; line-height: 1.25; }
	.status { display: block; margin-top: .09rem; font-size: .76rem; color: var(--muted); }
	.skeleton { inline-size: 3.3rem; block-size: .65rem; border-radius: .2rem; background: var(--soft); }
	.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
	li[data-stage='solo'] .status, li[data-stage='transfer'] .status { color: var(--tone); font-weight: 620; }
	.steps { display: inline-flex; gap: .12rem; flex: none; }
	i { display: block; width: .24rem; height: .8rem; border-radius: .12rem; background: var(--progress-track); }
	i.filled { background: var(--tone); }
	li[data-stage='transfer'] i { box-shadow: 0 0 .45rem color-mix(in srgb, var(--tone) 37%, transparent); }
	a :global(svg) { flex: none; color: var(--link); opacity: .75; }
</style>
