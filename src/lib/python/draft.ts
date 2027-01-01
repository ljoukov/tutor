import type { AssessmentMode } from '#lib/progress/model.js';

export const pythonDraftAccountHeader = 'x-draft-account';
export const pythonDraftCodeLimit = 64 * 1024;
export const pythonDraftHistoryLimit = 256 * 1024;
export const pythonDraftHistorySteps = 100;

export function practiceDraftKey(account: string | null, id: string) {
	return account === null ? `bio-tutor:python-draft:${id}` : `bio-tutor:account:v2:${encodeURIComponent(account)}:draft:${id}`;
}

export interface PythonDraftScope {
	questionId: string;
	assessment: AssessmentMode | null;
}

export interface PythonDraftHistory {
	version: 1;
	done: Record<string, unknown>[];
	undone: Record<string, unknown>[];
}

export interface PythonDraft {
	code: string;
	history: PythonDraftHistory | null;
	revision: string;
	updatedAt: number;
}

export interface PythonDraftResponse {
	draft: PythonDraft | null;
	assisted: boolean;
}

export interface PythonDraftWrite extends PythonDraftScope, Omit<PythonDraft, 'updatedAt'> {
	baseRevision: string | null;
	assisted: boolean;
}
