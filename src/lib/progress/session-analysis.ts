export const sessionAnalysisVersion = 8;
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

export interface ReviewPattern extends ReviewClaim {
  comparison: 'across-problems' | 'within-problem';
  nextCheck: string;
}

export interface TrainingStep {
  topicId: string;
  why: string;
  milestone: string;
}

export interface RoundOnePlan {
  extend: (TrainingStep & { evidence: AnalysisSource[] }) | null;
  introduce: TrainingStep[];
  checkpoint: { action: string; standard: string } | null;
}

export interface PerformanceReview extends ReviewContext {
  profile: {
    pattern?: ReviewPattern;
    strengths: ReviewClaim[];
    growthEdge: ReviewClaim | null;
    outlook: ReviewClaim | null;
    plan?: RoundOnePlan;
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
