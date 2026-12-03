export type TutorAction = 'hint' | 'ask';
export const sitePages = ['practice', 'curriculum', 'papers', 'progress'] as const;
export type SitePage = typeof sitePages[number];

export interface TutorMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface TutorPracticeRequest {
  action: TutorAction;
  questionId?: string;
  page?: SitePage;
  topic?: string;
  year?: number;
  solved?: string[];
  activity?: { todaySolved: number; dailyStreak: number; weeklyStreak: number; points: number; bonusPoints: number };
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
