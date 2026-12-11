import { codingDifficultyRating, writtenDifficultyRating, type ProblemRatingLabel } from '#lib/curriculum/difficulty.js';
import { findQuestion } from '#lib/curriculum/index.js';
import { choosePracticeRecommendations } from '#lib/curriculum/next-exercise.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import type { ProgressMap } from '#lib/progress/model.js';
import { readSessionAnalysis } from './recommendation-store.js';

export interface ReviewProblem {
  id: string;
  title: string;
  rating?: ProblemRatingLabel;
}

function namedProblem(id: string): ReviewProblem | undefined {
  const question = findQuestion(id) ?? findWrittenSubject(id);
  if (question) return { id, title: question.title, rating: codingDifficultyRating(id) ?? writtenDifficultyRating(id) };
}

export async function supervisorAnalysis(account: string, progressRead: Promise<ProgressMap | null>) {
  const [{ recommendation, pending, needsRefresh }, progress] = await Promise.all([
    readSessionAnalysis(account), progressRead
  ]);
  const eligible = recommendation?.questionId && progress && Object.keys(progress).length
    ? choosePracticeRecommendations(progress, { ...recommendation, questionId: recommendation.questionId }) : undefined;
  let assessment = recommendation?.analysis ?? null;
  const ids = eligible?.map(({ question }) => question.id) ?? recommendation?.picks ?? [];
  const picks = [...new Set(ids)].slice(0, 3).flatMap((id) => namedProblem(id) ?? []);
  const next = eligible?.[0];
  const changed = Boolean(next && picks[0]?.id !== recommendation?.questionId);
  if (assessment?.nextCheck && assessment.nextCheck.questionId !== picks[0]?.id) {
    assessment = { ...assessment, nextCheck: null };
  }
  const evidence = assessment?.observation?.evidence.flatMap((source) => {
    const problem = source.problemId ? namedProblem(source.problemId) : { id: 'general-ask', title: 'General Ask' };
    return problem ? [{ ...source, problem }] : [];
  }) ?? [];
  return {
    pending: pending || needsRefresh || changed,
    updatedAt: recommendation?.updatedAt ?? null,
    rationale: (changed ? next?.reason : recommendation?.rationale) ?? '',
    picks,
    assessment,
    evidence
  };
}

export type SupervisorAnalysis = Awaited<ReturnType<typeof supervisorAnalysis>>;
