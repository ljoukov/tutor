import { error } from '@sveltejs/kit';
import { courseLessons } from '#lib/curriculum/course.js';
import { findQuestion, questions } from '#lib/curriculum/index.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, url }) => {
  const question = findQuestion(params.id);
  if (!question) error(404, 'Practice problem not found');
  const lesson = courseLessons.find((entry) =>
    entry.id === url.searchParams.get('topic') && entry.exercises.includes(question.id));
  const sequence = lesson?.exercises ?? questions.map((item) => item.id);
  const index = sequence.indexOf(question.id);
  return {
    question,
    lesson: lesson ? { id: lesson.id, title: lesson.title } : null,
    previous: sequence[index - 1],
    next: sequence[index + 1]
  };
};
