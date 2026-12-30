export type TutorAction = 'hint' | 'ask' | 'quality';
export const qualityAskPrompt = 'How can I improve my solution quality?';
export const askCodeLimit = 12_000;
export const reviewContextLimit = 5000;
export const sitePages = ['practice', 'curriculum', 'papers', 'progress'] as const;
export type SitePage = typeof sitePages[number];

export interface AskMessageContext {
  page?: SitePage;
  topic?: string;
  technique?: string;
  year?: number;
  writtenAnswer?: string;
  attachedRun?: { label: string; code?: string; output?: string };
}

export interface TutorMessage {
  role: 'user' | 'assistant';
  text: string;
  qualityReview?: true;
  context?: AskMessageContext;
}

export interface TutorPracticeRequest {
  action: TutorAction;
  questionId?: string;
  writtenId?: string;
  problemSnapshot?: string;
  writtenAnswer?: string;
  page?: SitePage;
  topic?: string;
  technique?: string;
  year?: number;
  utcOffsetMinutes?: number;
  solved?: string[];
  nextQuestionId?: string;
  activity?: { todaySolved: number; dailyStreak: number; weeklyStreak: number; points: number; bonusPoints: number };
  text?: string;
  code?: string;
  runOutput?: string;
  reviewContext?: string;
  previousHint?: string;
  history?: TutorMessage[];
}

export interface TutorTurnRequest extends TutorPracticeRequest {
  scope: string;
  threadId: string;
  turnId: string;
  caseLabel?: string;
}

export type AskNotice = 'warning' | 'closed';
export type TutorResponse = { kind: 'hint' | 'answer'; text: string; reasoning?: string[]; notice?: AskNotice; qualityReview?: true };
export type TutorPending = { status: 'pending' };
export type AskStreamEvent =
  | { type: 'thinking' }
  | { type: 'reasoning'; block: number; delta: string }
  | { type: 'answer'; delta: string }
  | { type: 'finished'; reply: string; reasoning?: string[]; notice?: AskNotice; qualityReview?: true }
  | { type: 'failed'; message: string };
export type TutorAccessProblem = 'sign-in-required' | 'unconfigured';
export interface TutorStatus {
  status: 'ready' | TutorAccessProblem;
}
export interface TutorError {
  message: string;
  access?: TutorAccessProblem;
  code?: 'in-progress' | 'conflict' | 'paper-active' | 'account-changed' | 'conversation-closed';
}
