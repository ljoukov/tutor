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
  assert.deepEqual(results, {
    papers: [
      { id: 'partially-marked', year: 2025, endedAt: now - 2000, score: null, maximum: 100 },
      { id: 'complete', year, endedAt: now - 6500, score: 100, maximum: 100 }
    ],
    paperResultsUnavailable: false
  });
  assert.deepEqual((await read({ id: randomUUID() }).paperResults).papers, []);
});
