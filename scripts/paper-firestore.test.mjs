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
