import { courseLessons } from './topics';
import { findQuestion, questions } from './index';

const orderedIds = new Set([...courseLessons.flatMap((lesson) => lesson.exercises), ...questions.map((question) => question.id)]);

export const practiceSequence = [...orderedIds].flatMap((id) => {
  const question = findQuestion(id);
  const lesson = courseLessons.find((entry) => entry.exercises.includes(id));
  return question ? [{ question, lesson, href: `/practice/${id}${lesson ? `?topic=${lesson.id}` : ''}` }] : [];
});

/** Find an earlier exercise that isolates a skill used in this problem. */
export function smallerExercise(questionId: string, solved: ReadonlySet<string>) {
  const entry = practiceSequence.find(({ question }) => question.id === questionId);
  if (!entry) return;
  let lesson = entry.lesson;
  if (!lesson?.steps.length) {
    // Mixed practice and library-only problems can use the same technique as a topic's applied problems.
    lesson = courseLessons.find((topic) => topic.steps.length && topic.exercises.some((id) =>
      !topic.steps.includes(id) && findQuestion(id)?.unitId === entry.question.unitId));
  }
  if (!lesson) return;
  const position = lesson.steps.indexOf(questionId);
  const prerequisites = position < 0 ? lesson.steps : lesson.steps.slice(0, position);
  const id = prerequisites.find((id) => !solved.has(id)) ?? prerequisites.at(-1);
  return id ? findQuestion(id) : undefined;
}
