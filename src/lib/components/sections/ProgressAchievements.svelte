<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Check from '@lucide/svelte/icons/check';
	import Lock from '@lucide/svelte/icons/lock';
	import Trophy from '../Trophy.svelte';
	import DifficultyLabel from '../DifficultyLabel.svelte';
	import { findQuestion } from '#lib/curriculum/index.js';
	import { codingDifficultyRating, writtenDifficultyRating } from '#lib/curriculum/difficulty.js';
	import type { Trophy as Award, TrophyId } from '#lib/progress/trophies.js';
	import { hapticTap } from '#lib/progress/award-haptics.js';

	let { trophies, loading }: { trophies: Award[]; loading: boolean } = $props();
	const id = $props.id();
	const earned = $derived(trophies.filter(item => item.earned));
	const newest = $derived(earned.filter(item => item.receipt).sort((a,b) =>
		Date.parse(b.receipt!.at) - Date.parse(a.receipt!.at))[0]);
	let choice = $state<TrophyId>();
	const selected = $derived(trophies.find(item => item.id === (choice ?? page.url.searchParams.get('trophy')))
		?? newest ?? earned[0] ?? trophies[0]);
	const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
</script>

<section id="trophies" aria-label="Achievements" aria-busy={loading}>
	<header>
		<h2>Trophy cabinet</h2>
		<span>{#if !loading}{earned.length} of {trophies.length} earned{/if}</span>
	</header>
	<div class="cabinet">
		<div class="display" id={id} aria-live="polite">
			{#if loading}
				<div class="placeholder"></div>
			{:else}
				{@const receipt = selected.receipt}
				{@const problem = receipt?.attemptId && findQuestion(receipt.id)}
				<div class="spot">
					{#key selected.id}<Trophy id={selected.id} size={174} animate />{/key}
				</div>
				<div class="caption">
					<div class="status" class:earned={selected.earned}>
						{#if selected.earned}
							<Check size={15} strokeWidth={3} aria-hidden="true" /> Earned
							{#if receipt}<time datetime={receipt.at}>{date.format(new Date(receipt.day ?? receipt.at))}</time>{/if}
						{:else}
							<Lock size={13} aria-hidden="true" /> Locked
							{#if selected.target > 1} · {selected.current} / {selected.target}{/if}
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
							{#if receipt.id.startsWith('paper-')}
								<span>{receipt.title}</span>
							{:else}
								<a href={'/text/' + receipt.id}>{receipt.title}</a>
							{/if}
							<DifficultyLabel rating={writtenDifficultyRating(receipt.id)} compact />
						</div>
					{:else if !selected.earned && selected.target > 1}
						<meter min="0" max={selected.target} value={selected.current} aria-label={selected.title}></meter>
					{/if}
				</div>
			{/if}
		</div>
		<ul aria-label="Trophies">
			{#each trophies as item (item.id)}
				<li>
					<button type="button" use:hapticTap disabled={loading} aria-controls={id}
						aria-pressed={!loading && selected.id === item.id}
						aria-label={loading ? item.title : item.title + (item.earned ? ', earned' : ', locked')}
						onclick={() => choice = item.id}>
						<span class="figure">
							{#if loading}<span class="placeholder"></span>
							{:else}
								<Trophy id={item.id} locked={!item.earned} size={90} />
								<span class="stamp" class:earned={item.earned}>
									{#if item.earned}<Check size={11} strokeWidth={3} />{:else}<Lock size={10} />{/if}
								</span>
							{/if}
						</span>
						{item.title}
					</button>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	section { margin-block-start:clamp(1.55rem,3vw,2.3rem); scroll-margin-block-start:calc(var(--app-bar-height,3rem) + .8rem); }
	header { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:baseline; gap:.4rem; margin-bottom:.55rem; }
	header span, p { color:var(--muted); font-size:.9rem; }
	.cabinet { display:grid; grid-template-columns:minmax(15.5rem, 29%) 1fr; border:1px solid var(--line); border-radius:.68rem; background:var(--panel); }
	.display { display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center; gap:.5rem; padding:.7rem 1rem 1rem; background:radial-gradient(ellipse at 50% 28%,color-mix(in srgb,var(--amber) 17%,transparent),transparent 58%),var(--hero); border-radius:.65rem 0 0 .65rem; border-right:1px solid var(--line); }
	.spot { width:min(95%,10.6rem); display:grid; place-items:center; }
	.caption { min-block-size:9rem; width:100%; overflow-wrap:anywhere; }
	.status,.proof { display:flex; align-items:center; justify-content:center; gap:.22rem .33rem; flex-wrap:wrap; font-size:.82rem; line-height:1.35; }
	.status { color:var(--hero-muted); font-weight:600; }
	.earned { color:var(--sage); }
	time { white-space:nowrap; font-weight:500; }
	h3 { margin:.35rem 0; font:610 1.52rem/1.13 var(--display); }
	p { line-height:1.4; color:var(--hero-muted); }
	.proof { margin-top:.6rem; font-weight:600; }
	a { color:var(--link); text-underline-offset:.2em; }
	meter { margin-top:.45rem; width:80%; height:.65rem; border:0; background:var(--progress-track); border-radius:1rem; overflow:hidden; }
	meter::-webkit-meter-bar { background:var(--progress-track); border:0; height:.65rem; }
	meter::-webkit-meter-optimum-value { background:var(--sage); }
	ul { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); margin:0; list-style:none; padding:.65rem; gap:.5rem .22rem; }
	li { display:grid; position:relative; }
	button { display:flex; flex-direction:column; gap:.5rem; justify-content:center; align-items:center; padding:.65rem .15rem;
		color:var(--ink); font-size:clamp(.74rem,1.35vw,.88rem); line-height:1.2; font-weight:600; background:transparent; border:1px solid transparent; border-radius:.5rem; }
	button:hover { background:var(--hover); }
	button[aria-pressed=true] { border-color:var(--link); background:var(--hero-panel); }
	.figure { position:relative; display:grid; place-items:center; width:min(95%,5.65rem); aspect-ratio:1; }
	.stamp { position:absolute; bottom:0; right:0; display:grid; place-items:center; border-radius:50%; width:1.18rem; height:1.18rem; background:var(--panel); border:1px solid var(--line); color:var(--muted); }
	.stamp.earned { background:var(--sage); color:var(--panel); border-color:var(--panel); }
	.placeholder { display:block; width:75%; aspect-ratio:1; border-radius:50%; background:var(--soft); }
	@media(max-width:63rem) {
		.cabinet { grid-template-columns:1fr; }
		.display { flex-direction:row; padding:.5rem clamp(.85rem,4vw,2rem); gap:1.25rem; text-align:left; border-radius:.65rem .65rem 0 0; border-right:none; border-bottom:1px solid var(--line); min-height:10.85rem; justify-content:start; }
		.spot { width:clamp(5rem,22vw,9rem); flex:none; }
		.caption { min-block-size:0; }
		.status,.proof { justify-content:start; }
		.display > .placeholder { width:6rem; }
	}
	@media(max-width:42rem) {
		ul { grid-template-columns:repeat(4, minmax(0,1fr)); gap:.18rem; padding:.4rem; }
		.figure { width:min(96%,4.2rem); }
		button { justify-content:start; font-size:.76rem; padding:.35rem .05rem; }
		.display { gap:.68rem; }
		.caption { font-size:.85rem; }
		h3 { font-size:1.35rem; }
		header span,p,.status,.proof { font-size:.81rem; }
	}
	@media(max-width:23.5rem) {
		ul { grid-template-columns:repeat(3,minmax(0,1fr)); }
		.display { min-height:12rem; }
	}
</style>
