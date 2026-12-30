<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
	import { findQuestion } from '#lib/curriculum/index.js';
	import type { SolveGroup } from '#lib/progress/solve-milestones.js';
	import DifficultyLabel from '../DifficultyLabel.svelte';
	import SolveBadge from '../SolveBadge.svelte';

	let { groups, loading }: { groups: SolveGroup[]; loading: boolean } = $props();
	const id = $props.id();
	const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
	const short = { solves: 'Solved', challenge: '1100+', debug: 'Fixes', days: 'Days', range: 'Q1–3' };
	let selected = $state<SolveGroup['kind']>();
	const requested = $derived(page.url.searchParams.get('badge'));
	let expanded = $derived(groups.some(item => item.kind === requested));
	const group = $derived(groups.find(item => item.kind === (selected ?? requested)) ?? groups[0]);
	const next = $derived(group?.badges.find(badge => !badge.earnedAt));
	const badges = $derived(groups.flatMap(item => item.badges));
	const earned = $derived(badges.filter(badge => badge.earnedAt).length);
</script>

<section id="solve-badges" aria-labelledby={id} aria-busy={loading}>
	<header>
		<h2 {id}>Solve badges</h2>
		{#if loading}
			<span class="placeholder" role="status" aria-label="Loading solve badges"></span>
		{:else}
			<span>{earned} of {badges.length} earned</span>
		{/if}
	</header>
	<div class="collection">
		<div class="shelf" role="group" aria-label="Badge categories">
			{#each groups as item (item.kind)}
				{@const won = item.badges.filter(badge => badge.earnedAt)}
				{@const best = won.at(-1)}
				<button type="button" disabled={loading} aria-pressed={item.kind === group.kind}
					title={loading ? undefined : best?.title} aria-controls={id + '-badges'} aria-label={item.title} aria-describedby={id + '-' + item.kind}
					onclick={() => selected = item.kind}>
					<span class="emblem">
						{#if !loading}
							<SolveBadge kind={item.kind} tier={best?.tier ?? 1} earned={Boolean(best)} size={64} />
						{/if}
					</span>
					<strong><span class="full">{item.title}</span><span class="short">{short[item.kind]}</span></strong>
					<span id={id + '-' + item.kind} class="amount" class:placeholder={loading}>
						{#if !loading}
							{won.length} / {item.badges.length}<span class="full">&nbsp;earned</span>
							<span class="sr-only">{best ? ', highest badge ' + best.title : ''}</span>
						{/if}
					</span>
				</button>
			{/each}
		</div>
		<div id={id + '-badges'} class="badges">
			<div class="goal" aria-live="polite">
				{#if loading}
					<span class="placeholder"></span><span class="placeholder"></span>
				{:else if next}
					<p><strong>Next badge</strong> {next.description}</p>
					<div class="meter">
						<span aria-hidden="true"><span style:width={Math.min(100, 100 * group.count / next.target) + '%'}></span></span>
						<span>{group.count} / {next.target}</span>
					</div>
				{:else if group}
					<p><strong>{group.title}</strong> You’ve earned every badge in this category.</p>
				{/if}
			</div>
			{#if loading}
				<div class="loading-list"><span class="placeholder"></span></div>
			{:else if group}
				<details bind:open={expanded}>
					<summary><ChevronDown size={16} aria-hidden="true" />All {group.badges.length} badges <span class="sr-only">for {group.title}</span></summary>
					<ol role="list" aria-label={group.title}>
						{#each group.badges as badge (group.kind + badge.tier)}
							{@const question = badge.questionId && findQuestion(badge.questionId)}
							<li class:earned={badge.earnedAt} class:next={next === badge}>
								<SolveBadge kind={group.kind} tier={badge.tier} earned={Boolean(badge.earnedAt)} size={46} />
								<strong>{badge.title}</strong>
								{#if badge.earnedAt}
									<time datetime={badge.earnedAt}><span class="sr-only">Earned </span>{date.format(new Date(badge.earnedAt))}</time>
									{#if question}
										<span class="problem">
											<a href={resolve('/practice/[id]', { id: question.id })}>{question.title}</a>
											<DifficultyLabel rating={codingDifficultyRating(question.id)} compact />
										</span>
									{/if}
								{:else}
									<span class="state">{next === badge ? 'Next' : 'To earn'}</span>
								{/if}
							</li>
						{/each}
					</ol>
				</details>
			{/if}
		</div>
	</div>
</section>

<style>
	section {
		margin-top: clamp(1.55rem, 3vw, 2.3rem);
		scroll-margin-top: calc(var(--app-bar-height, 3rem) + .8rem);
		font-variant-numeric: tabular-nums;
	}
	header { display: flex; justify-content: space-between; gap: .65rem; align-items: baseline; margin-bottom: .55rem; }
	header span, .amount, time, .state { color: var(--muted); font-size: .86rem; }
	.collection { border-radius: .65rem; background: var(--panel); border: 1px solid var(--line); }
	.shelf { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); border-bottom: 1px solid var(--line); }
	button {
		display: flex; flex-direction: column; align-items: center; justify-content: start; gap: .28rem;
		background: transparent; border: 0; border-bottom: 3px solid transparent;
		padding: .78rem .2rem .65rem; color: var(--ink); line-height: 1.3;
	}
	button:first-child { border-top-left-radius: .6rem; }
	button:last-child { border-top-right-radius: .6rem; }
	button:not(:disabled):hover { background: var(--hover); }
	button[aria-pressed=true] { border-color: var(--link); background: var(--hero-panel); }
	button:focus-visible { outline-offset: -3px; }
	button:disabled { cursor: default; }
	button strong { font-size: .95rem; font-weight: 620; }
	.emblem { inline-size: 4rem; block-size: 4rem; display: grid; place-items: center; }
	.emblem :global(svg) { width: 100%; height: auto; }
	.emblem:empty { border-radius: 50%; background: var(--soft); transform: scale(.8); }
	.short { display: none; }
	.amount { margin-top: auto; width: 100%; min-height: 1.3em; }
	.badges { padding-inline: clamp(.9rem, 2.2vw, 1.5rem); }
	.goal { min-height: 3.5rem; display: grid; grid-template-columns: 1fr minmax(13rem, 30%); align-items: center; gap: 1rem; padding-block: .95rem .45rem; }
	p { color: var(--muted); line-height: 1.38; font-size: .94rem; }
	p strong { margin-right: .45rem; color: var(--ink); font-weight: 650; }
	.meter { display: flex; align-items: center; gap: .75rem; font-size: .9rem; font-weight: 620; }
	.meter > span:first-child { flex: 1; background: var(--progress-track); }
	.meter > span:first-child, .meter > span:first-child span { display: block; height: .6rem; border-radius: .35rem; }
	.meter > span:first-child span { background: var(--sage); }
	summary, .loading-list { min-height: 44px; display: flex; align-items: center; gap: .4rem; }
	summary { cursor: pointer; color: var(--link); font-weight: 580; width: fit-content; font-size: .9rem; }
	summary::-webkit-details-marker { display: none; }
	details:not([open]) summary :global(svg) { transform: rotate(-90deg); }
	ol { margin: 0; padding: 0 0 .6rem; list-style: none; }
	li {
		display: grid; grid-template-columns: auto minmax(8.5rem, .65fr) 6.5rem 1.5fr; align-items: center;
		gap: .15rem 1rem; border-top: 1px solid var(--line); padding: .48rem 0; font-size: .92rem;
	}
	li strong { font-weight: 610; }
	time, .state { min-width: 6rem; }
	.state { grid-column: 3/-1; }
	li.next .state { color: var(--link); font-weight: 620; }
	li:not(.earned, .next) { color: var(--muted); }
	.problem { display: flex; align-items: baseline; flex-wrap: wrap; gap: .15rem .55rem; }
	a { text-underline-offset: .16em; overflow-wrap: anywhere; }
	a:hover { color: var(--link); }
	.placeholder { display: inline-block; width: 7rem; max-width: 100%; height: 1.3em; background: var(--line); clip-path: inset(.3em 0 round .17rem); }
	.amount.placeholder { width: 100%; clip-path: inset(.3em max(.4rem, 50% - 1.4rem) round .17rem); }
	.goal .placeholder { width: 80%; }
	.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
	@media (prefers-reduced-motion: no-preference) {
		.emblem { transition: transform .17s ease-out; }
		button:hover .emblem, button:focus-visible .emblem { transform: translateY(-2px); }
	}
	@media (max-width: 50rem) {
		.full { display: none; }
		.short { display: inline; }
		.goal { grid-template-columns: 1fr; gap: .55rem; min-height: 6.25rem; }
		li { grid-template-columns: auto 1fr auto; gap: .25rem .55rem; }
		li :global(svg) { grid-row: 1/3; }
		li:not(.earned) strong, .state { grid-row: 1/3; }
		.problem { grid-column: 2/-1; font-size: .87rem; }
		time, .state { min-width: 0; }
	}
	@media (max-width: 30rem) {
		.emblem { width: clamp(2.65rem, 13vw, 3.65rem); height: auto; aspect-ratio: 1; }
		button { padding: .65rem .04rem .55rem; }
		button strong { font-size: clamp(.76rem, 3.6vw, .87rem); }
		.amount, time, .state { font-size: .78rem; }
		header span { font-size: .8rem; }
		li { grid-template-columns: 2.35rem 1fr auto; }
		li :global(svg) { height: auto; }
	}
</style>
