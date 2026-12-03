import type { PracticeAttempt, ProgressMap } from './model';
import type { RecommendationAttempt, TextCompletion } from './text-completion';

export function recommendationScope(attempt: RecommendationAttempt) {
  return ('kind' in attempt ? 'written/' : 'exercise/') + attempt.questionId;
}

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
  attempt: RecommendationAttempt;
  progress: ProgressMap;
  recentAttempts: PracticeAttempt[];
  recentText?: TextCompletion[];
  conversations: RecommendationConversation[];
  activity?: { questionId: string; runs: Record<string, number>; submissions: Record<string, number>; activeSeconds: number }[];
  previous?: PracticeRecommendation;
}
