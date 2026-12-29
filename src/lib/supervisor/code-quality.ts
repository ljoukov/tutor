import type { ReportProblem } from './report.js';

export const aspects = [
	{ key: 'naming', label: 'Naming' },
	{ key: 'readability', label: 'Readability' },
	{ key: 'logic', label: 'Rule handling' },
	{ key: 'efficiency', label: 'Efficiency' }
] as const;
export type Aspect = typeof aspects[number]['key'];
export const levels = ['clear', 'refine', 'concern'] as const;
export type QualityReview = Record<Aspect, typeof levels[number]> & { note: string };

export interface QualityEntry {
	problem: ReportProblem;
	attemptId: string;
	solved: string;
	date: string;
	review?: QualityReview;
	noCode?: boolean;
	previousScore?: number;
}

export function qualityTrend(entries: QualityEntry[]) {
	const reviewed = entries.flatMap(({ review, problem, date }) => review ? [{ review, problem, date }] : []);
	// Compare equally sized, disjoint sets of first solves. Never count missing code as a low rating.
	const size = reviewed.length >= 4 ? Math.min(5, Math.floor(reviewed.length / 2)) : reviewed.length;
	const recent = reviewed.slice(0, size);
	const earlier = reviewed.slice(size, size * 2);
	function window(rows: typeof reviewed) {
		const ratings = rows.flatMap(({ problem }) => problem.rating ? [problem.rating.score] : []);
		return {
			size: rows.length, from: rows.at(-1)?.date, to: rows[0]?.date,
			low: ratings.length ? Math.min(...ratings) : null, high: ratings.length ? Math.max(...ratings) : null
		};
	}
	const measures = aspects.map(({ key, label }) => {
		const clear = (rows: typeof reviewed) => rows.filter(({ review }) => review[key] === 'clear').length;
		return { label, key, recent: clear(recent), earlier: clear(earlier) };
	});
	return { recent: window(recent), earlier: window(earlier), measures, total: reviewed.length };
}
