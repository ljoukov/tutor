<script lang="ts">
	import { resolve } from '$app/paths';
	import { afterNavigate, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { tick } from 'svelte';
	import Check from '@lucide/svelte/icons/check';
	import Lock from '@lucide/svelte/icons/lock';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Trophy from '../Trophy.svelte';
	import QualityGem from '../QualityGem.svelte';
	import SolveBadge from '../SolveBadge.svelte';
	import DifficultyLabel from '../DifficultyLabel.svelte';
	import LearnerReviewLink from '../quality/LearnerReviewLink.svelte';
	import { findQuestion } from '#lib/curriculum/index.js';
	import { codingDifficultyRating, writtenDifficultyRating } from '#lib/curriculum/difficulty.js';
	import type { Trophy as Prize } from '#lib/progress/trophies.js';
	import type { ProgressOverview } from '#lib/progress/overview.js';
	import type { SolveGroup } from '#lib/progress/solve-milestones.js';
	import { hapticTap } from '#lib/progress/award-haptics.js';
	import { getProgress } from '#lib/progress/context.svelte.js';
	import { awardShelves, highest, type Award, type Category } from '#lib/progress/awards.js';

	let { trophies, milestones, quality, loading }: {
		trophies: Prize[]; milestones: SolveGroup[]; quality: ProgressOverview['quality']; loading: boolean
	} = $props();
	const practice = getProgress();
	const id = $props.id();
	const shelves = $derived(awardShelves(trophies, milestones, quality));
	let active = $state<Category>();
	let choice = $state<string>();
	let spotlight = $state<HTMLDivElement>();
	const shelf = $derived(shelves.find(s => s.id === active));
	const selected = $derived(shelf?.awards.find(a => a.id === choice) ?? shelf?.featured);
	const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

	afterNavigate(() => {
		const url = page.url;
		active = shelves.find(s => '#' + s.id === url.hash)?.id;
		const badge = shelves[1].groups.find(g => g.levels[0].art === url.searchParams.get('badge'));
		choice = active === 'solve-badges' && badge
			? (badge.levels.find(a => a.level === Number(url.searchParams.get('tier'))) ?? highest(badge)).id
			: active === 'trophies' ? url.searchParams.get('trophy') ?? undefined : undefined;
	});

	function toggle(section: Category) {
		active = active === section ? undefined : section;
		choice = undefined;
		const url = new URL(page.url.href);
		url.hash = active ?? '';
		for (const key of ['badge', 'tier', 'trophy']) url.searchParams.delete(key);
		replaceState(url, page.state);
	}

	async function inspect(award: Award) {
		choice = award.id;
		await tick();
		if (spotlight && spotlight.getBoundingClientRect().top < 64)
			spotlight.scrollIntoView({ block: 'start' });
	}
</script>

{#snippet artwork(a: Award, size: number, animate = false, thumbnail = false)}
	{#if a.kind === 'trophy'}
		<Trophy id={a.art} {size} locked={thumbnail && !a.earned} {animate} />
	{:else if a.kind === 'badge'}
		<SolveBadge kind={a.art} tier={a.level} earned={!thumbnail || a.earned} {size} />
	{:else}
		<QualityGem artwork={a.art} {size} />
	{/if}
{/snippet}

<div class="awards">
	<div class="tabs" role="group" aria-label="Awards">
		{#each shelves as s (s.id)}
			<button type="button" id={s.id} aria-label={s.name} aria-expanded={active === s.id}
				aria-controls={id} aria-describedby={id + s.id} onclick={() => toggle(s.id)}>
				<span class="icon">
					{#if loading}<span class="placeholder"></span>
					{:else if s.id === 'quality-gems'}<QualityGem artwork={3} size={62} />
					{:else}{@render artwork(s.featured, 62, !active && !!s.earned)}{/if}
				</span>
				<span class="amount"><b id={id + s.id}>{#if loading}<span class="placeholder"></span>{:else}{s.count}{/if}</b>{s.name}</span>
				<ChevronDown size={17} aria-hidden="true" />
			</button>
		{/each}
	</div>
	<div {id}>
		{#if shelf && selected}
			{@const gem = active === 'quality-gems'}
			{@const series = shelf.groups.find(g => g.levels.includes(selected))!}
			{@const steps = gem ? shelf.awards : series.levels}
			{@const index = steps.indexOf(selected)}
			{@const next = shelf.next}
			<section aria-label={shelf.label} aria-busy={loading}>
				<header>
					<span>
						{#if loading}Loading {shelf.label}…
						{:else if gem}{quality.gems} from {quality.rated.length} {quality.rated.length === 1 ? 'solution' : 'solutions'}
						{:else}{shelf.earned} of {shelf.awards.length} earned{/if}
					</span>
					{#if !loading && next}
						<button type="button" class="next" onclick={() => inspect(next)}>
							<span>Next up</span> {next.title} <b>{next.current}/{next.target}</b> <ChevronRight size={15} aria-hidden="true" />
						</button>
					{/if}
				</header>
				<div class="cabinet">
					<div class="display" bind:this={spotlight} id={id + '-focus'} aria-live="polite">
						{#if loading}
							<div class="placeholder"></div>
						{:else}
							{@const receipt = selected.receipt}
							{@const problem = receipt?.attemptId && findQuestion(receipt.id)}
							{#key selected.id}
								<div class="spot" class:enamel={selected.kind !== 'trophy'}>
									{@render artwork(selected, 174, true)}
								</div>
							{/key}
							<div class="caption">
								<div class="status" class:earned={selected.earned}>
									{#if selected.earned}
										<Check size={15} strokeWidth={3} aria-hidden="true" /> Earned
										{#if receipt}<time datetime={receipt.at}>{date.format(new Date(receipt.day ?? receipt.at))}</time>{/if}
									{:else}
										<Lock size={13} aria-hidden="true" /> Locked
										<span>{selected.current} / {selected.target}</span>
									{/if}
								</div>
								<h3>{selected.title}</h3>
								<p>{selected.description}</p>
								{#if problem}
									<div class="proof">
										<a href={resolve('/practice/[id]', { id: problem.id })}>{problem.title}</a>
										<DifficultyLabel rating={codingDifficultyRating(problem.id)} compact />
									</div>
								{:else if receipt?.title}
									<div class="proof">
										{#if receipt.id.startsWith('paper-')}<span>{receipt.title}</span>
										{:else}<a href={'/text/' + receipt.id}>{receipt.title}</a>{/if}
										<DifficultyLabel rating={writtenDifficultyRating(receipt.id)} compact />
									</div>
								{:else if !selected.earned}
									<meter min="0" max={selected.target} value={selected.current} aria-label={selected.title}></meter>
								{/if}
							</div>
							{#if steps.length > 1}
								<div class="levels">
									<button type="button" disabled={!index} aria-label={gem ? 'Previous gem' : 'Previous level'}
										onclick={() => inspect(steps[index-1])}><ChevronLeft size={19} /></button>
									{gem ? 'Gem' : 'Level'} {index + 1} of {steps.length}
									<button type="button" disabled={index === steps.length - 1} aria-label={gem ? 'Next gem' : 'Next level'}
										onclick={() => inspect(steps[index+1])}><ChevronRight size={19} /></button>
								</div>
							{/if}
						{/if}
					</div>
					<ul class:badges={active === 'solve-badges'} class:gem aria-label={gem ? 'Quality Gem milestones' : shelf.name}>
						{#each shelf.groups as group (group.name)}
							{@const item = highest(group)}
							<li>
								<button type="button" use:hapticTap disabled={loading} aria-controls={id + '-focus'}
									aria-pressed={!loading && series === group}
									aria-label={loading || item.kind === 'badge' ? group.name : group.name + (item.earned ? ', earned' : ', locked')}
									onclick={() => inspect(item)}>
									<span class="figure" class:locked={!item.earned}>
										{#if loading}<span class="placeholder"></span>
										{:else}
											{@render artwork(item, 78, false, true)}
											<span class="stamp" class:earned={item.earned}>
												{#if item.earned}<Check size={11} strokeWidth={3} />{:else}<Lock size={10} />{/if}
											</span>
										{/if}
									</span>
									{group.name}
									{#if group.levels.length > 1}
										<span class="pips" aria-hidden="true">
											{#each group.levels as a}<i class:filled={!loading && a.earned}></i>{/each}
										</span>
									{/if}
								</button>
							</li>
						{/each}
					</ul>
				</div>
				{#if gem}
					<details>
						<summary>Reviewed solutions{#if !loading} · {quality.rated.length}{/if}</summary>
						{#if !loading && !quality.rated.length}<p>No rated solutions yet.</p>{/if}
						{#each quality.rated as q (q.id)}
							<div class="solution">
								<span>{q.title} <DifficultyLabel rating={codingDifficultyRating(q.id)} compact /></span>
								<b>{q.gems} / 3</b>
								<LearnerReviewLink questionId={q.id} attemptId={practice.progress[q.id]?.bestQuality?.attemptId} />
							</div>
						{/each}
					</details>
				{/if}
			</section>
		{/if}
	</div>
</div>

<style>
	.awards { margin-block:.7rem; border:1px solid var(--line); border-radius:.7rem; background:var(--panel); }
	.tabs { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); }
	button { color:var(--ink); background:transparent; border:none; padding:0; }
	button:enabled:hover { background:var(--hover); }
	.tabs button { display:flex; align-items:center; justify-content:center; gap:clamp(.5rem,1.5vw,1.2rem);
		padding:.58rem; border-radius:.6rem; scroll-margin-top:calc(var(--app-bar-height,3rem) + .75rem); }
	.tabs button + button { border-left:1px solid var(--line); border-top-left-radius:0; border-bottom-left-radius:0; }
	.tabs button:not(:last-child) { border-top-right-radius:0; border-bottom-right-radius:0; }
	.tabs button[aria-expanded=true] { background:var(--hero); box-shadow:inset 0 -3px var(--link); border-bottom-left-radius:0; border-bottom-right-radius:0; }
	.tabs button > :global(svg) { color:var(--link); }
	.tabs button[aria-expanded=true] > :global(svg) { transform:rotate(180deg); }
	.icon,.spot,.figure { display:grid; grid-template-columns:minmax(0,1fr); place-items:center; flex:none; aspect-ratio:1; }
	.icon { width:3.75rem; }
	.amount { display:flex; flex-direction:column; align-items:start; font-size:.94rem; font-weight:600; line-height:1.18; }
	.amount b { font:600 1.75rem/1.12 var(--display); font-variant-numeric:tabular-nums; }
	.placeholder { display:block; width:75%; aspect-ratio:1; border-radius:50%; background:var(--soft); }
	.amount .placeholder { width:1.28em; height:1.12em; clip-path:inset(.23em 0 .1em round .11em); border-radius:0; }
	.awards :is(.icon,.spot,.figure) > :global(:is(svg,img)) { width:100%; height:auto; }
	section { border-top:1px solid var(--line); }
	header { display:flex; justify-content:space-between; gap:.25rem; align-items:center; min-height:3.25rem; padding:0 1rem; color:var(--muted); font-size:.9rem; font-weight:550; }
	.next,.levels,.status,.proof { display:flex; gap:.33rem; align-items:center; justify-content:center; }
	.next { color:var(--link); min-height:44px; border-radius:.35rem; padding:0 .3rem; font-weight:630; }
	.next span { color:var(--muted); font-weight:500; }
	.next b { font-variant-numeric:tabular-nums; }
	.cabinet { display:grid; grid-template-columns:minmax(17rem,30%) 1fr; align-items:start; border-top:1px solid var(--line); }
	.display { display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center; gap:.5rem;
		padding:1rem; background:radial-gradient(ellipse at 50% 28%,color-mix(in srgb,var(--amber) 17%,transparent),transparent 58%),var(--hero);
		border-radius:0 0 .65rem .65rem; min-height:26rem; position:sticky; top:var(--app-bar-height,3rem);
		scroll-margin-top:calc(var(--app-bar-height,3rem) + .6rem); }
	.spot { width:min(95%,10.6rem); }
	.caption { min-block-size:8.1rem; width:100%; overflow-wrap:anywhere; }
	.status,.proof { flex-wrap:wrap; font-size:.82rem; line-height:1.35; }
	.status { color:var(--hero-muted); font-weight:600; }
	.earned { color:var(--sage); }
	time { white-space:nowrap; font-weight:500; }
	h3 { margin:.35rem 0; font:610 1.5rem/1.13 var(--display); }
	p { line-height:1.4; color:var(--hero-muted); font-size:.91rem; }
	.proof { margin-top:.6rem; font-weight:600; }
	a { color:var(--link); text-underline-offset:.2em; }
	meter { margin-top:.45rem; width:80%; height:.65rem; border:0; background:var(--progress-track); border-radius:1rem; overflow:hidden; }
	meter::-webkit-meter-bar { background:var(--progress-track); border:0; height:.65rem; }
	meter::-webkit-meter-optimum-value { background:var(--sage); }
	.levels { color:var(--hero-muted); font-size:.85rem; font-weight:620; gap:.7rem; font-variant-numeric:tabular-nums; }
	.levels button { width:44px; height:44px; border-radius:50%; display:grid; place-items:center; color:var(--link); background:var(--panel); border:1px solid var(--line); }
	.levels button:disabled { opacity:.42; cursor:default; }
	ul { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); margin:0; list-style:none; padding:.65rem; gap:.45rem .2rem; }
	li { display:grid; position:relative; min-width:0; }
	ul.gem { grid-template-columns:repeat(3,minmax(0,1fr)); }
	@media(min-width:57.01rem) {
		ul.badges { display:flex; flex-wrap:wrap; justify-content:center; padding-block:1.4rem; }
		.badges li { width:32%; }
		.badges .figure { width:min(95%,6.65rem); }
		.badges button { font-size:.92rem; }
	}
	li button { display:flex; flex-direction:column; gap:.44rem; justify-content:start; align-items:center; padding:.65rem .1rem;
		font-size:clamp(.75rem,1.35vw,.86rem); line-height:1.2; font-weight:600; border:1px solid transparent; border-radius:.5rem; overflow-wrap:anywhere; }
	button[aria-pressed=true] { border-color:var(--link); background:var(--hero-panel); }
	.figure { position:relative; width:min(95%,4.9rem); }
	.locked > :global(img) { opacity:.45; filter:grayscale(1); }
	.stamp { position:absolute; bottom:0; right:0; display:grid; place-items:center; border-radius:50%; width:1.18rem; height:1.18rem; background:var(--panel); border:1px solid var(--line); color:var(--muted); }
	.stamp.earned { background:var(--sage); color:var(--panel); border-color:var(--panel); }
	.pips { display:flex; gap:2px; width:min(90%,4.2rem); justify-content:center; }
	i { height:5px; flex:auto; max-width:11px; background:var(--progress-track); border-radius:.2rem; }
	.filled { background:var(--sage); }
	details { border-top:1px solid var(--line); padding:.1rem 1rem; }
	summary { padding:.85rem 0; color:var(--link); font-weight:620; cursor:pointer; font-size:.92rem; }
	.solution { display:grid; grid-template-columns:1fr auto auto; align-items:center; gap:0 .85rem; font-size:.92rem; border-top:1px solid var(--line); padding:.5rem 0; }
	@media(prefers-reduced-motion:no-preference) {
		.enamel { animation:present .46s ease-out; }
		@keyframes present { from { transform:perspective(18rem) rotateY(-55deg) scale(.8); opacity:.2; } 68% { transform:perspective(18rem) rotateY(12deg) scale(1.06); } }
		.figure { transition:transform .2s; }
		li button:hover .figure { transform:translateY(-3px); }
	}
	@media(max-width:57rem) {
		.cabinet { grid-template-columns:1fr; }
		.display { display:grid; grid-template-columns:clamp(6rem,22vw,9rem) 1fr; position:static; text-align:left;
			gap:0 1.1rem; min-height:14rem; border-radius:0; padding:.75rem clamp(.8rem,4vw,2rem); }
		.spot { width:100%; grid-row:1/3; }
		.caption { min-block-size:0; }
		.status,.proof { justify-content:start; }
		.levels { justify-self:start; }
		.display > .placeholder { width:5rem; }
	}
	@media(max-width:42rem) {
		.tabs button { display:grid; grid-template-columns:auto auto; grid-template-rows:2.35rem auto; gap:.28rem .18rem; padding:.48rem .08rem; }
		.icon { grid-column:1/3; width:2.5rem; justify-self:center; }
		.amount { flex-direction:row; gap:.25rem; align-items:baseline; font-size:.81rem; }
		.amount b { font-size:1rem; }
		.tabs button > :global(svg) { width:14px; }
		ul { grid-template-columns:repeat(4,minmax(0,1fr)); gap:.18rem; padding:.4rem; }
		.figure { width:min(96%,4.2rem); }
		li button { font-size:.76rem; padding:.44rem .05rem; }
		.display { column-gap:.65rem; padding:.7rem; min-height:14rem; }
		h3 { font-size:1.3rem; }
		p,.status,.proof { font-size:.82rem; }
		header { display:grid; justify-content:start; gap:0; min-height:4.35rem; padding:.55rem .75rem 0; font-size:.82rem; }
		.next { padding:0; justify-content:start; text-align:left; }
		.next span { white-space:nowrap; }
		.solution { grid-template-columns:1fr auto; }
		.solution :global(a),.solution :global(.placeholder) { grid-column:1/-1; }
		ul.badges { display:flex; flex-wrap:wrap; justify-content:center; }
		.badges li { width:32%; }
	}
	@media(max-width:25rem) {
		ul { grid-template-columns:repeat(3,minmax(0,1fr)); }
		.tabs button { grid-template-columns:1fr; gap:.2rem; position:relative; }
		.amount { flex-direction:column; align-items:center; grid-column:1/-1; }
		.tabs button > :global(svg) { position:absolute; top:1rem; right:7%; }
		.icon { grid-column:1; }
		.display { grid-template-columns:39% minmax(0,1fr); }
		.spot { grid-row:1; }
		.levels { grid-column:1/-1; justify-self:center; }
	}
</style>
