export const feedbackKinds = ['bug', 'usability', 'content', 'feature', 'positive'] as const;
export type FeedbackKind = typeof feedbackKinds[number];
export const feedbackLabels: Record<FeedbackKind, string> = {
	bug: 'Bug report', usability: 'Usability', content: 'Problem content', feature: 'Feature request', positive: 'What helped'
};

export interface FeedbackSource {
	scope: string;
	threadId: string;
	turnId: string;
	at: number;
}

export interface StudentFeedback extends FeedbackSource {
	id: string;
	learnerId: string;
	kind: FeedbackKind;
	summary: string;
	themeId: string | null;
}

export interface FeedbackTheme {
	id: string;
	title: string;
	finding: string;
	nextStep: string;
	reports: number;
	students: number;
	updatedAt: number;
}
