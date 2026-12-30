import type { Aspect, QualityReview } from './code-quality.js';

export interface QualityChange {
	aspect: Aspect;
	explanation: string;
	/** One-based inclusive line numbers in the submitted source. */
	from: number;
	to: number;
	/** null explains a strength, an empty string removes the selected lines. */
	after: string | null;
}

export interface QualityDetail {
	strength: string;
	changes: QualityChange[];
	check: string;
}

export interface QualityDetailState {
	status: 'available' | 'pending' | 'generating' | 'ready' | 'unavailable';
	review?: QualityReview;
	gems?: 1 | 2 | 3;
	detail?: QualityDetail;
	regenerated?: true;
}

export const sourceLines = (code: string) => code.replace(/\r\n?/g, '\n').split('\n');

/** The examples and complete revision always come from the same verified edits. */
export function revisedSolution(code: string, changes: QualityChange[]) {
	const lines = sourceLines(code);
	const updated: string[] = [];
	let next = 0;
	for (const { from, to, after } of changes) {
		if (after === null) continue;
		if (from <= next || to < from || to > lines.length) throw new Error('Invalid solution edit.');
		updated.push(...lines.slice(next, from - 1));
		if (after) updated.push(after);
		next = to;
	}
	return [...updated, ...lines.slice(next)].join('\n');
}
