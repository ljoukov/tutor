import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('paper deadline, answer freeze, marking and concurrent saves', {
  skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a local emulator.',
  timeout: 60000
}, async (t) => {
  assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  process.env.GCP_PROJECT_ID = 'demo-bio-threads';
  process.env.FIRESTORE_DATABASE_ID = 'tutor';
  const vite = await createServer({ mode:'test', logLevel:'error', server:{ middlewareMode:true, hmr:false } });
  t.after(() => vite.close());
  const store = await vite.ssrLoadModule('/src/lib/server/paper-sittings.ts');
  const { getFirestore, learnerDocument } = await vite.ssrLoadModule('/src/lib/server/firestore.ts');
  const owner = 'paper-test-' + randomUUID();
  const year = 2018;
  const id = randomUUID();

  const first = await store.startPaperSitting(owner, year, id);
  assert.equal(first.deadline - first.startedAt, 3 * 3600_000);
  assert.deepEqual(await store.startPaperSitting(owner, year, id), first);
  assert.equal((await store.startPaperSitting(owner, year, randomUUID())).id, id);
  await assert.rejects(store.startPaperSitting(owner, 2019, randomUUID()), { status:409 });
  assert.equal(await store.readPaperSitting('other-' + owner, year, id), null);
  await assert.rejects(store.updatePaperSitting(owner, year, id, 'mark', {}, { q1:5 }), { status:409 });

  await Promise.all([
    store.updatePaperSitting(owner, year, id, 'save', { q1:'first' }, {}),
    store.updatePaperSitting(owner, year, id, 'save', { q2:'second' }, {})
  ]);
  assert.deepEqual((await store.readPaperSitting(owner, year)).answers, { q1:'first', q2:'second' });
  const submitted = await store.updatePaperSitting(owner, year, id, 'finish', { q3:'third' }, {});
  assert.deepEqual(await store.updatePaperSitting(owner, year, id, 'finish', { q3:'late' }, {}), submitted);
  assert.equal(await store.activePaperSitting(owner), null);
  const marked = await store.updatePaperSitting(owner, year, id, 'mark', {}, { q1:3 });
  assert.deepEqual(await store.updatePaperSitting(owner, year, id, 'mark', { q1:'late' }, { q1:3 }), marked);
  assert.deepEqual((await store.updatePaperSitting(owner, year, id, 'mark', {}, { q1:null })).marks, {});

  const second = await store.startPaperSitting(owner, 2019, randomUUID());
  const db = getFirestore();
  const learner = learnerDocument(db, owner);
  const deadline = Date.now() - 1000;
  const batch = db.batch();
  batch.update(learner.collection('paperSittings').doc(second.id), { deadline });
  batch.update(learner.collection('paperStatus').doc('active'), { deadline });
  await batch.commit();

  assert.equal((await store.readPaperSitting(owner, 2019)).finishedAt, deadline);
  assert.equal(await store.activePaperSitting(owner), null);
  const late = await store.updatePaperSitting(owner, 2019, second.id, 'finish', { q1:'late' }, {});
  assert.equal(late.finishedAt, deadline);
  assert.deepEqual(late.answers, {});
  assert.equal((await store.updatePaperSitting(owner, 2019, second.id, 'mark', {}, { q1:0 })).marks.q1, 0);
});

test('a paused sitting keeps every lock past its deadline and only spends working time', {
  skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a local emulator.', timeout: 60_000
}, async (t) => {
  assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  Object.assign(process.env, { GCP_PROJECT_ID: 'demo-bio-threads', FIRESTORE_DATABASE_ID: 'tutor' });
  const vite = await createServer({ mode:'test', logLevel:'error', server:{ middlewareMode:true, hmr:false } });
  t.after(() => vite.close());
  const [store, { getFirestore, learnerDocument }, { readPaperResults }, { reserveDictation },
    { readTextCompletion }, { paperFeedback }] = await Promise.all([
    'paper-sittings', 'firestore', 'paper-results', 'ask-dictation', 'text-completions', 'paper-feedback'
  ].map((name) => vite.ssrLoadModule('/src/lib/server/' + name + '.ts')));
  const owner = 'paper-pause-' + randomUUID(), year = 2024, id = randomUUID();
  const change = (action, version, answers = {}) => store.updatePaperSitting(owner, year, id, action, answers, {}, version);
  const active = () => store.activePaperSitting(owner);
  const first = await store.startPaperSitting(owner, year, id);
  const paused = await change('pause', 0, {q1:'last edit'});
  assert.equal(paused.deadline, first.deadline);
  assert.ok(paused.pausedAt >= first.startedAt && paused.pausedAt <= Date.now());
  assert.equal(paused.clockVersion, 1);
  assert.deepEqual(await change('pause', 0, {q1:'late'}), paused);
  assert.equal((await active()).pausedAt, paused.pausedAt);

  const db = getFirestore(), learner = learnerDocument(db, owner);
  const deadline = Date.now() - 5000, remaining = 90_000;
  const times = { deadline, pausedAt: deadline - remaining };
  const batch = db.batch();
  batch.update(learner.collection('paperSittings').doc(id), { ...times, startedAt: deadline - 3 * 3600_000 });
  batch.update(learner.collection('paperStatus').doc('active'), times);
  await batch.commit();
  assert.equal((await active()).id, id);
  assert.equal((await store.readPaperSitting(owner, year)).finishedAt, null);
  assert.equal((await store.startPaperSitting(owner, year, randomUUID())).id, id);
  assert.deepEqual(await readPaperResults(owner), []);
  await assert.rejects(store.startPaperSitting(owner, 2023, randomUUID()), {status:409});
  for (const action of ['mark','save','finish']) await assert.rejects(change(action, 1, {q1:'edited while paused'}), {status:409});
  await assert.rejects(reserveDictation(owner), {status:423});
  await assert.rejects(readTextCompletion(owner, 'paper-2024-q1b'), {status:423});
  await assert.rejects(readTextCompletion(owner, 'paper-2023-q1b'), {status:423});
  await assert.rejects(paperFeedback(owner, id, 'q1b', false), {status:423});
  const before = Date.now();
  const resumed = await change('resume', 1, {q1:'edited while paused'});
  assert.ok(resumed.deadline >= before + remaining && resumed.deadline <= Date.now() + remaining);
  assert.equal(resumed.answers.q1, 'last edit');
  assert.equal(resumed.pausedAt, null);
  assert.equal((await active()).deadline, resumed.deadline);
  assert.equal(resumed.clockVersion, 2);
  assert.deepEqual(await change('resume', 1), resumed);
  for (const action of ['save','finish','pause']) await assert.rejects(change(action, 0, {q1:'stale'}), {status:409});
  assert.deepEqual(await store.readPaperSitting(owner, year), resumed);
  const done = await change('finish', 2, {q2:'final answer'});
  assert.deepEqual(done.answers, {q1:'last edit', q2:'final answer'});
  assert.equal(await active(), null);
  assert.deepEqual(await change('pause', 2), done);
  assert.deepEqual(await change('resume', 2), done);
});
