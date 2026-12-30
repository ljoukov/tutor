import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('runnable steps, the next recommendation and the 20 timed papers agree with the course', async (t) => {
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  t.after(() => vite.close());
  const load = (file) => vite.ssrLoadModule('/src/lib/' + file + '.ts');
  const [{ courseLessons }, { questions, findQuestion, questionTrack }, { practiceSequence }, { siteContext, sitePracticeProgress },
    { paperQuestions }, { findWrittenSubject }, { platformStepIds, platformSteps }, { bankTopicId }, { skillById }, ...modules] = await Promise.all([
    load('curriculum/topics'), load('curriculum/index'), load('curriculum/sequence'), load('server/ask-site'),
    load('server/paper-questions'), load('curriculum/written'), load('curriculum/platform-steps'), load('curriculum/bank-topics'),
    load('curriculum/skills'), ...['foundation','simulation','search','counting'].map((name) => load('curriculum/' + name + '-steps'))
  ]);
  const { roundTopics, isRoundCheck } = await load('curriculum/round-one/index');
  const { blindTitle } = await load('curriculum/check-mode');
  const { exampleTopics } = await load('curriculum/round-one/examples');
  const ids = questions.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length, 'exercise IDs must be unique');
  assert.equal(practiceSequence.length, ids.length);
  const byUrl = new Map();
  const allSteps = [...platformSteps];
  for (const [i, name] of ['foundation','simulation','search','counting'].entries()) {
    const steps = modules[i][name + 'Steps'];
    const byTopic = modules[i][name + 'StepIds'];
    allSteps.push(...steps);
    assert.deepEqual(new Set(steps.map(({ id }) => id)), new Set(Object.values(byTopic).flat()));
    for (const [topic, baseSteps] of Object.entries(byTopic)) {
      const first = baseSteps.flatMap((id) => [id, ...(platformStepIds[id] ?? [])]);
      const lesson = courseLessons.find(({ id }) => id === topic);
      assert.ok(lesson, topic);
      assert.deepEqual(lesson.exercises.slice(0,first.length), first, 'introductory sequence for ' + topic);
      const index = practiceSequence.findIndex(({ question }) => question.id === first[0]);
      assert.notEqual(index, -1);
      const solved = practiceSequence.slice(0,index).map(({ question }) => question.id);
      const exercise = sitePracticeProgress({ page:'practice', solved, nextQuestionId:first[0] }).nextExercise;
      const question = findQuestion(first[0]);
      assert.equal(exercise.title, isRoundCheck(question.id) ? blindTitle(question) : question.title);
      if (isRoundCheck(question.id)) assert.equal(exercise.id, undefined, 'do not give Ask the ID of an unseen check');
      assert.ok(roundTopics.some(row => row.id === exampleTopics[topic]), topic + ' has a worked example in Round One');
    }
  }
  assert.deepEqual(new Set(platformSteps.map(({ id }) => id)), new Set(Object.values(platformStepIds).flat()));
  for (const q of allSteps) {
    assert.equal(findQuestion(q.id)?.title,q.title,q.id);
    assert.ok(q.prompt.trim() && q.hints.length && q.rubric.length && q.examples.length && q.tests.length >= 3,q.id);
    assert.ok(q.examples.some((ex) => ex.explanation?.trim()), 'worked example for ' + q.id);
    const seen = new Map();
    for (const c of [...q.examples, ...q.tests]) {
      if (seen.has(c.input)) assert.equal(c.output,seen.get(c.input),q.id);
      seen.set(c.input,c.output);
    }
    for (const ref of q.sourceRefs.filter(({url}) => /(?:leetcode|codeforces)\.com\//.test(url))) {
      assert.match(ref.label, /(?:LeetCode|Codeforces)\s+[0-9]+/i);
      assert.ok(!byUrl.has(ref.url), 'duplicate locally runnable platform exercise ' + ref.url);
      byUrl.set(ref.url,q.id);
    }
  }
  const platformIds = new Set(byUrl.values());
  const { walkthroughs } = await load('curriculum/walkthroughs');
  const { practiceTopicsForQuestion } = await load('curriculum/topic-practice');
  const { tracks } = siteContext({ page: 'curriculum' });
  assert.deepEqual(tracks.flatMap(track => track.topics), roundTopics.map(topic => topic.title));
  assert.equal(sitePracticeProgress({ page: 'practice', solved: [] }).skills, roundTopics.length);
  for (const topic of roundTopics) {
    const { selectedTopic } = siteContext({ page: 'curriculum', topic: topic.id });
    assert.equal(selectedTopic.title, topic.title);
    assert.deepEqual(selectedTopic.techniques, topic.techniques.map(action => action.title));
    const direct = new Set(topic.techniques.flatMap(action => action.practice).map(id => findQuestion(id)?.title));
    assert.ok(selectedTopic.exercises.every(title => direct.has(title)), topic.id);
  }
  for (const { id } of questions) {
    const topics = practiceTopicsForQuestion(id);
    assert.ok(topics.length, id + ' links to a topic');
    const direct = roundTopics.filter(topic => topic.techniques.some(action => action.practice.includes(id)));
    assert.deepEqual(new Set(topics.slice(0, direct.length).map(item => item.id)), new Set(direct.map(item => item.id)),
      id + ' links to direct practice before related steps');
    for (const link of topics) assert.equal(link.href, '/curriculum?topic=' + link.id);
  }
  for (const { id } of courseLessons) {
    const guide = walkthroughs[id];
    assert.ok(guide?.idea.trim() && guide.rule.trim(), id + ' explains the topic');
    assert.ok(guide.frames.length >= 2 && guide.frames.every((frame) => frame.every((part) => part.trim())), id + ' traces a worked example');
    assert.ok(guide.check.length === 2 && guide.check.every((part) => part.trim()), id + ' has a practice prompt and answer');
    assert.ok(roundTopics.some(topic => topic.id === exampleTopics[id]), id + ' is reachable');
  }
  for (const lesson of courseLessons.filter(({ stage }) => stage !== 'exam')) {
    assert.ok(lesson.steps.some((id) => platformIds.has(id)), 'runnable platform practice in ' + lesson.id);
  }
  for (const lesson of courseLessons.filter(({ stage, exercises }) => stage === 'exam' && exercises.length)) {
    const tracks = lesson.exercises.map((id) => skillById(bankTopicId(id) ?? '')?.track ?? questionTrack(findQuestion(id)));
    assert.deepEqual(tracks, [1, 2, 3], lesson.id + ' practises the skills of all three question types');
  }
  const recommended = practiceSequence[0];
  assert.equal(recommended.question.id,courseLessons[0].exercises[0]);
  const { studyDays } = await load('curriculum/plan');
  assert.equal(studyDays[6].assignments[0].questionId, 'bank-roman-label');
  const roman = studyDays[7].assignments[0];
  assert.equal(roman.questionId, 'roman-run-counts');
  assert.match(roman.description, /linked adaptation.*On the paper/u);
  assert.equal(studyDays[10].assignments[1].questionId, 'bank-list-composition');
  assert.equal(studyDays[11].assignments[1].questionId, 'bank-list-expression');
  const drones = studyDays[16].assignments[1];
  assert.equal(drones.questionId, 'hex-edge-rounds');
  assert.match(drones.description, /Hex edge rounds.*On the paper.*f = 0/u);
  const { load: loadArchive } = await vite.ssrLoadModule('/src/routes/curriculum/papers/+page.server.ts');
  const archive = await loadArchive({ url: new URL('http://localhost/curriculum/papers') });
  const firstPractice = (year, track) => archive.paperNavigation[year][track - 1].practice[0].id;
  assert.equal(firstPractice(2013, 3), 'tri-state-panel');
  assert.equal(firstPractice(2022, 2), 'hex-edge-rounds');
  assert.equal(firstPractice(2024, 2), 'bank-list-expression');
  assert.equal(firstPractice(2025, 3), 'duet-scheduler');
  const { textProblemsForQuestion, textProblemContext } = await load('curriculum/text-problems');
  const { load: textPage } = await vite.ssrLoadModule('/src/routes/text/[id]/+page.server.ts');
  // Check all follow-up links with every source family deliberately opened for practice.
  const openedYears = Array.from({ length: 20 }, (_, index) => index + 2007);
  const parent = async () => ({ paperStatus: { activePaper: null, paperStatusUnavailable: false, openedYears } });
  const locals = { user: null };
  const { load: practicePage } = await vite.ssrLoadModule('/src/routes/practice/[id]/+page.server.ts');
  const loadPractice = (id, query = '') => practicePage({ params: { id }, url: new URL('/practice/' + id + query, 'http://localhost'), locals });
  const digit = await loadPractice('sequence-digit', '?topic=3.02');
  assert.equal(digit.topics[0].id, '1.03');
  assert.ok(digit.relatedText.every(item => !item.href.includes('topic=3.02')), 'ignore unrelated topic in a deep link');
  assert.ok((await loadPractice('rotating-alphabet')).topics.some(topic => topic.id === '2.03'));
  assert.deepEqual((await loadPractice('counter-queue', '?mode=check')).topics, []);
  for (const question of questions) {
    const followups = textProblemsForQuestion(question.id);
    for (const [index, followup] of followups.entries()) {
      const url = new URL(`/text/${followup.id}?from=practice&exercise=${question.id}`, 'http://localhost');
      const page = await textPage({ url, params: { id: followup.id }, parent, locals });
      const navigation = await page.textNavigation;
      assert.equal(page.textBack.href, '/practice/' + question.id);
      assert.equal(navigation.previous?.href, followups[index - 1] && '/text/' + followups[index - 1].id + url.search);
      assert.equal(navigation.next?.href, followups[index + 1] && '/text/' + followups[index + 1].id + url.search);
    }
  }
  const withoutOpenedPapers = async () => ({ paperStatus: { activePaper: null, paperStatusUnavailable: false } });
  const rounding = await textPage({
    params: { id: 'foundation-rounding-trace' },
    url: new URL('http://localhost/text/foundation-rounding-trace?from=practice&exercise=repayment-rounding'),
    parent: withoutOpenedPapers, locals
  });
  const roundingLinks = await rounding.textNavigation;
  assert.equal(roundingLinks.previous, null);
  assert.match(roundingLinks.next?.href ?? '', /^\/text\/reason-stalled-balance\?/, 'only the original written exercise follows this foundation while official variants are reserved');
  const mixedGroup = textProblemsForQuestion('sequence-digit');
  const publicText = mixedGroup.find(({ id }) => id === 'foundation-digit-trace');
  const guardedText = mixedGroup.find(({ id }) => /\d{4}-q/.test(id));
  assert.ok(publicText && guardedText);
  const activeYear = Number(/\d{4}/.exec(guardedText.id)[0]);
  const status = Promise.withResolvers();
  const delayedParent = async () => ({ paperStatus: status.promise });
  const open = (id) => textPage({ url: new URL('/text/' + id + '?from=practice&exercise=sequence-digit', 'http://localhost'),
    params: { id }, parent: delayedParent, locals });
  let publicPage;
  const publicRequest = open(publicText.id).then((data) => { publicPage = data; });
  const guardedRequest = assert.rejects(open(guardedText.id), { status: 303, location: '/curriculum/papers/sit/' + activeYear });
  try {
    await new Promise(setImmediate);
    assert.equal(publicPage?.writtenSubject.id, publicText.id, 'public text renders during the paper status check');
    assert.ok(publicPage.textNavigation instanceof Promise);
    assert.ok(!Object.hasOwn(publicPage.writtenSubject, 'answer'));
  } finally {
    status.resolve({ activePaper: { id: 'test', year: activeYear, deadline: Date.now() + 60_000 }, paperStatusUnavailable: false });
    await Promise.all([publicRequest, guardedRequest]);
  }
  assert.deepEqual(await publicPage.textNavigation, { previous: null, next: null });
  for (let year=2007; year<=2026; year++) {
    const exam = paperQuestions(year);
    assert.deepEqual(exam.map((q) => q.number), [1,2,3], String(year));
    let total = 0;
    for (const q of exam) {
      assert.ok(q.codeMarks > 0 && q.parts.length && q.title, String(year));
      assert.ok(!Object.hasOwn(q, 'url'), 'the timed view embeds the paper without external links');
      total += q.codeMarks;
      for (const p of q.parts) {
        const subject = findWrittenSubject('paper-' + year + '-' + p.id);
        assert.equal(p.prompt,subject?.prompt,year + ' ' + p.id);
        assert.ok(subject?.answer,year + ' ' + p.id);
        assert.ok(textProblemContext(subject)?.rules,year + ' ' + p.id + ' needs its own rules');
        assert.ok(!Object.hasOwn(p, 'answer') && !Object.hasOwn(p, 'markScheme'));
        assert.equal(p.marks,subject.marks);
        total += p.marks;
      }
    }
    assert.equal(total,100,'available marks for ' + year);
  }
});
