import { error } from '@sveltejs/kit';
import { findQuestion } from '#lib/curriculum/index.js';
import { textProblemsForQuestion } from '#lib/curriculum/text-problems.js';
import { validCheckMode } from '#lib/curriculum/check-mode.js';
import { steppingStonesForQuestion } from '#lib/curriculum/stepping-stones.js';
import { safeCurriculumBankReturn } from '#lib/curriculum/navigation.js';
import { practiceTopicsForQuestion } from '#lib/curriculum/topic-practice.js';
import type { AssessmentMode } from '#lib/progress/model.js';
import { captureProblemScreen } from '#lib/server/problem-snapshots.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, url, locals }) => {
  const question = findQuestion(params.id);
  if (!question) error(404, 'Practice problem not found');
  const mode = url.searchParams.get('mode');
  const assessment: AssessmentMode | null = validCheckMode(question.id, mode) ? mode : null;
  const problemSnapshot = locals.user ? captureProblemScreen({ id: question.id, assessment }) : undefined;
  const query = new URLSearchParams({ from: 'practice', exercise: question.id });
  const requestedTopic = url.searchParams.get('topic');
  const topics = practiceTopicsForQuestion(question.id);
  const topic = topics.find(({ id }) => id === requestedTopic);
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
    // An old topic link may still include a mode. Preserve its draft, but it was cued.
    const cued = url.searchParams.has('topic') || url.searchParams.has('fromBank');
    return { assessment, cued, question: { ...checkQuestion, skill: '', hints: [], rubric: [], sourceRefs: [],
      examples: question.examples.map(({ input, output }) => ({ input, output })) },
      relatedText: [], steppingStones: [], topics: [], bankReturn: null, problemSnapshot };
  }
  const steppingStones = steppingStonesForQuestion(question.id).map((stone) => bankReturn
    ? { ...stone, href: stone.href + '?' + new URLSearchParams({ fromBank: bankReturn }) }
    : stone);
  return { assessment, question: visibleQuestion, relatedText, steppingStones, topics,
    bankReturn: bankReturn ?? null, problemSnapshot };
};
