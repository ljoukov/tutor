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
	/** One unbroken visit to a check. Never reused for a second opening or for practice. */
	checkSession?: string;
}

export interface PracticeAttempt extends AttemptResult {
	/** Absent on work submitted before the course had versioned objectives. */
	curriculum?: string;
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
	/** Absent on older summaries where an earlier failed attempt may not be known. */
	firstAttempt?: PracticeAttempt;
	firstSolved?: PracticeAttempt;
	firstIndependent?: PracticeAttempt;
	lastIndependent?: PracticeAttempt;
	lastFailedCheck?: PracticeAttempt;
	bestQuality?: SolutionQuality;
}

export type ProgressMap = Record<string, QuestionProgress>;
export const progressAccountHeader = 'x-bio-progress-account';

/** A learner can debug a failed submission during this visit, without seeing a hint. */
export function canContinueCheck(record: QuestionProgress | undefined, session: string) {
	return !record || (!record.solved && record.latest.checkSession === session &&
		(!record.firstAttempt || record.firstAttempt.checkSession === session && record.firstAttempt.assessment?.assistance === 'none') &&
		record.latest.assessment?.assistance === 'none');
}

export function earliestSolve(...attempts: (PracticeAttempt | undefined)[]): PracticeAttempt | undefined {
	let first: PracticeAttempt | undefined;
	for (const attempt of attempts) {
		if (!attempt?.passed) continue;
		if (!first || attempt.recordedAt < first.recordedAt ||
			(attempt.recordedAt === first.recordedAt && attempt.attemptId < first.attemptId)) first = attempt;
	}
	return first;
}

function latestAttempt(...attempts: (PracticeAttempt | undefined)[]) {
	let last: PracticeAttempt | undefined;
	for (const attempt of attempts) {
		if (!attempt) continue;
		if (!last || attempt.recordedAt > last.recordedAt ||
			(attempt.recordedAt === last.recordedAt && attempt.attemptId > last.attemptId)) last = attempt;
	}
	return last;
}

function failedCheck(attempt: PracticeAttempt | undefined) {
	return attempt && !attempt.passed && attempt.assessment?.assistance === 'none' ? attempt : undefined;
}

export function addAttempt(previous: QuestionProgress | undefined, attempt: PracticeAttempt): QuestionProgress {
	const independent = attempt.passed && attempt.assessment?.assistance === 'none' ? attempt : undefined;
	const lastFailedCheck = latestAttempt(previous?.lastFailedCheck, failedCheck(previous?.best),
		failedCheck(previous?.latest), failedCheck(attempt));
	if (!previous) {
		return {
			attempts: 1, solved: attempt.passed, best: attempt, latest: attempt, firstAttempt: attempt,
			...(attempt.passed && { firstSolved: attempt }),
			...(lastFailedCheck && { lastFailedCheck }),
			...(independent && { firstIndependent: independent, lastIndependent: independent })
		};
	}
	if ([previous.latest, previous.best, previous.firstAttempt, previous.firstSolved,
		previous.firstIndependent, previous.lastIndependent, previous.lastFailedCheck].some(item => item?.attemptId === attempt.attemptId)) {
		return previous;
	}
	const first = previous.firstAttempt ?? (previous.attempts === 1 ? previous.latest : undefined);
	const firstAttempt = first && (first.recordedAt < attempt.recordedAt ||
		first.recordedAt === attempt.recordedAt && first.attemptId <= attempt.attemptId ? first : attempt);
	const improved = attempt.passedCases * previous.best.totalCases > previous.best.passedCases * attempt.totalCases;
	const firstSolved = earliestSolve(previous.firstSolved, previous.best, previous.latest, attempt);
	const firstIndependent = earliestSolve(previous.firstIndependent, independent);
	const lastIndependent = latestAttempt(previous.lastIndependent, independent);
	return {
		attempts: previous.attempts + 1,
		solved: previous.solved || attempt.passed,
		best: improved ? attempt : previous.best,
		latest: attempt.recordedAt >= previous.latest.recordedAt ? attempt : previous.latest,
		...(firstAttempt && { firstAttempt }),
		...(firstSolved && { firstSolved }),
		...(firstIndependent && { firstIndependent }),
		...(lastIndependent && { lastIndependent }),
		...(lastFailedCheck && { lastFailedCheck }),
		...(previous.bestQuality && { bestQuality: previous.bestQuality })
	};
}
