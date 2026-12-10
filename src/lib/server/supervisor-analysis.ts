import { findQuestion } from '#lib/curriculum/index.js';
import { chooseNextExercise } from '#lib/curriculum/next-exercise.js';
import { skillById } from '#lib/curriculum/skills.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import type { ProgressMap } from '#lib/progress/model.js';
import { summarizeSkills } from '#lib/progress/skill-progress.js';
import { readSessionAnalysis } from './recommendation-store.js';

export async function supervisorAnalysis(account: string, progressRead: Promise<ProgressMap | null>) {
  const [{ recommendation, pending, needsRefresh }, progress] = await Promise.all([
    readSessionAnalysis(account), progressRead
  ]);
  const next = recommendation?.questionId && progress && Object.keys(progress).length
    ? chooseNextExercise(progress, { ...recommendation, questionId: recommendation.questionId }) : undefined;
  const changed = next && next.question.id !== recommendation?.questionId;
  const saved = recommendation?.analysis;
  const assessment = changed && saved && 'profile' in saved
    ? { ...saved, profile: { ...saved.profile, outlook: null, probe: null } } : saved ?? null;
  const topics = progress && summarizeSkills(progress);
  const savedPlan = assessment && 'profile' in assessment ? assessment.profile.plan : undefined;
  const extension = savedPlan?.extend && skillById(savedPlan.extend.topicId);
  const plan = savedPlan ? {
    extend: savedPlan.extend && extension ? { ...savedPlan.extend, title: extension.title, track: extension.track } : null,
    introduce: savedPlan.introduce.flatMap((step) => {
      const topic = topics?.find(({ id }) => id === step.topicId);
      return topic && !topic.attempted ? [{ ...step, title: topic.title, track: topic.track }] : [];
    }),
    checkpoint: savedPlan.checkpoint
  } : null;
  const claims = assessment && ('profile' in assessment
    ? [...assessment.profile.strengths, assessment.profile.growthEdge, assessment.profile.outlook, assessment.profile.pattern]
    : assessment.findings);
  const cited = [...(claims || []).flatMap((claim) => claim?.evidence ?? []), ...(plan?.extend?.evidence ?? [])];
  const sourceIds = new Set(cited.map(({ problemId }) => problemId ?? 'general-ask'));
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
    plan,
    sourceTitles
  };
}

export type SupervisorAnalysis = Awaited<ReturnType<typeof supervisorAnalysis>>;
