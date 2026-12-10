import type { ProgressMap } from '#lib/progress/model.js';
import { bankTopicId } from './bank-topics';
import { findQuestion, questions } from './index';
import { curriculumTopicHref } from './navigation';
import { chooseExerciseForSkill } from './next-exercise';
import { adaptiveExercise, guidedExercises, skillById } from './skills';
import { courseLessons } from './topics';

export interface PracticeTopicLink {
	id: string;
	title: string;
	href: string;
}

export function practiceTopicsForQuestion(id: string): PracticeTopicLink[] {
	const primary = bankTopicId(id);
	return courseLessons.filter((lesson) => lesson.id === primary || lesson.exercises.includes(id))
		.sort((a, b) => Number(b.id === primary) - Number(a.id === primary))
		.map((lesson) => ({
			id: lesson.id,
			title: skillById(lesson.id)?.title ?? lesson.title,
			href: curriculumTopicHref(lesson.id)
		}));
}

export function topicProblemHref(id: string, topic: string) {
	return '/practice/' + encodeURIComponent(id) + '?' + new URLSearchParams({ topic });
}

export function codingForTopic(topic: string) {
	const ids = new Set(guidedExercises(topic));
	for (const { id } of questions) if (bankTopicId(id) === topic) ids.add(id);
	return [...ids].flatMap((id) => {
		const question = findQuestion(id);
		return question ? [question] : [];
	});
}

export function chooseUnsolvedExerciseForSkill(skillId: string, progress: ProgressMap, now: Date) {
	const next = chooseExerciseForSkill(skillId, progress, now);
	if (next && !progress[next.question.id]?.solved) return next;
	const unsolved = codingForTopic(skillId).filter(({ id }) => !progress[id]?.solved);
	const question = unsolved.find(({ id }) => adaptiveExercise(id)?.role === 'application')
		?? unsolved.find(({ id }) => adaptiveExercise(id)?.role !== 'transfer') ?? unsolved[0];
	if (!question) return undefined;
	const href = topicProblemHref(question.id, skillId);
	return { question, href: adaptiveExercise(question.id)?.role === 'check' ? href + '&mode=check' : href };
}
