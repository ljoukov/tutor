import { curriculumTopicHref } from './navigation';
import { roundTopics } from './round-one/index';

export interface PracticeTopicLink {
	id: string;
	title: string;
	href: string;
}

// An exercise can be a direct application in one topic and a smaller step in another.
// List the topics it tests first, followed by other practice and then foundations.
const byExercise = new Map<string, Map<string, PracticeTopicLink>>();
for (const role of ['checks', 'practice', 'steps'] as const) {
	for (const { id, title, techniques } of roundTopics) {
		const link = { id, title, href: curriculumTopicHref(id) };
		for (const technique of techniques) {
			for (const exercise of technique[role]) {
				const topics = byExercise.get(exercise) ?? new Map<string, PracticeTopicLink>();
				topics.set(id, link);
				byExercise.set(exercise, topics);
			}
		}
	}
}

export function practiceTopicsForQuestion(id: string): PracticeTopicLink[] {
	return Array.from(byExercise.get(id)?.values() ?? []);
}

export function topicProblemHref(id: string, topic: string) {
	return '/practice/' + encodeURIComponent(id) + '?' + new URLSearchParams({ topic });
}
