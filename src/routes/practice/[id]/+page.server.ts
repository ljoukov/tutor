import { error } from '@sveltejs/kit';
import { practiceSequence } from '#lib/curriculum/sequence.js';
import { textProblemsForQuestion } from '#lib/curriculum/text-problems.js';
import { courseLessons } from '#lib/curriculum/topics.js';
import { adaptiveExercise } from '#lib/curriculum/skills.js';
import type { AssessmentMode } from '#lib/progress/model.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, url }) => {
  const index = practiceSequence.findIndex(({ question }) => question.id === params.id);
  const entry = practiceSequence[index];
  if (!entry) error(404, 'Practice problem not found');
  const { question, lesson } = entry;
  const mode = url.searchParams.get('mode');
  const assessment: AssessmentMode | null = (mode === 'check' || mode === 'transfer') && adaptiveExercise(question.id)?.role === mode ? mode : null;
  const query = new URLSearchParams({ from: 'practice', exercise: question.id });
  const topic = courseLessons.find((item) => item.id === url.searchParams.get('topic') && item.exercises.includes(question.id));
  if (topic) query.set('topic', topic.id);
  const relatedText = textProblemsForQuestion(question.id).map(({ id, title, skill }) => ({
    id, title, skill, href: '/text/' + encodeURIComponent(id) + '?' + query
  }));
  const visibleQuestion = { ...question, sourceRefs: question.sourceRefs.map(({ answerUrl, ...source }) => source) };
  if (assessment) {
    // Technique names, worked solutions and adjacent questions are cues during a check.
    const { adaptive: _adaptive, ...checkQuestion } = visibleQuestion;
    return { assessment, question: { ...checkQuestion, skill: '', hints: [], rubric: [], sourceRefs: [],
      examples: question.examples.map(({ input, output }) => ({ input, output })) },
      relatedText: [], lesson: null, previous: null, next: null };
  }
  return { assessment, question: visibleQuestion, relatedText,
    lesson: lesson ? { id: lesson.id, title: lesson.title, steps: lesson.steps } : null,
    previous: practiceSequence[index - 1]?.href ?? null, next: practiceSequence[index + 1]?.href ?? null };
};
