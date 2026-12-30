import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('Progress shows marks from completed sittings and omits paper answers', {
  skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a loopback emulator.'
}, async (t) => {
  assert.match(emulator, /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  process.env.GCP_PROJECT_ID = 'demo-bio-progress';
  process.env.FIRESTORE_DATABASE_ID = 'tutor';
  const vite = await createServer({ mode:'test', logLevel:'error', server:{ middlewareMode:true, ws:false } });
  t.after(() => vite.close());
  const { load } = await vite.ssrLoadModule('/src/routes/progress/+page.server.ts');
  const { getFirestore, learnerDocument } = await vite.ssrLoadModule('/src/lib/server/firestore.ts');
  const { paperQuestions } = await vite.ssrLoadModule('/src/lib/server/paper-questions.ts');
  const db = getFirestore();
  t.after(() => db.terminate());

  const user = { id: randomUUID() };
  const now = Date.now();
  const year = 2024;
  const marks = Object.fromEntries(paperQuestions(year).flatMap((question) => [
    ['q' + question.number, question.codeMarks],
    ...question.parts.map((part) => [part.id, part.marks])
  ]));
  const sittings = learnerDocument(db, user.id).collection('paperSittings');
  const batch = db.batch();
  batch.set(sittings.doc('active'), { year: 2026, startedAt: now - 1000, deadline: now + 1000 * 3600, finishedAt: null, marks: {} });
  batch.set(sittings.doc('partially-marked'), {
    year: 2025, startedAt: now - 4000, deadline: now - 2000, finishedAt: null, marks: { q1: 3 },
    answers: { q1: 'private code' }
  });
  batch.set(sittings.doc('complete'), {
    year, startedAt: now - 7000, deadline: now - 6000, finishedAt: now - 6500, marks,
    answers: { q1: 'private code' }
  });
  await batch.commit();

  const read = (account) => load({ locals: { user: account }, depends() {} });
  const page = read(user);
  assert.ok(page.paperResults instanceof Promise, 'the page shell can render before paper results');
  const results = await page.paperResults;
  assert.equal(results.paperResultsUnavailable, false);
  assert.doesNotMatch(JSON.stringify(results), /private code|answers|prompt/);
  assert.deepEqual(results.papers[0].questions[0].parts.map(part => part.score),
    [3, ...paperQuestions(2025)[0].parts.map(() => null)]);
  assert.ok(results.papers[1].questions.every(q => q.parts.every(part => part.score === part.maximum)));
  assert.deepEqual(results.papers.map(({ id, year, endedAt, score, maximum }) => ({ id, year, endedAt, score, maximum })), [
    { id: 'partially-marked', year: 2025, endedAt: now - 2000, score: null, maximum: 100 },
    { id: 'complete', year, endedAt: now - 6500, score: 100, maximum: 100 }
  ]);
  assert.deepEqual((await read({ id: randomUUID() }).paperResults).papers, []);

  const store = await vite.ssrLoadModule('/src/lib/server/paper-sittings.ts');
  const learner = randomUUID(), first = randomUUID();
  assert.equal((await store.startPaperSitting(learner, 2021, first)).exposure, 'reserved');
  await assert.rejects(store.releasePaper(learner, 2018), { status: 423 });
  await store.updatePaperSitting(learner, 2021, first, 'finish', {}, {});
  await store.releasePaper(learner, 2018);
  assert.deepEqual((await store.openedPaperYears(learner)).sort(), [2018, 2021]);
  assert.deepEqual(await store.openedPaperYears(randomUUID()), []);
  const practice = randomUUID();
  assert.equal((await store.startPaperSitting(learner, 2018, practice)).exposure, 'practice');
  await store.updatePaperSitting(learner, 2018, practice, 'finish', {}, {});
  assert.equal((await store.startPaperSitting(learner, 2021, randomUUID())).exposure, 'repeat');
  assert.equal((await read({ id: learner }).paperResults).papers.find(p => p.id === first).exposure, 'reserved');
});

test('Every part retains its own marks. Missing or invalid marks never become zero.', async t => {
  const vite = await createServer({ mode:'test', logLevel:'error', server:{ middlewareMode:true, ws:false } });
  t.after(() => vite.close());
  const { paperResult } = await vite.ssrLoadModule('/src/lib/server/paper-results.ts');
  const { reservedYears, reservedExercise, practiceLinks } = await vite.ssrLoadModule('/src/lib/papers/reserve.ts');
  const { steppingStonesForQuestion } = await vite.ssrLoadModule('/src/lib/curriculum/stepping-stones.ts');
  const { textProblemsForQuestion } = await vite.ssrLoadModule('/src/lib/curriculum/text-problems.ts');
  const steps = steppingStonesForQuestion('ring-draft');
  assert.ok(steps.some(item => item.id === 'rotating-alphabet'));
  assert.ok(!practiceLinks(steps, reservedYears({})).some(item => item.id === 'rotating-alphabet'));
  assert.ok(practiceLinks(steps, reservedYears({}, [2018])).some(item => item.id === 'rotating-alphabet'));
  const records = { 'belt-sort': {}, 'repayment-rounding': {} };
  const writing = textProblemsForQuestion('letter-recurrence');
  assert.ok(writing.some(item => item.id === 'paper-2011-q1b'));
  assert.ok(!practiceLinks(writing, reservedYears(undefined)).some(item => item.id.includes('2011-')));
  assert.ok(!practiceLinks(writing, reservedYears(records)).some(item => item.id.includes('2011-')));
  assert.ok(practiceLinks(writing, reservedYears(records, [2011])).some(item => item.id === 'paper-2011-q1b'));
  assert.deepEqual([...reservedYears({})], [2021, 2018]);
  assert.ok(!reservedExercise('numbered-dial', reservedYears({})));
  assert.deepEqual([...reservedYears({}, [2018])], [2021]);
  assert.deepEqual([...reservedYears({ 'belt-sort': {} })], [2018, 2015]);
  for (const id of ['2021-q3b', 'paper-2021-q3c', 'belt-sort', 'repayment-rounding']) {
    assert.ok(reservedExercise(id, reservedYears({})), id);
  }
  const sit = { year: 2021, deadline: 1000, finishedAt: null, marks: { q1: 0, q1b: -1, q2: 25, q3: 24 }, clockVersion: 2, exposure: 'reserved' };
  assert.equal(paperResult('paused', { ...sit, pausedAt: 800 }, 2000), undefined);
  const result = paperResult('done', sit, 2000);
  assert.equal(result.paused, true);
  assert.equal(result.exposure, 'reserved');
  assert.equal(result.questions[0].coding.score, 0);
  assert.equal(result.questions[0].parts[1].score, null);
  assert.equal(result.questions[1].coding.score, null);
  assert.equal(result.questions[2].coding.score, 24);
  assert.equal(result.score, null);
  let count = 0;
  for (let year = 2007; year <= 2026; year++) {
    const paper = paperResult('done', { ...sit, year }, 2000);
    assert.equal(paper.maximum, 100);
    count += paper.questions.flatMap(q => q.parts).length;
  }
  assert.equal(count, 215);
});
