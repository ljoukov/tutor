import { error } from '@sveltejs/kit';
import { findQuestion, questions } from '#lib/curriculum/index.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
  const question = findQuestion(params.id);
  if (!question) error(404, 'Practice problem not found');
  const index = questions.findIndex((item) => item.id === question.id);
  return { question, previous: questions[index - 1]?.id, next: questions[index + 1]?.id };
};
