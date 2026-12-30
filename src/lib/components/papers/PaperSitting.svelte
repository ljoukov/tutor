<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { page } from '$app/state';
	import { goto, invalidate } from '$app/navigation';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Clock3 from '@lucide/svelte/icons/clock-3';
	import { PaperSession } from '#lib/papers/session.svelte.ts';
	import { getPaperLock } from '#lib/papers/lock.svelte.ts';
	import { getStudyScreen } from '#lib/focus/study-screen.svelte.js';
	import { activePaperKey, type PaperQuestion } from '#lib/papers/sitting.js';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import PaperAnswers from './PaperAnswers.svelte';

	let { year, questions, paperUrl, account }: {
		year: number; questions: PaperQuestion[]; paperUrl: string; account: string | null;
	} = $props();
	const session = untrack(() => new PaperSession(year, account));
	const lock = getPaperLock();
	const screen = getStudyScreen();
	let opening = $state(false);
	let checkingStatus = $state(false);
	let confirming = $state(false);
	let startError = $state(false);
	let cancel = $state<HTMLButtonElement>();
	let shown = $state(false);
	const sitting = $derived(session.sitting);
	const requested = $derived(page.url.searchParams.get('attempt'));
	const other = $derived(lock.active && (lock.active.year !== year || (sitting ? sitting.id !== lock.active.id : requested && requested !== lock.active.id)) ? lock.active : null);
	const remaining = $derived(sitting ? Math.max(0, Math.ceil((sitting.deadline - (sitting.pausedAt ?? session.now)) / 1000)) : 0);
	const blocked = $derived(!screen.allowed || session.blocked);
	const concealed = $derived(blocked || (!remaining && !sitting?.finishedAt));
	const clock = $derived([Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60].map((v) => String(v).padStart(2,'0')).join(':'));
	const parts = $derived(questions.flatMap((q) => [{ id: 'q' + q.number, label: `Q${q.number}(a)`, max: q.codeMarks },
		...q.parts.map((p) => ({ id:p.id, label:`Q${q.number}(${p.part})`, max:p.marks }))]));
	const maximum = $derived(parts.reduce((sum, p) => sum + p.max, 0));
	const score = $derived(Object.values(sitting?.marks ?? {}).reduce((sum, n) => sum + n, 0));
	const marked = $derived(Object.keys(sitting?.marks ?? {}).length);

	$effect.pre(() => {
		const allowed = screen.allowed;
		if (!allowed) confirming = false;
		untrack(() => { void session.setAllowed(allowed); });
	});
	$effect(() => { if (sitting && !blocked && !other) shown = true; });
	$effect(() => screen.setPaperReview(!!sitting?.finishedAt && !other));
	$effect(() => screen.setPaperPauseError(session.clockError !== ''));
	$effect(() => screen.setPaperPausing(session.clockSyncing));
	onDestroy(() => {
		screen.setPaperReview(false);
		screen.setPaperPauseError(false);
		screen.setPaperPausing(false);
	});

	onMount(() => {
		const current = session;
		void current.setAllowed(screen.allowed);
		void open();
		const timer = setInterval(() => current.tick(), 500);
		const visible = () => {
			if (document.visibilityState === 'hidden') current.leave();
			else void current.setAllowed(screen.allowed);
		};
		const stored = (e: StorageEvent) => {
			if (e.key === activePaperKey(account) || (!account && e.key?.startsWith('bio:paper:guest:'))) void current.refresh();
		};
		window.addEventListener('storage', stored);
		const retry = () => { if (current.clockError) void current.retryClock(); else void current.flush(); };
		document.addEventListener('visibilitychange', visible);
		window.addEventListener('online', retry);
		window.addEventListener('pagehide', current.leaveBound);
		window.addEventListener('pageshow', visible);
		return () => {
			clearInterval(timer);
			window.removeEventListener('online', retry);
			window.removeEventListener('storage', stored);
			window.removeEventListener('pagehide', current.leaveBound);
			window.removeEventListener('pageshow', visible);
			document.removeEventListener('visibilitychange', visible);
			current.dispose();
		};
	});

	async function open() {
		if (opening) return;
		opening = true;
		try { await session.open(page.url.searchParams.get('attempt')); }
		finally { opening = false; }
	}
	async function retryStatus() {
		if (checkingStatus) return;
		checkingStatus = true;
		try { await invalidate('bio:paper-status'); }
		finally { checkingStatus = false; }
	}
	async function start() {
		if (lock.status !== 'ready' || blocked || other) return;
		startError = !await screen.prepareSitting();
		if (startError || blocked || other) return;
		await session.start();
		if (session.sitting?.finishedAt) screen.setPaperReview(true);
		if (!session.sitting || session.sitting.finishedAt || blocked) return;
		const url = new URL((page.shallow?.url ?? page.url).href);
		url.searchParams.set('attempt', session.sitting.id);
		url.searchParams.delete('question');
		url.searchParams.delete('part');
		await goto(url, { shallow:true, replace:true, state:page.state });
	}
	async function finish() {
		await session.handIn();
		confirming = false;
	}
	function setMark(id: string, raw: string, max: number) {
		if (!raw.trim()) { session.mark(id, null); return; }
		const value = Number(raw);
		if (Number.isInteger(value) && value >= 0 && value <= max) session.mark(id, value);
	}
