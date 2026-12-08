import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const questionId = 'longest-run';
const writtenId = 'foundation-run-trace';
const from = Date.parse('2026-05-01T12:00:00Z');

test('activity, Ask and submission receipts preserve the formulation rendered to the student', {
  skip: !emulator && 'Requires a loopback Firestore emulator.', timeout: 60_000
}, async (t) => {
  assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  Object.assign(process.env, { GCP_PROJECT_ID: 'demo-bio-threads', FIRESTORE_DATABASE_ID: 'tutor' });
  const vite = await createServer({
    mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null }
  });
  t.after(() => vite.close());
  const load = (file) => vite.ssrLoadModule('/src/lib/server/' + file + '.ts');
  const [catalog, snapshots, firestore, activity, ask, progress, text, codingPage, writtenPage] = await Promise.all([
    ...['ask-catalog', 'problem-snapshots', 'firestore', 'activity-store', 'ask-store', 'progress-store', 'text-completions'].map(load),
    vite.ssrLoadModule('/src/routes/practice/[id]/+page.server.ts'),
    vite.ssrLoadModule('/src/routes/text/[id]/+page.server.ts')
  ]);
  const db = firestore.getFirestore();
  const user = { id: randomUUID(), email: 'learner@example.test', name: 'Learner' };
  const learner = firestore.learnerDocument(db, user.id);
  const view = (id, path) => ({ params: { id }, url: new URL(path, 'https://example.test'), locals: { user } });
  const coding = codingPage.load(view(questionId, '/practice/' + questionId));
  const written = await writtenPage.load(view(writtenId, '/text/' + writtenId));
  assert.match(coding.problemSnapshot, snapshots.problemSnapshotPattern);
  assert.match(written.problemSnapshot, snapshots.problemSnapshotPattern);
  const older = { ...catalog.publicProblem(questionId), prompt: 'Statement from an earlier release.' };
  const formulation = JSON.stringify(older);
  const olderPointer = createHash('sha256').update(formulation).digest('hex');
  assert.notEqual(coding.problemSnapshot, olderPointer);
  await db.collection('tutorProblemSnapshots').doc(olderPointer).set({ formulation });

  const timing = { id: randomUUID(), resource: questionId, problemSnapshot: olderPointer,
    from, to: from + 5_000, offsetMinutes: 0, localDate: '2026-05-01', mode: 'reading' };
  const batch = { slices: [timing], events: [] };
  assert.ok(activity.parseActivityBatch(batch));
  await activity.writeActivity(user, batch);
  await activity.writeActivity(user, batch);
  const epochDay = Math.floor(from / 86_400_000);
  const day = learner.collection('problemTimes').doc(questionId).collection('days').doc(String(epochDay));
  assert.deepEqual((await day.get()).get('formulations'), [{ pointer: olderPointer, first: from / 1000, last: from / 1000 + 5 }]);
  assert.deepEqual(await snapshots.readProblemSnapshot(db, olderPointer), JSON.parse(formulation));

  const run = { id: randomUUID(), kind: 'run', at: from, localDate: timing.localDate, offsetMinutes: 0,
    resource: questionId, problemSnapshot: olderPointer, outcome: 'runtime-error', runOutput: 'ValueError: invalid literal' };
  assert.equal(activity.parseActivityBatch({ slices: [], events: [{ ...run, outcome: 'passed' }] }), null);
  assert.equal(activity.parseActivityBatch({ slices: [], events: [{ ...run, runOutput: 'a'.repeat(5001) }] }), null);
  const invalid = { ...run, id: randomUUID(), problemSnapshot: written.problemSnapshot };
  const legacy = { ...run, id: randomUUID(), problemSnapshot: undefined };
  const operations = activity.parseActivityBatch(JSON.parse(JSON.stringify({ slices: [], events: [run, invalid, legacy] })));
  assert.ok(operations);
  await activity.writeActivity(user, operations);
  const events = learner.collection('activityEvents');
  assert.equal((await events.doc(run.id).get()).get('problemSnapshot'), olderPointer);
  assert.equal((await events.doc(run.id).get()).get('runOutput'), run.runOutput);
  assert.equal((await events.doc(invalid.id).get()).get('problemSnapshot'), undefined);
  assert.equal((await events.doc(legacy.id).get()).get('problemSnapshot'), undefined);

  const scope = 'exercise/' + questionId;
  const { activeId } = await ask.readThreadView(user.id, scope);
  const turnId = randomUUID();
  const request = { action: 'ask', questionId, text: 'What does a run mean?' };
  const turn = await ask.beginAskTurn(user.id, scope, activeId, turnId, request, undefined, olderPointer);
  assert.equal((await ask.readAskClaim(user.id, scope, activeId, turnId, turn.lease)).problemSnapshot, olderPointer);
  await ask.failAskTurn(user.id, scope, activeId, turnId, turn.lease);
  const retry = await ask.beginAskTurn(user.id, scope, activeId, turnId, request, undefined, coding.problemSnapshot);
  assert.equal((await ask.readAskClaim(user.id, scope, activeId, turnId, retry.lease)).problemSnapshot, olderPointer);
  const saved = (await ask.readThreadView(user.id, scope)).turns[0];
  assert.equal(saved.problemSnapshot, olderPointer);
  assert.equal(saved.request.problemSnapshot, undefined);

  const attempt = { attemptId: randomUUID(), questionId, problemSnapshot: olderPointer,
    recordedAt: new Date(from).toISOString(), passed: true, passedCases: 1, totalCases: 1 };
  await progress.writeAttempt(user.id, attempt, { text: 'print(3)' });
  await progress.writeAttempt(user.id, { ...attempt, problemSnapshot: coding.problemSnapshot }, { text: 'print(4)' });
  assert.deepEqual((await learner.collection('attempts').doc(attempt.attemptId).get()).data(), attempt);
  assert.equal((await learner.collection('submissionCode').doc(attempt.attemptId).get()).get('text'), 'print(3)');
  const checked = await text.saveTextCompletion(user.id, { attemptId: randomUUID(), questionId: writtenId,
    answer: 'The counter resets at the boundary.', problemSnapshot: written.problemSnapshot },
    async () => ({ verdict: 'correct', feedback: 'Correct.' }));
  assert.equal(checked.problemSnapshot, written.problemSnapshot);
  const writtenSnapshot = await snapshots.readProblemSnapshot(db, checked.problemSnapshot);
  assert.deepEqual(writtenSnapshot.context, JSON.parse(JSON.stringify(written.textContext)));
  assert.equal(writtenSnapshot.answer, undefined);
  assert.equal(writtenSnapshot.rubric, undefined);
});
