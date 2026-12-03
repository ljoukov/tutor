import type { Track } from './types';

export type ExamPart = 'a' | 'b' | 'c' | 'd' | 'e' | 'f';

export interface WrittenPractice {
	prompt: string;
	answer: string;
}

export interface ExamPartCoverage {
	part: ExamPart;
	kind: 'code' | 'written';
	marks: number;
	skill: string;
	practiceIds: string[];
	drillIds?: string[];
	writtenPractice?: WrittenPractice;
}

export interface ExamQuestionCoverage {
	year: number;
	track: Track;
	parts: ExamPartCoverage[];
}