</script>

<div class="paper-shell">
	<header>
		<div class="paper-title">
			<a class="back" href={`/curriculum/papers#paper-${year}`} aria-label="Back to papers"><ArrowLeft size={18} aria-hidden="true" /></a>
			<h1>{year} paper</h1>
		</div>
		<div class="tools" class:empty={session.ready && !sitting}>
			{#if session.ready && sitting && !sitting.finishedAt && !other}
				<span class="timer" role="timer" aria-label="Time remaining"><Clock3 size={17} aria-hidden="true" />{clock}</span>
				<button class="primary" disabled={session.busy || blocked || !remaining} onclick={() => { confirming = true; requestAnimationFrame(() => cancel?.focus()); }}>Hand in</button>
			{:else if sitting?.finishedAt && lock.allowsAssistance}
				<a class="source" href={paperUrl} target="_blank" rel="noopener noreferrer">Question paper <ArrowUpRight size={15} aria-hidden="true" /></a>
			{/if}
		</div>
	</header>

	{#if session.ready && session.message && !blocked && !other}
		<div class="notice" role="status">{session.message}
			{#if session.retryFinish}<button class="quiet" onclick={() => session.handIn()}>Retry hand-in</button>
			{:else if sitting}<button class="quiet" onclick={() => session.flush()}>Retry save</button>{/if}
		</div>
	{/if}

	{#if other}
		<div class="opening">
			<a class="primary" data-sveltekit-reload href={`/curriculum/papers/sit/${other.year}?attempt=${other.id}`}>Resume {other.year} paper</a>
		</div>
	{:else if !session.ready}
		<div class="opening">
			{#if opening || !session.message}
				<LoadingStatus label="Opening paper…" />
			{:else}
				<p role="status">{session.message}</p>
				<button class="quiet" onclick={open}>Retry</button>
			{/if}
		</div>
	{:else if !sitting}
		<div class="start">
			<p class="facts">3 questions <span>·</span> 3 hours <span>·</span> {maximum} marks</p>
			<p>Leaving full screen or switching apps pauses the timer. Hand in to unlock Ask and marking.</p>
			{#if startError}<p role="status">Enter full screen to start this paper.</p>{/if}
			<div class="start-action">
				{#if lock.status === 'ready'}
					<button class="primary" disabled={session.busy || blocked} onclick={start}>{session.busy ? 'Starting…' : 'Start paper'}</button>
				{:else if lock.status === 'loading' || checkingStatus}
					<LoadingStatus label="Checking paper status…" compact />
				{:else}
					<p role="status">Paper status is temporarily unavailable.</p>
					<button class="quiet" onclick={retryStatus}>Retry</button>
				{/if}
			</div>
		</div>
	{:else}
		{#if blocked}
			<div class="opening">
				{#if session.clockSyncing}
					<LoadingStatus label="Resuming paper…" />
				{:else}
					<p role="status">{session.clockError || 'Paper paused.'}</p>
					<button class="quiet" disabled={!screen.allowed} onclick={() => session.retryClock()}>{session.clockError ? 'Retry' : 'Resume paper'}</button>
				{/if}
			</div>
		{:else if !remaining && !sitting.finishedAt}
			<div class="opening">{#if session.busy}<LoadingStatus label="Handing in…" />{:else}<p>Time is up.</p>{/if}</div>
		{/if}
		{#if shown}
			<div hidden={concealed} inert={concealed}>
				{#if confirming && !sitting.finishedAt}
					<div class="confirm" role="group" aria-label="Confirm hand-in">
						<div><strong>Hand in your paper?</strong><p>Your answers will be final.</p></div>
						<button class="quiet" bind:this={cancel} disabled={session.busy} onclick={() => confirming = false}>Keep working</button>
						<button class="primary" disabled={session.busy} onclick={finish}>Confirm hand-in</button>
					</div>
				{/if}
				{#if Object.keys(session.recovery).length}
					<details class="recovery">
						<summary>Local recovery copy</summary>
						<p>These edits differ from the answers saved on the server.{sitting.finishedAt ? '' : ' Copy any changes you want to keep into your answers.'}</p>
						{#each parts.filter((p) => Object.hasOwn(session.recovery, p.id)) as part (part.id)}
							<label>{part.label}<textarea readonly rows="4" value={session.recovery[part.id]}></textarea></label>
						{/each}
					</details>
				{/if}
				{#if sitting.finishedAt}
					<section class="review" aria-labelledby="mark-heading">
						<div class="review-top">
							<div><p class="eyebrow">{sitting.finishedAt >= sitting.deadline ? 'Time is up' : 'Handed in'}</p><h2 id="mark-heading">Mark your paper</h2></div>
							<a class="source" href={`/curriculum/papers/sit/${year}/scheme?attempt=${sitting.id}`} target="_blank" rel="noopener noreferrer">Official mark scheme <ArrowUpRight size={15} /></a>
						</div>
						<p>Check your programs and written answers against the scheme. Enter the marks you award each part.</p>
						<div class="mark-groups">
							{#each questions as q (q.number)}
								<fieldset><legend>Question {q.number}</legend>
									{#each parts.filter((p) => p.id.startsWith('q' + q.number)) as part (part.id)}
										<label><span>{part.label}</span><input type="number" min="0" max={part.max} step="1" inputmode="numeric"
											aria-label={`Marks for ${part.label}`} value={sitting.marks[part.id] ?? ''}
											onchange={(e) => { if (e.currentTarget.reportValidity()) setMark(part.id, e.currentTarget.value, part.max); }} /><span>/ {part.max}</span></label>
									{/each}
								</fieldset>
							{/each}
						</div>
						<div class="review-end"><strong>{score} / {maximum}</strong><span>{marked} of {parts.length} parts marked</span></div>
					</section>
				{/if}
				<PaperAnswers {year} {questions} sittingId={sitting.id} answers={sitting.answers} readonly={!!sitting.finishedAt} onchange={(key,value) => session.answer(key,value)} />
				<footer>
					{#if account && session.syncing}<span role="status">Saving…</span>{/if}
					{#if sitting.finishedAt}
						{#if startError}<span role="status">Enter full screen to start another sitting.</span>{/if}
						{#if screen.needsHomeScreen}
							<span>Open BIO from your Home Screen to start another sitting.</span>
						{:else if lock.status === 'ready'}
							<button class="quiet" disabled={session.busy} onclick={start}>Start another sitting</button>
						{:else if lock.status === 'loading' || checkingStatus}<LoadingStatus label="Checking paper status…" compact />
						{:else}<button class="quiet" onclick={retryStatus}>Retry paper status</button>{/if}
					{/if}
				</footer>
			</div>
		{/if}
	{/if}
</div>

<style>
	.paper-shell { width:min(100rem,calc(100% - clamp(1.25rem,3vw,3rem))); margin:0 auto 3rem; }
	.paper-title {display:flex;align-items:center;gap:.45rem;}
	.paper-title .back {flex:none;width:44px;justify-content:center;}
	.back,.source { display:inline-flex; align-items:center; gap:.38rem; min-height:40px; color:var(--link); font-size:.91rem; font-weight:610; text-decoration:none; }
	.back:hover,.source:hover { text-decoration:underline; }
	header,.tools,.review-top,.review-end,.confirm,footer { display:flex; align-items:center; gap:.8rem; }
	.review-top { justify-content:space-between; flex-wrap:wrap; }
	header { position:sticky; inset-block-start:var(--app-header-height, 48px); z-index:2; background:var(--paper); padding-block:.55rem; border-bottom:1px solid var(--line); justify-content:space-between; }
	.tools { justify-content:flex-end; min-block-size:44px; white-space:nowrap; }
	.eyebrow { margin:0 0 .3rem; color:var(--muted); font:.74rem var(--mono); letter-spacing:.08em; text-transform:uppercase; }
	h1,h2 { margin:0; font-family:'Newsreader Variable',serif; font-weight:520; line-height:1.08; }
	h1 {font-size:clamp(1.375rem,1.1rem + 1.1vw,1.875rem);}
	h2 {font-size:var(--section-title);}
	.timer { font: .95rem var(--mono); display:inline-flex; align-items:center; gap:.5rem; white-space:nowrap; }
	.opening { min-block-size:clamp(11rem,27svh,17rem); margin-block-start:.65rem; padding:1rem; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.65rem; text-align:center; background:var(--panel); border:1px solid var(--line); border-radius:.55rem; }
	.opening p { margin:0; color:var(--muted); }
	.start { max-width:34rem; padding:clamp(1.6rem,4vw,2.5rem) 0; }
	.tools.empty { display:none; }
	.start-action { min-block-size:44px; margin-top:1rem; display:flex; flex-wrap:wrap; align-items:center; gap:.65rem; }
	.start p,.review p,.confirm p { color:var(--muted); line-height:1.6; }
	.start .facts { color:var(--ink); font-weight:620; margin-bottom:.4rem; }
	.facts span {padding-inline:.2rem;color:var(--muted);}
	.primary,.quiet { min-height:42px; padding:.55rem .85rem; border-radius:.4rem; font:inherit; font-weight:620; text-decoration:none; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; }
	.primary { background:var(--accent); color:var(--on-accent); border:1px solid transparent; }
	.quiet { color:var(--ink); border:1px solid var(--line); background:var(--panel); }
	button:disabled {opacity:.65;cursor:wait;}
	.recovery {margin:1rem 0;padding:.85rem 1rem;border:1px solid var(--line);border-left:3px solid var(--amber);border-radius:.4rem;background:var(--panel);}
	.recovery summary {cursor:pointer;font-weight:630;}
	.recovery p {color:var(--muted);line-height:1.5;}
	.recovery label {display:block;margin-top:.6rem;font-weight:600;}
	.recovery textarea {display:block;width:100%;margin-top:.25rem;padding:.55rem;border:1px solid var(--line);background:var(--paper);color:var(--ink);font:.9rem/1.5 var(--mono);resize:vertical;}
	.notice,.confirm,.review {padding:1rem; border:1px solid var(--line); border-radius:.55rem; background:var(--panel); margin:1rem 0;}
	.confirm {flex-wrap:wrap;}
	.confirm div {margin-right:auto;}
	.confirm p {margin:.15rem 0;}
	.notice button {margin-left:.5rem;}
	.mark-groups {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem;}
	fieldset {min-width:0;margin:0;padding:.55rem .7rem;border:1px solid var(--line);border-radius:.35rem;}
	legend {color:var(--muted);font-size:.88rem;padding:0 .3rem;}
	fieldset label {display:flex;align-items:center;gap:.35rem;margin:.35rem 0;font-size:.88rem;}
	label span:first-child {margin-right:auto;}
	input {width:3.5rem;color:var(--ink);background:var(--surface,var(--panel));border:1px solid var(--line);border-radius:.25rem;padding:.3rem;font:inherit;}
	.review-end {margin-top:1rem;}
	.review-end span {color:var(--muted);font-size:.85rem;}
	footer {justify-content:flex-end;min-height:45px;color:var(--muted);}
	@media(max-width:640px){.mark-groups{grid-template-columns:1fr}.tools{gap:.5rem}.primary,.quiet,.source,.back{min-height:44px}input{font-size:1rem;}}
	@media(max-width:420px){header{display:grid;gap:.2rem}.tools{justify-content:flex-start;margin-inline-start:44px;}}
</style>
