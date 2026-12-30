import { error } from '@sveltejs/kit';
import { practiceTopicsForQuestion } from '#lib/curriculum/topic-practice.js';
import { roundTopics } from '#lib/curriculum/round-one/index.js';
import { topicText } from '#lib/curriculum/text-index.js';
import { findQuestion } from '#lib/curriculum/index.js';
import { paperNavigation } from '#lib/server/paper-navigation.js';
import { reserveFromIds } from '#lib/papers/reserve.js';
import { getFirestore, isFirestoreConfigured, learnerDocument } from '#lib/server/firestore.js';
import { paperPartHref } from '#lib/papers/navigation.js';
import { safeCurriculumBankReturn } from '#lib/curriculum/navigation.js';
import { textProblemContext, textProblemsForQuestion } from '#lib/curriculum/text-problems.js';
import { selectedWritten, studentTextProblem } from '#lib/server/selected-written.js';
import { captureProblemScreen } from '#lib/server/problem-snapshots.js';
import { writtenLockedByPaper, writtenPaperYear } from '#lib/tutor/written-location.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, parent, locals }) => {
  const status = writtenPaperYear(params.id) ? await (await parent()).paperStatus : undefined;
  const subject = selectedWritten(params.id, status ?? { activePaper: null, paperStatusUnavailable: true });
  if (!subject) error(404, 'Text problem not found');
  const textContext = textProblemContext(subject);
  const topic = roundTopics.find((item) => item.id === url.searchParams.get('topic'));
  const source = url.searchParams.get('from');
  const fromExercise = source === 'practice' ? findQuestion(url.searchParams.get('exercise') ?? '') : undefined;
  const followups = fromExercise ? textProblemsForQuestion(fromExercise.id) : [];
  const coding = followups.some(item => item.id === subject.id || item.id === subject.relatedId) ? fromExercise : undefined;
  const paper = /^(?:paper-)?(\d{4})-q([123])([b-z])$/.exec(subject.id);
  const fromPapers = source === 'papers' || (!source && subject.kind === 'paper');
  const bankReturn = !fromPapers && (source === 'curriculum' || coding)
    ? safeCurriculumBankReturn(url.searchParams.get('fromBank')) : undefined;
  const curriculum = '/curriculum' + (topic ? '?topic=' + topic.id : '');
  const codingQuery = new URLSearchParams();
  if (coding && topic && practiceTopicsForQuestion(coding.id).some(({ id }) => id === topic.id)) codingQuery.set('topic', topic.id);
  if (bankReturn) codingQuery.set('fromBank', bankReturn);
  const textBack = coding
    ? { href: '/practice/' + coding.id + (codingQuery.size ? '?' + codingQuery : ''), label: coding.title }
    : fromPapers ? { href: '/curriculum/papers' + (paper ? '#paper-' + paper[1] : ''), label: paper ? paper[1] + ' paper' : 'Paper practice' }
    : bankReturn ? { href: bankReturn, label: 'Problem bank' }
    : { href: curriculum, label: topic?.title ?? 'Explore' };

  const year = Number(paper?.[1]);
  // A written exercise opened from a topic or a coding problem stays in practice.
  // Whole-paper navigation belongs to the archive reader.
  const questions = fromPapers && paper ? paperNavigation[year] : undefined;
  const question = questions?.find((item) => item.number === Number(paper?.[2]));
  const paperLinks = paper && questions && question
    ? { year, questions, question: question.number, part: paper[3] } : null;
  const candidates = coding ? followups : subject.kind === 'paper' && questions
    ? questions.flatMap(({ number, parts }) => parts.map(({ part }) => ({
      id: `paper-${year}-q${number}${part}`, title: `Q${number}(${part})`,
      href: part === 'a' ? paperPartHref(year, number) : undefined
    })))
    : !bankReturn && topic ? topicText(topic.id) : [];
  const query = new URLSearchParams();
  query.set('from', coding ? 'practice' : fromPapers ? 'papers' : 'curriculum');
  if (coding) query.set('exercise', coding.id);
  if (topic) query.set('topic', topic.id);
  if (bankReturn) query.set('fromBank', bankReturn);
  const link = (item: { id: string; title: string; href?: string } | undefined) => item
    ? { href: item.href ?? '/text/' + encodeURIComponent(item.id) + '?' + query, label: item.title } : null;
  const nearby = (paperStatus: typeof status, codingIds: string[] | null = []) => {
    const reserved = codingIds && reserveFromIds(codingIds, paperStatus?.openedYears);
    const siblings = candidates.filter(({ id }) => {
      const sourceYear = writtenPaperYear(id);
      if (!sourceYear) return true;
      if (sourceYear !== year && (!reserved || reserved.has(sourceYear))) return false;
      return paperStatus && !paperStatus.paperStatusUnavailable &&
        !writtenLockedByPaper(id, paperStatus.activePaper?.year);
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
  // Only cross-paper links need coding history. Stream navigation independently of the exercise.
  const crossPaper = hasGuardedNeighbors && candidates.some(({ id }) => {
    const sourceYear = writtenPaperYear(id);
    return sourceYear && sourceYear !== year;
  });
  const textNavigation = crossPaper && locals.user && isFirestoreConfigured()
    ? Promise.all([paperStatus, learnerDocument(getFirestore(), locals.user.id).collection('questions').select().get()
        .then(snapshot => snapshot.docs.map(doc => doc.id), () => null)]).then(([state, ids]) => nearby(state, ids))
    : paperStatus instanceof Promise ? paperStatus.then(nearby) : nearby(paperStatus);
  return { writtenSubject: studentTextProblem(subject), textContext, textBack, paperLinks,
    paperLabel: paper ? `${year} Q${paper[2]}(${paper[3]})` : null,
    problemSnapshot: locals.user ? captureProblemScreen({ id: subject.id }) : undefined,
    textNavigation,
    relatedHref: subject.relatedId ? '/text/' + encodeURIComponent(subject.relatedId) + '?' + query : null };
};
