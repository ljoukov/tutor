import { findQuestion } from '#lib/curriculum/index.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { readSessionAnalysis } from './recommendation-store.js';

export async function supervisorAnalysis(account: string) {
  const { recommendation, pending } = await readSessionAnalysis(account);
  const assessment = recommendation?.analysis ?? null;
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
    pending,
    updatedAt: recommendation?.updatedAt ?? null,
    source: recommendation?.source ?? null,
    rationale: recommendation?.rationale ?? '',
    picks: recommendation?.picks.flatMap((id) => {
      const question = findQuestion(id);
      return question ? [{ id, title: question.title }] : [];
    }) ?? [],
    assessment,
    sourceTitles
  };
}

export type SupervisorAnalysis = Awaited<ReturnType<typeof supervisorAnalysis>>;
