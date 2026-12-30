import type { WorkSnapshot } from './work-snapshot.js';

export const activityModes = ['editing', 'thinking', 'ask', 'reading', 'away', 'idle', 'break'] as const;
export const activityKinds = ['edit', 'answerEdit', 'run', 'submit', 'askOpen', 'askTurn', 'interruption', 'return', 'breakStart', 'breakEnd', 'returnReason'] as const;
export const screenInterruptions = ['exit', 'split', 'hidden', 'blur'] as const;
export type ScreenInterruption = typeof screenInterruptions[number];
export const activityOutcomes = ['passed', 'wrong-answer', 'syntax-error', 'runtime-error', 'timeout', 'stopped', 'runner-error', 'reference', 'paper', 'thinking', 'distracted', 'other', 'break', ...screenInterruptions] as const;

export type ActivityMode = typeof activityModes[number];
export type ActivityKind = typeof activityKinds[number];
export type ActivityOutcome = typeof activityOutcomes[number];

interface TimedRecord {
	id: string;
	localDate: string;
	/** Minutes east of UTC, as reported on the student's device. */
	offsetMinutes: number;
	resource?: string;
	problemSnapshot?: string;
}

export interface ActivitySlice extends TimedRecord {
	from: number;
	to: number;
	mode: ActivityMode;
	evaluating?: true;
}
export interface ActivityEvent extends TimedRecord {
	at: number;
	kind: ActivityKind;
	outcome?: ActivityOutcome;
	operations?: number;
	inserted?: number;
	deleted?: number;
	cases?: number;
	failedCases?: number;
	snapshot?: WorkSnapshot;
	runOutput?: string;
	attemptId?: string;
}

export interface ActivityBatch {
	slices: ActivitySlice[];
	events: ActivityEvent[];
}
