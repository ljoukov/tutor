import type { ProgressMap } from '#lib/progress/model.js';
import { bankTopicId } from './bank-topics';
import { questions } from './index';
import { chooseExerciseForSkill } from './next-exercise';
import { adaptiveExercise } from './skills';

export function topicProblemHref(id: string, topic: string) {
	return '/practice/' + encodeURIComponent(id) + '?' + new URLSearchParams({ topic });
}

export function unsolvedCodingForTopic(skillId: string, progress: ProgressMap) {
	return questions.filter(({ id }) => bankTopicId(id) === skillId && !progress[id]?.solved);
}

export function chooseUnsolvedExerciseForSkill(skillId: string, progress: ProgressMap, now: Date) {
	const next = chooseExerciseForSkill(skillId, progress, now);
	if (next && !progress[next.question.id]?.solved) return next;
	const unsolved = unsolvedCodingForTopic(skillId, progress).filter(({ id }) => adaptiveExercise(id)?.role !== 'transfer');
	const question = unsolved.find(({ id }) => adaptiveExercise(id)?.role === 'application') ?? unsolved[0];
	if (!question) return undefined;
	const href = topicProblemHref(question.id, skillId);
	return { question, href: adaptiveExercise(question.id)?.role === 'check' ? href + '&mode=check' : href };
}
