export type TutorAction = 'hint' | 'ask' | 'unlock';

export interface TutorMessage {
	role: 'user' | 'assistant';
	text: string;
}

export interface TutorPracticeRequest {
	action: 'hint' | 'ask';
	questionId: string;
	text?: string;
	code?: string;
	runOutput?: string;
	previousHint?: string;
	history?: TutorMessage[];
}

export type TutorRequest = TutorPracticeRequest | { action: 'unlock'; code: string };

export type TutorResponse = { kind: 'hint' | 'answer'; text: string } | { kind: 'unlocked' };

export interface TutorStatus {
	status: 'ready' | 'locked' | 'unconfigured';
}

export interface TutorError {
	message: string;
}
