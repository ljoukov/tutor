import { practiceTopicsForQuestion, topicProblemHref } from './topic-practice';
import { courseLessons } from './topics';
import { findQuestion, questions } from './index';

const orderedIds = new Set([...courseLessons.flatMap((lesson) => lesson.exercises), ...questions.map((question) => question.id)]);

export const practiceSequence = [...orderedIds].flatMap((id) => {
  const question = findQuestion(id);
  const lesson = courseLessons.find((entry) => entry.exercises.includes(id));
  const topic = practiceTopicsForQuestion(id)[0];
  return question ? [{ question, lesson: topic ? { title: topic.title, id: topic.id, stage: lesson?.stage } : undefined,
    href: topic ? topicProblemHref(id, topic.id) : '/practice/' + id }] : [];
});
