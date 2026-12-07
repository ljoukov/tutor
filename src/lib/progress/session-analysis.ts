export const sessionAnalysisVersion = 2;
export const coachingApproaches = ['probe', 'trace', 'reflect', 'verify', 'fade-support'] as const;
export type CoachingApproach = typeof coachingApproaches[number];

export interface AnalysisSource {
  problemId: string | null;
  event: string;
  at: string;
  label: string;
}

export interface SessionAnalysis {
  summary: string;
  confidence: 'low' | 'moderate' | 'high';
  findings: {
    kind: 'strength' | 'progress' | 'next-step' | 'uncertainty';
    observation: string;
    evidence: AnalysisSource[];
  }[];
  objective: string;
  successCheck: string;
  coaching: CoachingApproach;
  covered: { from: string; to: string; coding: number; written: number; ask: number };
}
