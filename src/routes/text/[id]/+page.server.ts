import { error } from '@sveltejs/kit';
import { bankTopicId } from '#lib/curriculum/bank-topics.js';
import { courseLessons, writtenForLesson } from '#lib/curriculum/course.server.js';
import { findQuestion } from '#lib/curriculum/index.js';
import { paperCoverage } from '#lib/curriculum/coverage/index.js';
import { safeCurriculumBankReturn } from '#lib/curriculum/navigation.js';
import { skillById } from '#lib/curriculum/skills.js';
import { textProblemContext, textProblemsForQuestion } from '#lib/curriculum/text-problems.js';
import { selectedWritten, studentTextProblem } from '#lib/server/selected-written.js';
import { captureProblemScreen } from '#lib/server/problem-snapshots.js';
import { writtenPaperYear } from '#lib/tutor/written-location.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, parent, locals }) => {
  const status = writtenPaperYear(params.id) ? await (await parent()).paperStatus : undefined;
  const subject = selectedWritten(params.id, status ?? { activePaper: null, paperStatusUnavailable: true });
  if (!subject) error(404, 'Text problem not found');
  const textContext = textProblemContext(subject);
  const topic = courseLessons.find((item) => item.id === url.searchParams.get('topic'));
  const source = url.searchParams.get('from');
  const fromExercise = source === 'practice' ? findQuestion(url.searchParams.get('exercise') ?? '') : undefined;
  const followups = fromExercise ? textProblemsForQuestion(fromExercise.id) : [];
  const coding = followups.some((item) => item.id === subject.id) ? fromExercise : undefined;
  const paper = /^(?:paper-)?(\d{4})-q([123])([b-z])$/.exec(subject.id);
  const fromPapers = source === 'papers' || (!source && subject.kind === 'paper');
  const bankReturn = !fromPapers && (source === 'curriculum' || coding)
    ? safeCurriculumBankReturn(url.searchParams.get('fromBank')) : undefined;
  const curriculum = '/curriculum' + (topic ? '?topic=' + topic.id : '');
  const codingQuery = new URLSearchParams();
  if (coding && topic && (topic.exercises.includes(coding.id) || bankTopicId(coding.id) === topic.id)) codingQuery.set('topic', topic.id);
  if (bankReturn) codingQuery.set('fromBank', bankReturn);
  const textBack = coding
    ? { href: '/practice/' + coding.id + (codingQuery.size ? '?' + codingQuery : ''), label: coding.title }
    : fromPapers ? { href: '/curriculum/papers' + (paper ? '#paper-' + paper[1] : ''), label: paper ? paper[1] + ' paper' : 'Paper practice' }
    : bankReturn ? { href: bankReturn, label: 'Problem bank' }
    : { href: curriculum, label: topic ? skillById(topic.id)?.title ?? topic.title : 'Explore' };

  const lesson = topic ?? courseLessons.find((item) => writtenForLesson(item).some((exercise) => exercise.id === subject.id));
  const part = paper && paperCoverage.find((item) => item.year === Number(paper[1]) && item.track === Number(paper[2]));
  const candidates = coding ? followups : subject.kind === 'paper' && part
    ? part.parts.filter((item) => item.kind === 'written').map((item) => ({ id: `paper-${part.year}-q${part.track}${item.part}`, title: `Q${part.track}(${item.part})` }))
    : !bankReturn && lesson ? writtenForLesson(lesson).map((item) => ({ id: item.id, title: item.skill })) : [];
  const query = new URLSearchParams();
  query.set('from', coding ? 'practice' : fromPapers ? 'papers' : 'curriculum');
  if (coding) query.set('exercise', coding.id);
  if (topic) query.set('topic', topic.id);
  if (bankReturn) query.set('fromBank', bankReturn);
  const link = (item: { id: string; title: string } | undefined) => item
    ? { href: '/text/' + encodeURIComponent(item.id) + '?' + query, label: item.title } : null;
  const nearby = (paperStatus: typeof status) => {
    const siblings = candidates.filter(({ id }) => {
      const year = writtenPaperYear(id);
      return !year || (paperStatus && !paperStatus.paperStatusUnavailable && paperStatus.activePaper?.year !== year);
    });
    const index = siblings.findIndex((item) => item.id === subject.id);
    return {
      previous: index > 0 ? link(siblings[index - 1]) : null,
      next: index >= 0 ? link(siblings[index + 1]) : null
    };
  };
  const hasGuardedNeighbors = candidates.some(({ id }) => id === subject.id) &&
    candidates.some(({ id }) => writtenPaperYear(id) !== undefined);
  const paperStatus = status ?? (hasGuardedNeighbors ? (await parent()).paperStatus : undefined);
  const textNavigation = paperStatus instanceof Promise ? paperStatus.then(nearby) : nearby(paperStatus);
  return { writtenSubject: studentTextProblem(subject), textContext, textBack,
    problemSnapshot: locals.user ? captureProblemScreen({ id: subject.id }) : undefined,
    textNavigation,
    relatedHref: subject.relatedId ? '/text/' + encodeURIComponent(subject.relatedId) + '?' + query : null };
};
