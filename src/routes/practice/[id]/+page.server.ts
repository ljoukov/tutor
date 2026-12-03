import { error } from '@sveltejs/kit';
import { practiceSequence } from '#lib/curriculum/sequence.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
  const index = practiceSequence.findIndex(({ question }) => question.id === params.id);
  const entry = practiceSequence[index];
  if (!entry) error(404, 'Practice problem not found');
  const { question, lesson } = entry;
  return {
    question,
    lesson: lesson ? { id: lesson.id, title: lesson.title } : null,
    previous: practiceSequence[index - 1]?.href ?? null,
    next: practiceSequence[index + 1]?.href ?? null
  };
};
