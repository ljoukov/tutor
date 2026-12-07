import { findQuestion } from '#lib/curriculum/index.js';
import { readSessionAnalysis } from './recommendation-store.js';

export async function supervisorAnalysis(account: string) {
  const { recommendation, pending } = await readSessionAnalysis(account);
  return {
    pending,
    updatedAt: recommendation?.updatedAt ?? null,
    source: recommendation?.source ?? null,
    rationale: recommendation?.rationale ?? '',
    picks: recommendation?.picks.flatMap((id) => {
      const question = findQuestion(id);
      return question ? [{ id, title: question.title }] : [];
    }) ?? [],
    assessment: recommendation?.analysis ?? null
  };
}

export type SupervisorAnalysis = Awaited<ReturnType<typeof supervisorAnalysis>>;
