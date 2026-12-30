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

export function paperSourceLinks({ year, question, label }: PaperReference) {
	const match = /^Q([123])\(([a-f](?:,[a-f])*)\)$/.exec(question ?? '');
	if (!match || !year) return [];
	const number = Number(match[1]) as Track;
	return match[2].split(',').map((part) => ({
		href: paperPartHref(year, number, part),
		label: `${year} Q${number}(${part})`,
		title: label
	}));
}
