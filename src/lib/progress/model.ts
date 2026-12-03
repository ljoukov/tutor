export interface AttemptResult {
	passed: boolean;
	passedCases: number;
	totalCases: number;
}

export interface PracticeAttempt extends AttemptResult {
	questionId: string;
	attemptId: string;
	recordedAt: string;
}

export interface QuestionProgress {
	attempts: number;
	solved: boolean;
	best: PracticeAttempt;
	latest: PracticeAttempt;
}

export type ProgressMap = Record<string, QuestionProgress>;
export const progressAccountHeader = 'x-bio-progress-account';

export function addAttempt(previous: QuestionProgress | undefined, attempt: PracticeAttempt): QuestionProgress {
	if (!previous) {
		return { attempts: 1, solved: attempt.passed, best: attempt, latest: attempt };
	}
	if (previous.latest.attemptId === attempt.attemptId || previous.best.attemptId === attempt.attemptId) {
		return previous;
	}
	const improved = attempt.passedCases * previous.best.totalCases > previous.best.passedCases * attempt.totalCases;
	return {
		attempts: previous.attempts + 1,
		solved: previous.solved || attempt.passed,
		best: improved ? attempt : previous.best,
		latest: attempt.recordedAt >= previous.latest.recordedAt ? attempt : previous.latest
	};
}
