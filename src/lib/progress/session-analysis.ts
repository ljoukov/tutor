export const sessionAnalysisVersion = 4;
export const coachingApproaches = ['probe', 'trace', 'reflect', 'verify', 'fade-support'] as const;
export type CoachingApproach = typeof coachingApproaches[number];

export interface AnalysisSource {
  problemId: string | null;
  event: string;
  at: string;
  label: string;
}

interface ReviewContext {
  summary: string;
  coaching: CoachingApproach;
  covered: { from: string; to: string; coding: number; written: number; ask: number };
}

interface LegacySessionAnalysis extends ReviewContext {
  confidence: 'low' | 'moderate' | 'high';
  findings: {
    kind: 'strength' | 'progress' | 'next-step' | 'uncertainty';
    observation: string;
    evidence: AnalysisSource[];
  }[];
  objective: string;
  successCheck: string;
}

export interface ReviewClaim {
  title: string;
  observation: string;
  evidence: AnalysisSource[];
}

export interface PerformanceReview extends ReviewContext {
  profile: {
    strengths: ReviewClaim[];
    growthEdge: ReviewClaim | null;
    outlook: ReviewClaim | null;
    probe: {
      questionId: string;
      why: string;
      successCheck: string;
      ifReady: string;
      ifBlocked: string;
    } | null;
  };
}

export type SessionAnalysis = LegacySessionAnalysis | PerformanceReview;
