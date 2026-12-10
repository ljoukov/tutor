import { findQuestion } from '#lib/curriculum/index.js';
import { chooseNextExercise } from '#lib/curriculum/next-exercise.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { readProgress } from './progress-store.js';
import { readSessionAnalysis } from './recommendation-store.js';

export async function supervisorAnalysis(account: string) {
  const [{ recommendation, pending, needsRefresh }, progress] = await Promise.all([
    readSessionAnalysis(account), readProgress(account, { repairLegacy: false }).catch(() => null)
  ]);
  const next = recommendation?.questionId && progress && Object.keys(progress).length
    ? chooseNextExercise(progress, { ...recommendation, questionId: recommendation.questionId }) : undefined;
  const changed = next && next.question.id !== recommendation?.questionId;
  const saved = recommendation?.analysis;
  const assessment = changed && saved && 'profile' in saved
    ? { ...saved, profile: { ...saved.profile, outlook: null, probe: null } } : saved ?? null;
  const claims = assessment && ('profile' in assessment
    ? [...assessment.profile.strengths, assessment.profile.growthEdge, assessment.profile.outlook]
    : assessment.findings);
  const sourceIds = new Set(claims ? claims.flatMap((claim) =>
    claim?.evidence.map(({ problemId }) => problemId ?? 'general-ask') ?? []) : []);
  const sourceTitles = Object.fromEntries([...sourceIds].flatMap((id) => {
    const title = id === 'general-ask' ? 'General Ask' : (findQuestion(id)?.title ?? findWrittenSubject(id)?.title);
    return title ? [[id, title] as const] : [];
  }));
  return {
    pending: pending || needsRefresh || Boolean(changed),
    updatedAt: recommendation?.updatedAt ?? null,
    source: changed ? 'fallback' as const : recommendation?.source ?? null,
    rationale: changed ? next.reason : recommendation?.rationale ?? '',
    picks: changed ? [{ id: next.question.id, title: next.question.title }] : recommendation?.picks.slice(0, pending || needsRefresh ? 1 : undefined).flatMap((id) => {
      const question = findQuestion(id);
      return question ? [{ id, title: question.title }] : [];
    }) ?? [],
    assessment,
    sourceTitles
  };
}

export type SupervisorAnalysis = Awaited<ReturnType<typeof supervisorAnalysis>>;
