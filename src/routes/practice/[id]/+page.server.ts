import { error } from '@sveltejs/kit';
import { findQuestion } from '#lib/curriculum/index.js';
import { bankTopicId } from '#lib/curriculum/bank-topics.js';
import { textProblemsForQuestion } from '#lib/curriculum/text-problems.js';
import { courseLessons } from '#lib/curriculum/topics.js';
import { adaptiveExercise } from '#lib/curriculum/skills.js';
import { steppingStonesForQuestion } from '#lib/curriculum/stepping-stones.js';
import { safeCurriculumBankReturn } from '#lib/curriculum/navigation.js';
import type { AssessmentMode } from '#lib/progress/model.js';
import { captureProblemScreen } from '#lib/server/problem-snapshots.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, url, locals }) => {
  const question = findQuestion(params.id);
  if (!question) error(404, 'Practice problem not found');
  const mode = url.searchParams.get('mode');
  const assessment: AssessmentMode | null = (mode === 'check' || mode === 'transfer') && adaptiveExercise(question.id)?.role === mode ? mode : null;
  const problemSnapshot = locals.user ? captureProblemScreen({ id: question.id, assessment }) : undefined;
  const query = new URLSearchParams({ from: 'practice', exercise: question.id });
  const requestedTopic = url.searchParams.get('topic');
  const topic = courseLessons.find((item) => item.id === requestedTopic &&
    (item.exercises.includes(question.id) || bankTopicId(question.id) === item.id));
  const bankReturn = assessment ? undefined : safeCurriculumBankReturn(url.searchParams.get('fromBank'));
  if (topic) query.set('topic', topic.id);
  if (bankReturn) query.set('fromBank', bankReturn);
  const relatedText = textProblemsForQuestion(question.id).map(({ id, title, skill }) => ({
    id, title, skill, href: '/text/' + encodeURIComponent(id) + '?' + query
  }));
  const visibleQuestion = { ...question, sourceRefs: question.sourceRefs.map(({ answerUrl, ...source }) => source) };
  if (assessment) {
    // Technique names, worked solutions and adjacent questions are cues during a check.
    const { adaptive: _adaptive, ...checkQuestion } = visibleQuestion;
    return { assessment, question: { ...checkQuestion, skill: '', hints: [], rubric: [], sourceRefs: [],
      examples: question.examples.map(({ input, output }) => ({ input, output })) },
      relatedText: [], steppingStones: [], bankReturn: null, problemSnapshot };
  }
  const steppingStones = steppingStonesForQuestion(question.id).map((stone) => bankReturn
    ? { ...stone, href: stone.href + '?' + new URLSearchParams({ fromBank: bankReturn }) }
    : stone);
  return { assessment, question: visibleQuestion, relatedText, steppingStones,
    bankReturn: bankReturn ?? null, problemSnapshot };
};
