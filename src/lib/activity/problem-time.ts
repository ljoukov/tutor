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
export interface ProblemDaySummary extends ProblemTotals { day: number; first: number; last: number }
export interface ProblemSpanDay { day: number; present: SecondRange[]; engaged: SecondRange[] }
export interface ProblemTimeResponse { days: ProblemDaySummary[]; detail: ProblemSpanDay[]; finishedAt?: number }
/** Retain samples whose midpoints precede the first accepted submission. */
export function clipProblemDay(day: ProblemSpanDay, finishedAt: number): ProblemSpanDay {
	const until = Math.ceil((finishedAt - 500) / 1000);
	const before = (ranges: SecondRange[]) => ranges.filter(([start]) => start < until)
		.map(([start, end]): SecondRange => [start, Math.min(end, until)]);
	return { day:day.day, present:before(day.present), engaged:before(day.engaged) };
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

function addGap(totals: ProblemTotals, gap: number) {
	if (gap >= problemSessionGapSeconds) totals.sessions++;
	else if (gap > 0) { totals.interruptions++; totals.interruptionSeconds += gap; }
}

export function summariseProblemDay({day,present,engaged}: ProblemSpanDay): ProblemDaySummary | null {
	const spans = unite(present);
	if (!spans.length) return null;
	const summary: ProblemDaySummary = { ...blankTotals(), day, first: spans[0][0], last: spans.at(-1)![1], sessions: 1 };
	for (let i=1; i<spans.length; i++) addGap(summary, spans[i][0]-spans[i-1][1]);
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
			addGap(totals,day.first-previous.last);
		}
		previous = day;
	}
	return totals;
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
