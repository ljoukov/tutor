import { courseLessons } from './course';
import { findQuestion, questions } from './index';

const orderedIds = new Set([...courseLessons.flatMap((lesson) => lesson.exercises), ...questions.map((question) => question.id)]);

export const practiceSequence = [...orderedIds].flatMap((id) => {
  const question = findQuestion(id);
  const lesson = courseLessons.find((entry) => entry.exercises.includes(id));
  return question ? [{ question, lesson, href: `/practice/${id}${lesson ? `?topic=${lesson.id}` : ''}` }] : [];
});
