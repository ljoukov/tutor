import { appendSpan, unite, type ProblemSpanDay } from './problem-time';
import type { ActivityMode, ActivitySlice } from './types';

export const clockSignal = 'bio:problem-clock';
export const queueSignal = 'bio:problem-queue';
const excluded = new Set(['home','progress','papers','practice','curriculum']);
const engagedModes = new Set<ActivityMode>(['reading','editing','thinking','ask']);
export function countsPresence(mode: ActivityMode) { return engagedModes.has(mode) || mode === 'idle'; }
export function isProblemResource(id?: string): id is string { return !!id && !excluded.has(id) && !/^paper-\d{4}$/.test(id); }
const tag = (account: string | null) => account ? 'user:' + encodeURIComponent(account) : 'guest';
export const localProblemPrefix = (account: string | null, id: string) => 'bio:problem:v1:' + tag(account) + ':' + encodeURIComponent(id) + ':';
export const queuePrefix = (account: string) => 'bio:activity:v1:' + encodeURIComponent(account) + ':';

export function mergeDay(to: Map<number,ProblemSpanDay>, day: ProblemSpanDay) {
	const old = to.get(day.day);
	to.set(day.day, {day:day.day, present:unite([...(old?.present ?? []),...day.present]), engaged:unite([...(old?.engaged ?? []),...day.engaged])});
}

function addTime(days: Map<number,ProblemSpanDay>, from: number, to: number, mode: ActivityMode) {
	if (countsPresence(mode)) appendSpan(days,Math.ceil((from-500)/1000),Math.ceil((to-500)/1000),engagedModes.has(mode));
}

export function addSlices(days: Map<number,ProblemSpanDay>, id: string, slices: ActivitySlice[]) {
	for (const s of slices) if (s.resource === id) addTime(days,s.from,s.to,s.evaluating ? 'idle' : s.mode);
}

const live = new Map<string, Map<number,ProblemSpanDay>>();
export const liveProblem = (account:string|null,id:string) => live.get(localProblemPrefix(account,id));
export function createProblemJournal(account:string|null) {
	let documentId: string = crypto.randomUUID();
	const hydration = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
	const namespace = 'bio:problem:tab:' + tag(account);
	try {
		if (hydration?.type === 'reload') documentId = sessionStorage.getItem(namespace) ?? documentId;
		sessionStorage.setItem(namespace,documentId);
	} catch {}
	const changes = new Map<string,Map<number,ProblemSpanDay>>();

	function record(id:string, from:number, to:number, mode:ActivityMode) {
		if (!isProblemResource(id) || !countsPresence(mode) || Math.ceil((from-500)/1000) >= Math.ceil((to-500)/1000)) return;
		const key = localProblemPrefix(account,id);
		let pending = changes.get(key);
		if (!pending) { pending=new Map(); changes.set(key,pending); live.set(key,pending); }
		addTime(pending,from,to,mode);
		window.dispatchEvent(new CustomEvent(clockSignal,{detail:id}));
	}

	function flush() {
		for (const [prefix, days] of changes) {
			for (const day of days.values()) {
				const key = prefix + day.day + ':' + documentId;
				try {
					const combined = new Map<number,ProblemSpanDay>();
					const old = localStorage.getItem(key);
					if (old) mergeDay(combined,JSON.parse(old));
					mergeDay(combined,day);
					localStorage.setItem(key,JSON.stringify(combined.get(day.day)));
				} catch { /* The in-memory view remains useful if storage is unavailable. */ continue; }
				days.delete(day.day);
			}
			if (!days.size) { live.delete(prefix); changes.delete(prefix); }
		}
		window.dispatchEvent(new Event(queueSignal));
	}
	return { record, flush, namespace };
}

export function storedDays(account:string|null, id:string) {
	const result = new Map<number,ProblemSpanDay>();
	const prefix = localProblemPrefix(account,id);
	try {
		for (let i=0; i<localStorage.length; i++) {
			const key = localStorage.key(i);
			if (key?.startsWith(prefix)) {
				const day = JSON.parse(localStorage.getItem(key) ?? 'null') as ProblemSpanDay | null;
				if (day && Array.isArray(day.present) && Array.isArray(day.engaged)) mergeDay(result,day);
			}
		}
	} catch {}
	return result;
}
