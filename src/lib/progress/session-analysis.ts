export const sessionAnalysisVersion = 10;
export const coachingApproaches = ['probe', 'trace', 'reflect', 'verify', 'fade-support'] as const;
export type CoachingApproach = typeof coachingApproaches[number];

export interface AnalysisSource {
  problemId: string | null;
  event: string;
  at: string;
  label: string;
}

export interface SessionAnalysis {
  version: typeof sessionAnalysisVersion;
  coaching: CoachingApproach;
  covered: { from: string; to: string; coding: number; written: number; ask: number };
  observation: { text: string; comparison: 'observation' | 'within-problem' | 'across-problems'; evidence: AnalysisSource[] } | null;
  nextCheck: {
    questionId: string;
    successCheck: string;
    ifBlocked: string;
  } | null;
}
