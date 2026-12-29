import { choosePracticeRecommendations } from '#lib/curriculum/next-exercise.js';
import type { ProgressMap } from '#lib/progress/model.js';
import { readSupervisorReview } from './recommendation-store.js';
import { reportProblem } from './report-problem.js';

export async function supervisorAnalysis(account: string, progressRead: Promise<ProgressMap | null>) {
  const [{ recommendation, status, latestAt, qualityPending, qualityIncomplete, assessmentAt, assessment: saved }, progress] = await Promise.all([
    readSupervisorReview(account), progressRead
  ]);
  const eligible = recommendation?.questionId && progress && Object.keys(progress).length
    ? choosePracticeRecommendations(progress, { ...recommendation, questionId: recommendation.questionId }) : undefined;
  let assessment = saved ?? null;
  const ids = eligible?.map(({ question }) => question.id) ?? recommendation?.picks ?? [];
  const picks = [...new Set(ids)].slice(0, 3).flatMap((id) => reportProblem(id) ?? []);
  const next = eligible?.[0];
  const changed = Boolean(next && picks[0]?.id !== recommendation?.questionId);
  if (assessment?.nextCheck && assessment.nextCheck.questionId !== picks[0]?.id) {
    assessment = { ...assessment, nextCheck: null };
  }
  const evidence = assessment?.observation?.evidence.flatMap((source) => {
    const problem = source.problemId ? reportProblem(source.problemId) : { id: 'general-ask', title: 'General Ask' };
    return problem ? [{ ...source, problem }] : [];
  }) ?? [];
  return {
    status, latestAt, qualityPending, qualityIncomplete, assessmentAt, picksAdjusted: changed,
    pending: status === 'queued' || status === 'running' || status === 'retrying',
    updatedAt: recommendation?.updatedAt ?? null,
    rationale: (changed ? next?.reason : recommendation?.rationale) ?? '',
    picks,
    assessment,
    evidence
  };
}

export type SupervisorAnalysis = Awaited<ReturnType<typeof supervisorAnalysis>>;
