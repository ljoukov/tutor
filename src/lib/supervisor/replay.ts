import type { WorkSnapshot } from '#lib/activity/work-snapshot.js';
import type { Difficulty } from '#lib/curriculum/difficulty.js';
import type { PracticeQuestion } from '#lib/curriculum/types.js';

export interface ReviewProblem {
  id: string;
  kind: 'coding' | 'written' | 'ask';
  title: string;
  difficulty?: Difficulty;
  difficultyReason?: string;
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

export interface ReplayEvent {
  id: string;
  at: number;
  label: string;
  kind: 'edit' | 'run' | 'submit' | 'ask' | 'reply';
  result?: string;
  feedback?: string;
  snapshot?: WorkSnapshot;
  thread?: { id: string; number: number };
  message?: string;
  attachment?: { code?: string; writtenAnswer?: string; runOutput?: string };
  replyTiming?: 'unknown';
}

export interface ReplayPage {
  events: ReplayEvent[];
  selection: number;
  page: number;
  pages: number;
  total: number;
  baseline?: ReplayEvent;
}
