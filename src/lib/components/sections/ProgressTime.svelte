<script lang="ts">
	import { resolve } from '$app/paths';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { onMount } from 'svelte';
	import { duration, type ActivityTimeDay } from '#lib/activity/time-summary.js';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import { dayAfter } from '#lib/progress/activity.js';
	import { progressAccountHeader } from '#lib/progress/model.js';

	let { account, today }: { account: string; today: string } = $props();
	const titleId = $props.id();
	const weekFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
	const dayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
	const dateValue = (date: string) => Date.parse(date + 'T12:00:00Z');
	const daysPerWeek = 7;
	const refreshInterval = 20_000;
	let saved = $state.raw<ActivityTimeDay[]>();
	let unavailable = $state(false);
	let weekOffset = $state(0);
	let retry: (() => void) | undefined = $state();

	const activeByDate = $derived(new Map(saved?.map(({ date, activeSeconds }) => [date, activeSeconds])));
	const total = $derived(saved?.reduce((sum, day) => sum + day.activeSeconds, 0));
	const latestDate = $derived(saved?.at(-1)?.date);
	const newest = $derived(latestDate && latestDate > today ? latestDate : today);
	const lastDay = $derived(dayAfter(newest, -weekOffset * daysPerWeek));
	const firstDay = $derived(dayAfter(lastDay, 1 - daysPerWeek));
	const canGoEarlier = $derived(Boolean(saved?.length && saved[0].date < firstDay));
	const range = $derived(weekFormat.formatRange(dateValue(firstDay), dateValue(lastDay)));
	const days = $derived(Array.from({ length: daysPerWeek }, (_, index) => {
		const date = dayAfter(firstDay, index);
		return { date, activeSeconds: activeByDate.get(date) };
	}));
	const weekMax = $derived(Math.max(1, ...days.map(({ activeSeconds }) => activeSeconds ?? 0)));
	const loading = $derived(!saved && !unavailable);

	function readDays(input: unknown): ActivityTimeDay[] | undefined {
		if (!Array.isArray(input)) return;
		const days = new Map<string, ActivityTimeDay>();
		for (const item of input) {
			if (typeof item?.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.date) ||
				!Number.isFinite(dateValue(item.date)) || dayAfter(item.date, 0) !== item.date ||
				!Number.isSafeInteger(item.activeSeconds) || item.activeSeconds < 0 || days.has(item.date)) return;
			days.set(item.date, { date: item.date, activeSeconds: item.activeSeconds });
		}
		return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
	}

	onMount(() => {
		const cancel = new AbortController();
		const cacheKey = 'bio:activity-time:v1:' + encodeURIComponent(account);
		try { saved = readDays(JSON.parse(localStorage.getItem(cacheKey) ?? 'null')); } catch {}
		let inFlight = false;
		let lastRead = 0;
		let readAgain = false;
		let timer: ReturnType<typeof setTimeout> | undefined;
		async function refresh() {
			if (inFlight) { readAgain = true; return; }
			inFlight = true;
			lastRead = Date.now();
			try {
				const response = await fetch(resolve('/api/activity/summary'), {
					headers: { [progressAccountHeader]: account },
					signal: AbortSignal.any([cancel.signal, AbortSignal.timeout(15_000)])
				});
				if (cancel.signal.aborted) return;
				if (response.status === 401 || response.status === 409) saved = undefined;
				if (!response.ok) throw new Error('Activity time unavailable');
				const days = readDays((await response.json()).days);
				if (!days) throw new Error('Invalid activity time');
				if (cancel.signal.aborted) return;
				saved = days;
				unavailable = false;
				try { localStorage.setItem(cacheKey, JSON.stringify(days)); } catch {}
			} catch {
				if (!cancel.signal.aborted) unavailable = true;
			} finally {
				inFlight = false;
				if (readAgain && !cancel.signal.aborted) {
					readAgain = false;
					schedule();
				}
			}
		}

		function schedule() {
			if (timer || cancel.signal.aborted || document.visibilityState !== 'visible') return;
			timer = setTimeout(() => { timer = undefined; void refresh(); }, Math.max(0, refreshInterval - (Date.now() - lastRead)));
		}
		const options = { signal: cancel.signal };
		window.addEventListener('bio:activity-ack', (event) => {
			if (event instanceof CustomEvent && event.detail?.account === account && event.detail?.batch?.slices?.length) schedule();
		}, options);
		window.addEventListener('focus', schedule, options);
		window.addEventListener('online', () => { void refresh(); }, options);
		retry = () => { void refresh(); };
		void refresh();
		return () => { cancel.abort(); clearTimeout(timer); };
	});
