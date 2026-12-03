import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('runnable steps, the next recommendation and the 20 timed papers agree with the course', async (t) => {
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  t.after(() => vite.close());
  const load = (file) => vite.ssrLoadModule('/src/lib/' + file + '.ts');
  const [{ courseLessons }, { questions, findQuestion }, { practiceSequence }, { siteContext },
    { paperQuestions }, { findWrittenSubject }, { platformStepIds, platformSteps }, ...modules] = await Promise.all([
    load('curriculum/course'), load('curriculum/index'), load('curriculum/sequence'), load('server/ask-site'),
    load('server/paper-questions'), load('curriculum/written'), load('curriculum/platform-steps'), ...['foundation','simulation','search','counting'].map((name) => load('curriculum/' + name + '-steps'))
  ]);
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
      assert.equal(siteContext({page:'practice', solved}).progress.nextExercise,findQuestion(first[0]).title);
      assert.deepEqual(siteContext({page:'curriculum',topic}).selectedTopic.exercises.slice(0,first.length),
        first.map((id) => findQuestion(id).title));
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
  for (const lesson of courseLessons.filter(({ stage }) => stage !== 'exam')) {
    assert.ok(lesson.steps.some((id) => platformIds.has(id)), 'runnable platform practice in ' + lesson.id);
  }
  const recommended = practiceSequence[0];
  assert.equal(recommended.question.id,courseLessons[0].exercises[0]);
  const { textProblemsForQuestion, textProblemContext } = await load('curriculum/text-problems');
  const { load: textPage } = await vite.ssrLoadModule('/src/routes/text/[id]/+page.server.ts');
  const parent = async () => ({ activePaper: null, paperStatusUnavailable: false });
  for (const question of questions) {
    const followups = textProblemsForQuestion(question.id);
    for (const [index, followup] of followups.entries()) {
      const url = new URL(`/text/${followup.id}?from=practice&exercise=${question.id}`, 'http://localhost');
      const page = await textPage({ url, params: { id: followup.id }, parent });
      assert.equal(page.textBack.href, '/practice/' + question.id);
      assert.equal(page.textPrevious?.href, followups[index - 1] && '/text/' + followups[index - 1].id + url.search);
      assert.equal(page.textNext?.href, followups[index + 1] && '/text/' + followups[index + 1].id + url.search);
    }
  }
  for (let year=2007; year<=2026; year++) {
    const exam = paperQuestions(year);
    assert.deepEqual(exam.map((q) => q.number), [1,2,3], String(year));
    let total = 0;
    for (const q of exam) {
      assert.ok(q.codeMarks > 0 && q.parts.length && q.title && q.url.startsWith('https://'), String(year));
      total += q.codeMarks;
      for (const p of q.parts) {
        const subject = findWrittenSubject('paper-' + year + '-' + p.id);
        assert.equal(p.prompt,subject?.prompt,year + ' ' + p.id);
        assert.ok(subject?.answer && subject.markScheme,year + ' ' + p.id);
        assert.ok(textProblemContext(subject)?.rules,year + ' ' + p.id + ' needs its own rules');
        assert.ok(!Object.hasOwn(p, 'answer') && !Object.hasOwn(p, 'markScheme'));
        assert.equal(p.marks,subject.marks);
        total += p.marks;
      }
    }
    assert.equal(total,100,'available marks for ' + year);
  }
});
