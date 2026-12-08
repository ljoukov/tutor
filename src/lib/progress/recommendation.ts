import type { ActivityOutcome } from '../activity/types';
import type { WorkSnapshot } from '../activity/work-snapshot';
import type { SessionAnalysis } from './session-analysis';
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
  analysis?: SessionAnalysis;
}

export interface RecommendationConversation {
  scope: string;
  turns: {
    question: string;
    turnId?: string;
    createdAt?: number;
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
  submittedCode?: ReadonlyMap<string, WorkSnapshot>;
  recentText?: TextCompletion[];
  conversations: RecommendationConversation[];
  activity?: { questionId: string; runs: Record<string, number>; submissions: Record<string, number>; activeSeconds: number }[];
  recentEvaluations?: {
    id: string; questionId: string; at: number; kind: 'run' | 'submit'; outcome: ActivityOutcome;
    cases?: number; failedCases?: number;
  }[];
  previous?: PracticeRecommendation;
}
