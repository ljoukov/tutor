import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('submission history mixes coding and text across stable private pages', {
  skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a loopback emulator.'
}, async (t) => {
  assert.match(emulator, /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  process.env.GCP_PROJECT_ID = 'demo-bio-history';
  process.env.FIRESTORE_DATABASE_ID = 'tutor';
  const vite = await createServer({ mode:'test', logLevel:'error', server:{ middlewareMode:true, ws:false } });
  t.after(() => vite.close());
  const { load } = await vite.ssrLoadModule('/src/routes/progress/history/+page.server.ts');
  const { getFirestore, learnerDocument } = await vite.ssrLoadModule('/src/lib/server/firestore.ts');
  const firestore = getFirestore();
  t.after(() => firestore.terminate());

  const current = randomUUID();
  const other = randomUUID();
  const textOnly = randomUUID();
  const recordedAt = '2026-11-20T14:00:00.000Z';
  const newest = '2026-11-21T09:30:00.000Z';
  const oldest = '2026-11-19T08:30:00.000Z';
  const batch = firestore.batch();
  const collection = learnerDocument(firestore, current).collection('attempts');
  const textAttempts = learnerDocument(firestore, current).collection('textAttempts');
  const matching = Array.from({ length:29 }, (_, index) => 'c' + String(index + 1).padStart(2, '0')).reverse();
  const first = randomUUID();
  const last = randomUUID();
  const record = (date) => ({
    questionId:'next-ticket', recordedAt:date, passed:true, passedCases:7, totalCases:7, legacyPrivateField:'excluded'
  });
  const written = (date, verdict) => ({
    questionId:'foundation-run-trace', recordedAt:date, answer:'private written answer',
    ...(verdict ? { grade:{ verdict, feedback:'private grading feedback' } } : { assessment:'matched' })
  });
  batch.set(collection.doc(first), record(newest));
  batch.set(collection.doc(last), record(oldest));
  for (const id of matching) batch.set(collection.doc(id), record(recordedAt));
  const recentText = randomUUID();
  batch.set(textAttempts.doc(recentText), written('2026-11-21T08:30:00.000Z', 'correct'));
  batch.set(textAttempts.doc('c07'), written(recordedAt, 'partial'));
  batch.set(textAttempts.doc('c05a'), written(recordedAt, 'incorrect'));
  batch.set(textAttempts.doc('c01'), written(recordedAt));
  const stranger = randomUUID();
  batch.set(learnerDocument(firestore, other).collection('attempts').doc(stranger), record(oldest));
  batch.set(learnerDocument(firestore, textOnly).collection('textAttempts').doc(stranger), written(oldest, 'correct'));
  await batch.commit();

  function open(id, before) {
    const url = new URL('http://localhost/progress/history');
    if (before) url.searchParams.set('before', before);
    return load({ locals:{ user:id ? { id } : null }, url });
  }

  async function visit(id, before) {
    const page = open(id, before);
    assert.ok(page.history instanceof Promise, 'the page shell can render before submission history');
    return { ...await page.history, beyondLatest: page.beyondLatest };
  }

  assert.throws(() => open(null), { status:401 });
  const latest = await visit(current);
  const earlier = await visit(current, latest.older);
  const all = latest.attempts.concat(earlier.attempts);
  assert.equal(latest.attempts.length, 25);
  assert.equal(latest.beyondLatest, false);
  assert.equal(latest.older, `${recordedAt}~c07~code`);
  assert.equal(earlier.beyondLatest, true);
  assert.equal(earlier.older, null);
  assert.deepEqual(all.map(({ kind, attemptId }) => kind + '/' + attemptId), [
    'code/' + first, 'text/' + recentText,
    ...matching.slice(0, 23).map((id) => 'code/' + id),
    'text/c07', 'code/c06', 'text/c05a', 'code/c05', 'code/c04', 'code/c03', 'code/c02', 'code/c01',
    'text/c01', 'code/' + last
  ]);
  assert.deepEqual(all.filter(({ kind }) => kind === 'text').map(({ verdict }) => verdict),
    ['correct', 'partial', 'incorrect', 'reviewed']);
  assert.ok(all.filter(({ kind }) => kind === 'text').every(({ title }) => title && title.length <= 140));
  assert.doesNotMatch(JSON.stringify(all), /legacyPrivateField|private written answer|private grading feedback/);
  assert.deepEqual((await visit(other, latest.older)).attempts.map(({ attemptId }) => attemptId), [stranger]);
  assert.deepEqual((await visit(textOnly)).attempts.map(({ kind, attemptId, verdict }) => ({ kind, attemptId, verdict })),
    [{ kind:'text', attemptId:stranger, verdict:'correct' }]);
  assert.deepEqual(await visit(current, 'invalid'), latest);
  assert.deepEqual(await visit(current, `${recordedAt}~c07`), earlier);
  const afterText = await visit(current, `${recordedAt}~c07~text`);
  assert.deepEqual(afterText.attempts, earlier.attempts.slice(1));
});
