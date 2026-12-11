import type { SolutionQuality } from './quality.js';

export type AssessmentMode = 'check' | 'transfer';

export interface AssessmentAttempt {
	mode: AssessmentMode;
	assistance: 'none' | 'used';
}

export interface AttemptResult {
	passed: boolean;
	passedCases: number;
	totalCases: number;
	assessment?: AssessmentAttempt;
}

export interface PracticeAttempt extends AttemptResult {
	questionId: string;
	attemptId: string;
	recordedAt: string;
	problemSnapshot?: string;
	/** Minutes east of UTC on the device at submission. Older attempts have no offset. */
	utcOffsetMinutes?: number;
}

export interface QuestionProgress {
	attempts: number;
	solved: boolean;
	best: PracticeAttempt;
	latest: PracticeAttempt;
	firstSolved?: PracticeAttempt;
	firstIndependent?: PracticeAttempt;
	lastIndependent?: PracticeAttempt;
	bestQuality?: SolutionQuality;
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
	const independent = attempt.passed && attempt.assessment?.assistance === 'none' ? attempt : undefined;
	if (!previous) {
		return {
			attempts: 1, solved: attempt.passed, best: attempt, latest: attempt,
			...(attempt.passed && { firstSolved: attempt }),
			...(independent && { firstIndependent: independent, lastIndependent: independent })
		};
	}
	if (previous.latest.attemptId === attempt.attemptId || previous.best.attemptId === attempt.attemptId) {
		return previous;
	}
	const improved = attempt.passedCases * previous.best.totalCases > previous.best.passedCases * attempt.totalCases;
	const firstSolved = earliestSolve(previous.firstSolved, previous.best, previous.latest, attempt);
	const firstIndependent = earliestSolve(previous.firstIndependent, independent);
	const lastIndependent = independent && (!previous.lastIndependent ||
		independent.recordedAt > previous.lastIndependent.recordedAt ||
		(independent.recordedAt === previous.lastIndependent.recordedAt && independent.attemptId > previous.lastIndependent.attemptId))
		? independent : previous.lastIndependent;
	return {
		attempts: previous.attempts + 1,
		solved: previous.solved || attempt.passed,
		best: improved ? attempt : previous.best,
		latest: attempt.recordedAt >= previous.latest.recordedAt ? attempt : previous.latest,
		...(firstSolved && { firstSolved }),
		...(firstIndependent && { firstIndependent }),
		...(lastIndependent && { lastIndependent }),
		...(previous.bestQuality && { bestQuality: previous.bestQuality })
	};
}
