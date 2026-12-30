import type { PracticeAttempt } from './model';

export const textAssessments = ['matched', 'partial', 'revisit'] as const;

export interface TextGrade {
	verdict: 'correct' | 'partial' | 'incorrect';
	feedback: string;
}

/** Earlier self-assessed answers have no model judgment. */
export interface TextCompletion {
	kind: 'text';
	questionId: string;
	attemptId: string;
	recordedAt: string;
	problemSnapshot?: string;
	answer: string;
	grade?: TextGrade;
	assessment?: (typeof textAssessments)[number];
	utcOffsetMinutes?: number;
}

export type RecommendationAttempt = PracticeAttempt | TextCompletion;

/** Just enough for Progress. Never include a learner's answer, feedback or the mark scheme. */
export interface WrittenResult {
	id: string;
	title: string;
	at: string;
	verdict: TextGrade['verdict'] | 'unmarked';
	techniques: string[];
	ids: string[];
}
