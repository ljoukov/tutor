export interface AttemptResult {
	passed: boolean;
	passedCases: number;
	totalCases: number;
}

export interface PracticeAttempt extends AttemptResult {
	questionId: string;
	attemptId: string;
	recordedAt: string;
	/** Minutes east of UTC on the device at submission. Older attempts have no offset. */
	utcOffsetMinutes?: number;
}

export interface QuestionProgress {
	attempts: number;
	solved: boolean;
	best: PracticeAttempt;
	latest: PracticeAttempt;
	firstSolved?: PracticeAttempt;
}

export type ProgressMap = Record<string, QuestionProgress>;
export const progressAccountHeader = 'x-bio-progress-account';

export function earliestSolve(...attempts: (PracticeAttempt | undefined)[]): PracticeAttempt | undefined {
	let first: PracticeAttempt | undefined;
	for (const attempt of attempts) {
		if (!attempt?.passed) continue;
		if (!first || attempt.recordedAt < first.recordedAt ||
			(attempt.recordedAt === first.recordedAt && attempt.attemptId < first.attemptId)) first = attempt;
	}
	return first;
}

export function addAttempt(previous: QuestionProgress | undefined, attempt: PracticeAttempt): QuestionProgress {
	if (!previous) {
		return {
			attempts: 1, solved: attempt.passed, best: attempt, latest: attempt,
			...(attempt.passed && { firstSolved: attempt })
		};
	}
	if (previous.latest.attemptId === attempt.attemptId || previous.best.attemptId === attempt.attemptId) {
		return previous;
	}
	const improved = attempt.passedCases * previous.best.totalCases > previous.best.passedCases * attempt.totalCases;
	const firstSolved = earliestSolve(previous.firstSolved, previous.best, previous.latest, attempt);
	return {
		attempts: previous.attempts + 1,
		solved: previous.solved || attempt.passed,
		best: improved ? attempt : previous.best,
		latest: attempt.recordedAt >= previous.latest.recordedAt ? attempt : previous.latest,
		...(firstSolved && { firstSolved })
	};
}
