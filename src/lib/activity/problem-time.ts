import { problemSessionGapSeconds } from './session-gap.ts';
export { problemSessionGapSeconds };
/** Absolute, half-open UTC seconds. */
export type SecondRange = [start: number, end: number];
export interface ProblemTotals {
	engagedSeconds: number;
	sessions: number;
	interruptions: number;
	interruptionSeconds: number;
}
export interface ProblemDaySummary extends ProblemTotals { day: number; first: number; last: number; endedByBreak?: boolean }
export interface ProblemSpanDay { day: number; present: SecondRange[]; engaged: SecondRange[]; breaks?: number[] }
/** finishedAt marks the first accepted submission. Both arrays cover all practice. */
export interface ProblemTimeResponse { days: ProblemDaySummary[]; detail: ProblemSpanDay[]; finishedAt?: number }
/** Retain samples whose midpoints precede the first accepted submission. */
export function clipProblemDay(day: ProblemSpanDay, finishedAt: number): ProblemSpanDay {
	const until = Math.ceil((finishedAt - 500) / 1000);
	const before = (ranges: SecondRange[]) => ranges.filter(([start]) => start < until)
		.map(([start, end]): SecondRange => [start, Math.min(end, until)]);
	const breaks = day.breaks?.filter(at => at < until);
	return { day:day.day, present:before(day.present), engaged:before(day.engaged), ...(breaks?.length && {breaks}) };
}
export const blankTotals = (): ProblemTotals => ({ engagedSeconds: 0, sessions: 0, interruptions: 0, interruptionSeconds: 0 });
export function unite(ranges: readonly SecondRange[]): SecondRange[] {
	const merged: SecondRange[] = [];
	for (const [start, end] of [...ranges].sort((a,b) => a[0]-b[0])) {
		if (end <= start) continue;
		const last = merged.at(-1);
		if (last && start <= last[1]) last[1] = Math.max(last[1], end);
		else merged.push([start,end]);
	}
	return merged;
}

function addGap(totals: ProblemTotals, gap: number, interrupted = false) {
	if (interrupted || gap >= problemSessionGapSeconds) totals.sessions++;
	if (gap > 0 && gap < problemSessionGapSeconds) { totals.interruptions++; totals.interruptionSeconds += gap; }
}

export function summariseProblemDay({day,present,engaged,breaks=[]}: ProblemSpanDay): ProblemDaySummary | null {
	const spans = unite(present);
	if (!spans.length) return null;
	const summary: ProblemDaySummary = { ...blankTotals(), day, first: spans[0][0], last: spans.at(-1)![1], sessions: 1 };
	// An explicit screen interruption ends the sitting even if the student returns
	// within one sample. Count the new sitting only once we see more work.
	const boundaries = [...new Set(breaks)].sort((a,b) => a-b);
	let index = 0;
	for (const [i,[from,to]] of spans.entries()) {
		const before = index;
		while (boundaries[index] <= from) index++;
		if (i) addGap(summary, from-spans[i-1][1], index > before);
		while (boundaries[index] < to) { summary.sessions++; index++; }
	}
	if (index < boundaries.length) summary.endedByBreak = true;
	for (const [from,to] of unite(engaged)) summary.engagedSeconds += to-from;
	return summary;
}

export function sumProblemDays(days: readonly ProblemDaySummary[]): ProblemTotals {
	const totals = blankTotals();
	let previous: ProblemDaySummary | undefined;
	for (const day of [...days].sort((a,b) => a.day-b.day)) {
		totals.engagedSeconds += day.engagedSeconds;
		totals.sessions += day.sessions;
		totals.interruptions += day.interruptions;
		totals.interruptionSeconds += day.interruptionSeconds;
		if (previous) {
			totals.sessions--;
			addGap(totals,day.first-previous.last,previous.endedByBreak);
		}
		previous = day;
	}
	return totals;
}

/** Split only the day containing the first solve. Later work stays in the total. */
export function secondsToFirstSolve(days: readonly ProblemDaySummary[], exact: ReadonlyMap<number, ProblemSpanDay>, solvedAt?: number) {
	if (solvedAt === undefined) return;
	const until = Math.ceil((solvedAt - 500) / 1000);
	let seconds = 0;
	for (const day of days) {
		if (day.last <= until) seconds += day.engagedSeconds;
		else if (day.first < until) {
			const spans = exact.get(day.day);
			if (!spans) return; // Wait for boundary detail rather than estimate a partial day.
			seconds += summariseProblemDay(clipProblemDay(spans, solvedAt))?.engagedSeconds ?? 0;
		}
	}
	return seconds;
}

export function screenBreak(at: number) {
	// Attach the boundary to the day of the last eligible midpoint, including
	// when an interruption begins exactly at midnight.
	const end = Math.ceil((at-500)/1000);
	return { day: Math.floor((end-1)/86_400), end };
}

export function appendSpan(days: Map<number,ProblemSpanDay>, from: number, to: number, engaged: boolean) {
	while (from < to) {
		const day = Math.floor(from/86_400);
		const end = Math.min(to, (day+1)*86_400);
		let current = days.get(day);
		if (!current) { current={day,present:[],engaged:[]}; days.set(day,current); }
		current.present = unite([...current.present,[from,end]]);
		if (engaged) current.engaged = unite([...current.engaged,[from,end]]);
		from = end;
	}
}
