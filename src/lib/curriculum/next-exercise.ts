import { practiceSequence, smallerExercise } from './sequence';
import type { PracticeAttempt, ProgressMap } from '#lib/progress/model.ts';
import type { NextProblemRecommendation } from '#lib/progress/recommendations.svelte.ts';

export function chooseNextExercise(
  progress: ProgressMap, recommendation: NextProblemRecommendation | null, submitted?: PracticeAttempt
) {
  const records = Object.values(progress);
  const prior = submitted ?? records.map((record) => record.latest).sort((a, b) =>
    b.recordedAt.localeCompare(a.recordedAt) || b.attemptId.localeCompare(a.attemptId))[0];
  const solved = new Set(records.filter((record) => record.solved).map((record) => record.latest.questionId));
  const allSolved = practiceSequence.every(({ question }) => solved.has(question.id));
  const textDate = recommendation?.basedOnTextAt;
  const latestText = !submitted && textDate && (!prior || textDate > prior.recordedAt ||
    (textDate === prior.recordedAt && recommendation!.basedOnAttemptId >= prior.attemptId));
  const suggested = recommendation && (latestText || prior?.attemptId === recommendation.basedOnAttemptId)
    ? practiceSequence.find(({ question }) => question.id === recommendation.questionId &&
      (allSolved || (!solved.has(question.id) && question.id !== submitted?.questionId)))
    : undefined;
  if (suggested && recommendation) return { ...suggested, reason: recommendation.reason };
  if (prior && !prior.passed) {
    const easier = smallerExercise(prior.questionId, solved);
    const entry = easier && practiceSequence.find(({ question }) => question.id === easier.id);
    if (entry) return { ...entry, reason: entry.question.skill };
  }
  const entry = practiceSequence.find(({ question }) => !solved.has(question.id) && (!submitted || question.id !== submitted.questionId));
  return entry && { ...entry, reason: prior ? entry.question.skill : '' };
}
