import { editSnapshotLimit, workSnapshot } from './work-snapshot.ts';
import type { ActivityEvent, ActivityKind, ActivityOutcome } from './types';

export type ActionDetail = Pick<ActivityEvent, 'outcome' | 'operations' | 'inserted' | 'deleted' | 'cases' | 'failedCases' | 'snapshot' | 'attemptId' | 'runOutput'>;
export const actionSignal = 'bio:practice-activity';
export const evaluationSignal = 'bio:problem-evaluation';

export function setProblemEvaluating(questionId: string, evaluating: boolean) {
	if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(evaluationSignal, { detail: { questionId, evaluating } }));
}

export function noteStudyEvent(kind: ActivityKind, details: ActionDetail = {}) {
	if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(actionSignal, { detail: { kind, ...details } }));
}

export function noteAnswerEdit(before: string, after: string) {
	if (before === after) return;
	const limit = Math.min(before.length, after.length);
	let prefix = 0, suffix = 0;
	while (prefix < limit && before[prefix] === after[prefix]) prefix++;
	while (suffix < limit - prefix && before[before.length - 1 - suffix] === after[after.length - 1 - suffix]) suffix++;
	noteStudyEvent('answerEdit', { operations: 1, inserted: after.length - prefix - suffix, deleted: before.length - prefix - suffix, snapshot: workSnapshot(after, editSnapshotLimit) });
}

export function setPracticeBreak(paused: boolean) {
	noteStudyEvent(paused ? 'breakStart' : 'breakEnd');
}

// Runner diagnostics are recorded as outcomes without error text or test inputs.
export function runOutcome(cases: readonly {status: string; stderr: string}[], checkExpected = true): ActivityOutcome {
	const failed = cases.find((item) => item.status === 'timeout') ?? cases.find((item) => item.status === 'error') ??
		(checkExpected ? cases.find((item) => item.status === 'wrong-answer') : undefined);
	if (!failed) return 'passed';
	if (failed.status === 'timeout') return 'timeout';
	if (failed.status === 'wrong-answer') return 'wrong-answer';
	return /(?:SyntaxError|IndentationError|TabError):/.test(failed.stderr) ? 'syntax-error' : 'runtime-error';
}
