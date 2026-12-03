import { resolve } from '$app/paths';
import { progressAccountHeader } from '#lib/progress/model.js';
import { addSlices, clockSignal, liveProblem, localProblemPrefix, mergeDay, queuePrefix, queueSignal, storedDays } from './problem-local';
import { blankTotals, sumProblemDays, summariseProblemDay, type ProblemSpanDay, type ProblemTimeResponse } from './problem-time';
import type { ActivityBatch } from './types';

export function createProblemTime() {
	let summary = $state(blankTotals());
	let ready = $state(false);

	function watch(account:string|null, id:string) {
		const cancel = new AbortController();
		const options = {signal:cancel.signal};
		const key = localProblemPrefix(account,id);
		const cacheKey = 'bio:problem:server:' + encodeURIComponent(account ?? '') + ':' + encodeURIComponent(id);
		const prefix = account ? queuePrefix(account) : '';
		let server: ProblemTimeResponse | undefined;
		try { if (account) server = JSON.parse(localStorage.getItem(cacheKey) ?? 'null') ?? undefined; } catch {}
		// A cached snapshot can predate uploads acknowledged while another problem was open.
		// Use this device's journal until the newly mounted clock has its own snapshot.
		let useJournal = true;
		let offline = !navigator.onLine;
		let saved = storedDays(account,id);
		let queued = new Map<number,ProblemSpanDay>();
		let receipts = new Map<number,ProblemSpanDay>();
		let inFlight = new Map<number,ProblemSpanDay>();
		let fetching = false;
		let needsRefresh = false;
		let lastFetch = 0;
		let scheduled: ReturnType<typeof setTimeout> | undefined;

		function readQueue() {
			queued = new Map();
			if (!account) return;
			try {
				for (let i=0; i<localStorage.length; i++) {
					const k = localStorage.key(i);
					if (k?.startsWith(prefix)) {
						const batch = JSON.parse(localStorage.getItem(k) ?? 'null') as ActivityBatch | null;
						if (batch) addSlices(queued,id,batch.slices);
					}
				}
			} catch {}
		}

		function update() {
			const days = new Map(server?.days.map((d)=>[d.day,d]));
			const extras = new Map<number,ProblemSpanDay>();
			if (useJournal || offline) {
				for (const d of saved.values()) mergeDay(extras,d);
			}
			for (const d of queued.values()) mergeDay(extras,d);
			for (const d of receipts.values()) mergeDay(extras,d);
			for (const d of inFlight.values()) mergeDay(extras,d);
			for (const d of liveProblem(account,id)?.values() ?? []) mergeDay(extras,d);
			for (const [day,extra] of extras) {
				const expected = server?.detail.find((entry)=>entry.day === day);
				if (expected) mergeDay(extras,expected);
				else if (days.has(day)) continue; // Fetch exact intervals before combining overlapping measurements.
				const next = summariseProblemDay(extras.get(day) ?? extra);
				if (next) days.set(day,next);
			}
			summary = sumProblemDays([...days.values()]);
			ready = !account || !!server || offline || saved.size > 0;
		}

		async function fetchState() {
			if (!account || cancel.signal.aborted) return;
			if (fetching) { needsRefresh=true; return; }
			fetching = true;
			lastFetch = Date.now();
			const inRequest = receipts;
			inFlight = inRequest;
			receipts = new Map();
			try {
				const current = Math.floor(Date.now()/86_400_000);
				const requested = [...new Set([current,current-1,...queued.keys(),...inRequest.keys(),...(liveProblem(account,id)?.keys() ?? [])])];
				const detail = new Map<number,ProblemSpanDay>();
				let result: ProblemTimeResponse | undefined;
				for (let i=0; i<requested.length; i+=8) {
					const params = new URLSearchParams({questionId:id});
					for (const d of requested.slice(i,i+8)) params.append('day',String(d));
					const response = await fetch(resolve('/api/activity/problem')+'?'+params, {
						headers:{[progressAccountHeader]:account},signal:cancel.signal
					});
					if (!response.ok) throw new Error('Unavailable');
					result = await response.json() as ProblemTimeResponse;
					for (const d of result.detail) detail.set(d.day,d);
				}
				if (cancel.signal.aborted || !result) return;
				server = {days:result.days,detail:[...detail.values()]};
				useJournal = false;
				offline = false;
				try { localStorage.setItem(cacheKey,JSON.stringify(server)); } catch {}
			} catch {
				if (cancel.signal.aborted) return;
				for (const d of inRequest.values()) mergeDay(receipts,d);
				offline = true;
			} finally {
				fetching = false;
				inFlight = new Map();
				if (!cancel.signal.aborted) {
					readQueue(); update();
					if (needsRefresh) { needsRefresh=false; schedule(); }
				}
			}
		}
		function schedule() {
			if (!account || scheduled || cancel.signal.aborted) return;
			scheduled = setTimeout(() => { scheduled=undefined; void fetchState(); }, Math.max(0,10_000-(Date.now()-lastFetch)));
		}
		function receive(batch: ActivityBatch) {
			addSlices(receipts,id,batch.slices);
			readQueue(); update(); schedule();
		}
		function onSignal(e: Event) {
			if (!(e instanceof CustomEvent) || e.detail === id) update();
		}
		function onQueue() {
			saved=storedDays(account,id); readQueue(); update();
			if (account && (!server || offline)) schedule();
		}
		function onStorage(e:StorageEvent) {
			if (e.key?.startsWith(key)) { saved=storedDays(account,id); update(); }
			if (account && e.key?.startsWith(prefix)) {
				if (e.oldValue && !e.newValue) {
					try { receive(JSON.parse(e.oldValue)); } catch {}
				} else { readQueue(); update(); }
			}
		}
		function onAck(e:Event) {
			if (e instanceof CustomEvent && account && e.detail.account === account) receive(e.detail.batch);
		}
		function foreground() { if (document.visibilityState==='visible') schedule(); }
		window.addEventListener(clockSignal,onSignal,options);
		window.addEventListener(queueSignal,onQueue,options);
		window.addEventListener('bio:activity-ack',onAck,options);
		window.addEventListener('storage',onStorage,options);
		window.addEventListener('online',foreground,options);
		window.addEventListener('focus',foreground,options);
		document.addEventListener('visibilitychange',foreground,options);
		const timer = account ? window.setInterval(foreground,60_000) : undefined;
		readQueue(); update(); void fetchState();
		return () => {cancel.abort(); clearTimeout(scheduled); clearInterval(timer);};
	}
	return {watch, get summary() {return summary;}, get ready() {return ready;}};
}
