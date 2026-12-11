import type { AskNotice, TutorPracticeRequest } from './protocol.js';

export type AskScope = 'general' | `exercise/${string}` | `written/${string}`;

export interface AskThreadSummary {
	id: string;
	title: string;
	updatedAt: number;
	turnCount: number;
}

export interface AskStoredTurn {
	id: string;
	sequence: number;
	request: TutorPracticeRequest;
	problemSnapshot?: string;
	caseLabel?: string;
	reply: string;
	reasoning?: string[];
	notice?: AskNotice;
	qualityReview?: true;
	status: 'pending' | 'failed' | 'answered';
	createdAt: number;
	answeredAt?: number;
}

export interface AskThreadView {
	activeId: string;
	threadId: string;
	closed?: true;
	turns: AskStoredTurn[];
	beforeTurn: number | null;
	threads: AskThreadSummary[];
	beforeThread: string | null;
}
