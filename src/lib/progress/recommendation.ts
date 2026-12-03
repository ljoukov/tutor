import type { PracticeAttempt, ProgressMap } from './model';

export interface PracticeRecommendation {
  picks: string[];
  focus: string;
  rationale: string;
  source: 'model' | 'fallback';
}

export interface RecommendationConversation {
  scope: string;
  turns: {
    question: string;
    reply: string;
    code?: string;
    runOutput?: string;
    writtenAnswer?: string;
  }[];
}

/** All fields come from the submitting account's saved records. */
export interface RecommendationEvidence {
  attempt: PracticeAttempt;
  progress: ProgressMap;
  recentAttempts: PracticeAttempt[];
  conversations: RecommendationConversation[];
  activity?: { questionId: string; runs: Record<string, number>; submissions: Record<string, number>; activeSeconds: number }[];
  previous?: PracticeRecommendation;
}
