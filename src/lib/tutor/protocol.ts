export type TutorAction = 'hint' | 'ask';
export const sitePages = ['practice', 'curriculum', 'papers', 'progress'] as const;
export type SitePage = typeof sitePages[number];

export interface AskMessageContext {
  page?: SitePage;
  topic?: string;
  year?: number;
  writtenAnswer?: string;
  attachedRun?: { label: string; code?: string; output?: string };
}

export interface TutorMessage {
  role: 'user' | 'assistant';
  text: string;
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
  year?: number;
  utcOffsetMinutes?: number;
  solved?: string[];
  nextQuestionId?: string;
  activity?: { todaySolved: number; dailyStreak: number; weeklyStreak: number; points: number; bonusPoints: number };
  text?: string;
  code?: string;
  runOutput?: string;
  previousHint?: string;
  history?: TutorMessage[];
}

export interface TutorTurnRequest extends TutorPracticeRequest {
  scope: string;
  threadId: string;
  turnId: string;
  caseLabel?: string;
}

export type TutorResponse = { kind: 'hint' | 'answer'; text: string; reasoning?: string[] };
export type TutorPending = { status: 'pending' };
export type AskStreamEvent =
  | { type: 'thinking' }
  | { type: 'reasoning'; block: number; delta: string }
  | { type: 'answer'; delta: string }
  | { type: 'finished'; reply: string; reasoning?: string[] }
  | { type: 'failed'; message: string };
export type TutorAccessProblem = 'sign-in-required' | 'unconfigured';
export interface TutorStatus {
  status: 'ready' | TutorAccessProblem;
}
export interface TutorError {
  message: string;
  access?: TutorAccessProblem;
  code?: 'in-progress' | 'conflict' | 'paper-active' | 'account-changed';
}
