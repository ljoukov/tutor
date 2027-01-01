import type { WorkSnapshot } from '#lib/activity/work-snapshot.js';
import type { ProblemRating } from '#lib/curriculum/difficulty.js';
import type { PracticeQuestion } from '#lib/curriculum/types.js';

export interface ReviewProblem {
  id: string;
  kind: 'coding' | 'written' | 'ask';
  title: string;
  rating?: ProblemRating;
  prompt: string;
  input?: string;
  output?: string;
  constraints?: string;
  examples?: { input: string; output: string }[];
  figure?: PracticeQuestion['figure'];
  rules?: string;
  partContext?: string;
  example?: string;
  diagram?: string;
}

export interface ReviewAttachment {
  note: string;
  selection?: {
    from: number;
    to: number;
    explanation: string;
    before: string;
    replacement?: string;
  };
}

export interface ReplayContent {
  snapshot?: WorkSnapshot;
  attachment?: { code?: string; writtenAnswer?: string; runOutput?: string; review?: ReviewAttachment };
}

export interface ReplayEvent extends ReplayContent {
  deferred?: boolean;
  id: string;
  at: number;
  label: string;
  kind: 'edit' | 'run' | 'submit' | 'ask' | 'reply';
  acceptedAttemptId?: string;
  result?: string;
  feedback?: string;
  thread?: { id: string; number: number };
  message?: string;
  replyTiming?: 'unknown';
}

export interface ReplayPage {
  firstAcceptedId?: string;
  events: ReplayEvent[];
  selection: number;
}
