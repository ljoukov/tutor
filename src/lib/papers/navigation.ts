import type { ExamPart } from '#lib/curriculum/coverage-types.js';
import type { PaperReference, Track } from '#lib/curriculum/types.js';

export interface PaperQuestionLinks {
	number: Track;
	title: string;
	parts: { part: ExamPart; marks: number }[];
	practice: { id: string; title: string }[];
}

export function paperPartHref(year: number, question: Track, part = 'a') {
	return part === 'a'
		? `/curriculum/papers/${year}/q${question}`
		: `/text/paper-${year}-q${question}${part}?from=papers&year=${year}`;
}

// Practice cites paper parts without turning them into routes into the paper reader.
export function paperSourceLabels({ year, question }: PaperReference) {
	const match = /^Q([123])\(([a-f](?:,[a-f])*)\)$/.exec(question ?? '');
	if (!match || !year) return [];
	return match[2].split(',').map(part => `${year} Q${match[1]}(${part})`);
}
