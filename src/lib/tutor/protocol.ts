export type TutorAction = 'hint' | 'ask';

export interface TutorMessage {
	role: 'user' | 'assistant';
	text: string;
}

export interface TutorPracticeRequest {
	action: TutorAction;
	questionId: string;
	text?: string;
	code?: string;
	runOutput?: string;
	previousHint?: string;
	history?: TutorMessage[];
}

export type TutorResponse = { kind: 'hint' | 'answer'; text: string };
export type TutorAccessProblem = 'sign-in-required' | 'unconfigured';

export interface TutorStatus {
	status: 'ready' | TutorAccessProblem;
}

export interface TutorError {
	message: string;
	access?: TutorAccessProblem;
}