</script>

<section class="time-panel" aria-labelledby={titleId} aria-busy={loading}>
	<header>
		<h2 id={titleId}>Practice time</h2>
		<div class="total">
			<span>Total active time</span>
			<strong>{total === undefined ? '—' : duration(total)}</strong>
		</div>
	</header>
	<p class="definition">Reading, thinking, editing and Ask time in BIO.</p>

	<div class="week">
		<span class="range" aria-live="polite">{range}</span>
		<div class="navigation">
			<button type="button" aria-label="Earlier week" title="Earlier week" disabled={!canGoEarlier} onclick={() => weekOffset++}>
				<ChevronLeft size={18} aria-hidden="true" />
			</button>
			<button type="button" aria-label="Later week" title="Later week" disabled={weekOffset === 0} onclick={() => weekOffset--}>
				<ChevronRight size={18} aria-hidden="true" />
			</button>
		</div>
	</div>
	<dl class="days" aria-label="Daily active time">
		{#each days as day (day.date)}
			<div>
				<dt><time datetime={day.date}>{dayFormat.format(dateValue(day.date))}</time></dt>
				<dd>
					{#if loading}
						<span class="placeholder" aria-hidden="true"></span>
					{:else}
						<span class="track" aria-hidden="true">
							{#if day.activeSeconds}<span style:width={(100 * day.activeSeconds / weekMax) + '%'}></span>{/if}
						</span>
						<span class="value">
							{#if day.activeSeconds === undefined}<span aria-hidden="true">—</span><span class="sr">No activity record</span>
							{:else}{duration(day.activeSeconds)}{/if}
						</span>
					{/if}
				</dd>
			</div>
		{/each}
	</dl>
	<div class="status">
		{#if loading}
			<LoadingStatus label="Loading active time…" compact />
		{:else if unavailable}
			<span role="status">{saved ? 'Showing your last synced time.' : 'Active time is unavailable.'}</span>
			<button type="button" onclick={retry}>Retry</button>
		{:else if !saved?.length}
			<span role="status">No active time recorded yet.</span>
		{/if}
	</div>
</section>

<style>
	.time-panel { margin-top: clamp(1.4rem, 4vw, 2.25rem); padding: .9rem 1rem .6rem; background: var(--panel); border: 1px solid var(--line); border-radius: .72rem; }
	header, .week { display: flex; align-items: center; justify-content: space-between; gap: .5rem .8rem; }
	.total { display: flex; flex-direction: column; flex: none; gap: .12rem; text-align: right; }
	.total span, .definition, .status, .range { color: var(--muted); font-size: .85rem; }
	.total strong { font: 560 clamp(1.35rem, 1.1rem + .8vw, 2rem)/1.2 var(--display); font-variant-numeric: tabular-nums; }
	.definition { margin: 0; min-height: 1.45em; line-height: 1.45; }
	.week { margin-top: .45rem; min-block-size: 44px; }
	.range { font-weight: 620; }
	.navigation { display: flex; gap: .15rem; }
	.navigation button { display: grid; place-items: center; width: 44px; height: 44px; color: var(--link); border: 0; border-radius: .38rem; background: transparent; }
	.navigation button:enabled:hover { background: var(--hover); }
	.navigation button:disabled { color: var(--muted); opacity: .55; }
	.days { margin: 0; border-top: 1px solid var(--line); }
	.days div { display: grid; grid-template-columns: 6.6rem minmax(0, 1fr); gap: .35rem; align-items: center; min-block-size: 31px; padding: .24rem 0; border-bottom: 1px solid var(--line); }
	dt, dd { margin: 0; font-size: .84rem; line-height: 1.3; }
	dd { display: grid; grid-template-columns: minmax(0, 1fr) 4.65rem; gap: .65rem; align-items: center; }
	.value { text-align: right; font-weight: 620; font-variant-numeric: tabular-nums; white-space: nowrap; }
	.track, .placeholder { display: block; position: relative; block-size: .36rem; border-radius: .3rem; background: var(--soft); }
	.track span { display: block; block-size: 100%; border-radius: inherit; background: var(--link); }
	.placeholder { grid-column: 2; inline-size: 2.7rem; justify-self: end; }
	.status { display: flex; align-items: center; gap: .6rem; min-block-size: 44px; }
	.status button { flex: none; min-height: 44px; padding: 0 .15rem; border: 0; background: transparent; color: var(--link); font-weight: 620; }
	.status button:hover { text-decoration: underline; }
	.sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
