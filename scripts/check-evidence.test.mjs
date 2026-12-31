import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'vite';
import { addAttempt, canContinueCheck } from '../src/lib/progress/model.ts';

test('a failed check can be debugged only in its original sitting', () => {
  const failure = { questionId: 'vote-cards', checkSession: randomUUID(), attemptId: randomUUID(),
    assessment: { mode: 'check', assistance: 'none' }, recordedAt:'2026-12-15T14:00:00Z',
    passed: false, passedCases: 2, totalCases: 4 };
  const failed = addAttempt(undefined, failure);
  assert.ok(canContinueCheck(failed, failure.checkSession));
  assert.ok(!canContinueCheck(failed, randomUUID()));
  const passed = addAttempt(failed, { ...failure, passed: true, passedCases: 4,
    attemptId: randomUUID(), recordedAt: '2026-12-15T14:00:10Z' });
  assert.ok(!canContinueCheck(passed, failure.checkSession));
  assert.equal(addAttempt(passed, failure), passed);
  const late = { ...failure, attemptId: randomUUID(), checkSession: randomUUID(), recordedAt:'2026-12-15T13:00:00Z' };
  const replay = addAttempt(passed, late);
  assert.deepEqual(replay.firstAttempt, late);
  assert.deepEqual(replay.firstSolved, passed.firstSolved);
  assert.deepEqual(replay.lastFailedCheck, failure, 'a later success does not erase a failed check');
  const delayed = { ...failure, attemptId: randomUUID(), recordedAt: '2026-12-15T14:00:05Z' };
  const newer = addAttempt(replay, delayed);
  assert.deepEqual(newer.lastFailedCheck, delayed);
  assert.equal(addAttempt(newer, delayed), newer);
  const helped = addAttempt(newer, { ...failure, attemptId: randomUUID(), recordedAt: '2026-12-15T14:01:01Z',
    assessment: { mode: 'check', assistance: 'used' } });
  assert.deepEqual(helped.lastFailedCheck, delayed, 'a guided retry cannot replace the last unassisted failure');
});

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const local = { skip: !emulator && 'Start a loopback Firestore emulator.', timeout: 60_000 };
async function fixture(t) {
  assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  Object.assign(process.env, { GCP_PROJECT_ID: 'demo-check-evidence', FIRESTORE_DATABASE_ID: 'tutor',
    FIRESTORE_SERVICE_ACCOUNT_JSON: '', GCP_WORKLOAD_IDENTITY_POOL_ID: '' });
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, hmr: false } });
  t.after(() => vite.close());
  const load = path => vite.ssrLoadModule('/src/lib/' + path + '.ts');
  const { getFirestore, learnerDocument } = await load('server/firestore');
  const db = getFirestore();
  t.after(() => db.terminate());
  return { load, db, learnerDocument };
}

test('written credit survives a revision and reports only the result and technique to Progress', local, async t => {
  const { load } = await fixture(t);
  const { saveTextCompletion, readTextCompletion } = await load('server/text-completions');
  const { readWrittenResults } = await load('server/written-results');
  const { progressOverview } = await load('progress/overview');
  const uid = randomUUID();
  const submit = (questionId, verdict, at) => saveTextCompletion(uid, {
    questionId, attemptId: randomUUID(), recordedAt: at, answer: 'private ' + verdict
  }, async () => ({ verdict, feedback: 'private feedback' }));
  const first = '2026-01-01T09:00:00.000Z';
  await submit('reason-route-log', 'correct', first);
  await submit('paper-2007-q1b', 'correct', '2026-01-02T09:00:00.000Z');
  await submit('reason-route-log', 'incorrect', '2026-01-03T09:00:00.000Z');
  assert.equal((await readTextCompletion(uid, 'reason-route-log')).grade.verdict, 'incorrect');
  const rows = await readWrittenResults(uid);
  assert.deepEqual(rows.map(row => [row.id, row.verdict, row.ids]), [
    ['paper-2007-q1b', 'correct', ['1.09c']], ['reason-route-log', 'correct', ['3.02b']]
  ]);
  assert.equal(rows[1].at, first);
  assert.doesNotMatch(JSON.stringify(rows), /private/);
  assert.deepEqual(progressOverview({}, new Date(), [], rows).techniques, { practised: 2, solo: 0, transfer: 0 });
  await submit('2025-q2b', 'correct', '2026-01-04T09:00:00.000Z');
  await submit('2025-q2b', 'partial', '2026-01-05T09:00:00.000Z');
  await submit('paper-2025-q2b', 'partial', '2026-01-06T09:00:00.000Z');
  await submit('2024-q1b', 'correct', '2026-01-07T09:00:00.000Z');
  await submit('paper-2024-q1b', 'correct', '2026-01-08T09:00:00.000Z');
  const both = await readWrittenResults(uid);
  assert.deepEqual(both.slice(0,4).map(row => [row.id, row.verdict, row.ids]), [
    ['paper-2024-q1b', 'correct', ['1.01b']], ['2024-q1b', 'correct', ['1.01b']],
    ['paper-2025-q2b', 'partial', ['2.02d']], ['2025-q2b', 'correct', ['2.02c']]
  ]);
  assert.deepEqual(progressOverview({}, new Date(), [], both).techniques, { practised: 4, solo: 0, transfer: 0 });
  assert.deepEqual(await readWrittenResults(randomUUID()), []);
});

test('written trophies keep the first correct date through rewrites, legacy grades and out-of-order sync', local, async t => {
  const { load, db, learnerDocument } = await fixture(t);
  const { saveTextCompletion, readTextCompletion } = await load('server/text-completions');
  const { readWrittenResults } = await load('server/written-results');
  const uid = randomUUID();
  const learner = learnerDocument(db, uid);
  const questionId = 'reason-route-log';
  const at = day => '2026-01-0' + day + 'T09:00:00.000Z';
  const receipt = (day, verdict) => ({ kind:'text', questionId, attemptId:randomUUID(),
    answer:'private revision ' + day, recordedAt:at(day), grade:{ verdict, feedback:'private feedback' } });
  const first = receipt(3, 'correct'), latest = receipt(4, 'correct');
  for (const draft of [latest, receipt(1, 'partial'), first]) {
    await learner.collection('textAttempts').doc(draft.attemptId).set(draft);
  }
  await learner.collection('textCompletions').doc(questionId).set(latest);
  const index = learner.collection('textGradingStatus').doc('firstCorrect');
  const check = async (day, draft) => {
    const rows = await readWrittenResults(uid);
    assert.deepEqual(rows.map(({ id, verdict, at }) => [id, verdict, at]), [[questionId, 'correct', at(day)]]);
    assert.doesNotMatch(JSON.stringify(rows), /private/);
    assert.deepEqual(await readTextCompletion(uid, questionId), draft);
  };
  await check(3, latest);
  assert.equal((await index.get()).exists, false, 'reading legacy progress has no write side effects');
  const submit = (day, verdict) => {
    const { grade, ...input } = receipt(day, verdict);
    return saveTextCompletion(uid, input, async () => grade);
  };
  await check(3, await submit(5, 'correct'));
  const edited = await submit(6, 'incorrect');
  await check(3, edited);
  await submit(2, 'correct');
  await check(2, edited);
  await check(2, await submit(7, 'correct'));
  assert.deepEqual((await index.get()).data(), { [questionId]: at(2) });
});

test('the server distinguishes blind submissions, prior guided practice and post-solve Ask', local, async t => {
  const { load, db, learnerDocument } = await fixture(t);
  const { learnerAskScope } = await load('server/ask-evidence');
  const { captureProblemScreen } = await load('server/problem-snapshots');
  const { writeAttempt } = await load('server/progress-store');
  const { findQuestion } = await load('curriculum/index');
  const { submissionCases } = await load('python/submission-cases');
  const { validCheckMode } = await load('curriculum/check-mode');
  const id = 'vote-cards';
  const count = submissionCases(findQuestion(id)).length;
  const pointer = captureProblemScreen({ id, assessment: 'check' });
  const guided = captureProblemScreen({ id });
  assert.ok(validCheckMode(id, 'check') && validCheckMode(id, 'transfer'));
  assert.notEqual(pointer, guided);
  const at = Date.now() - 30000;
  const base = { questionId: id, checkSession: randomUUID(), attemptId: randomUUID(), recordedAt: new Date(at).toISOString(),
    assessment: { mode: 'check', assistance: 'none' }, problemSnapshot: pointer,
    passed: true, passedCases: count, totalCases: count };
  const owner = randomUUID();
  const learner = learnerDocument(db, owner);
  const thread = learnerAskScope(learner, 'exercise/' + id).collection('threads').doc(randomUUID());
  await thread.set({ updatedAt: at + 10_000 });
  await thread.collection('turns').doc(randomUUID()).set({ answeredAt: at + 10_000 });
  const failure = { ...base, attemptId: randomUUID(), recordedAt: new Date(at - 10_000).toISOString(),
    passed: false, passedCases: count - 1 };
  await writeAttempt(owner, failure);
  const saved = await writeAttempt(owner, base);
  assert.equal(saved.firstIndependent?.attemptId, base.attemptId);
  assert.equal((await writeAttempt(owner, base)).attempts, 2);
  const assisted = await writeAttempt(owner, { ...base, attemptId: randomUUID(), recordedAt: new Date(at + 15_000).toISOString() });
  assert.equal(assisted.latest.assessment.assistance, 'used');
  assert.deepEqual(assisted.firstIndependent, saved.firstIndependent);
  const peer = randomUUID();
  const peerThread = learnerAskScope(learnerDocument(db, peer), 'exercise/' + id).collection('threads').doc(randomUUID());
  await peerThread.set({ updatedAt: at - 100 });
  await peerThread.collection('turns').doc(randomUUID()).set({ answeredAt: at - 100 });
  assert.equal((await writeAttempt(peer, base)).firstIndependent, undefined);
  const guidedOwner = randomUUID();
  const day = Math.floor(at / 86_400_000);
  await learnerDocument(db, guidedOwner).collection('problemTimes').doc(id).collection('days').doc(String(day))
    .set({ day, formulations: [{ first: Math.floor(at / 1000) - 30, pointer: guided }] });
  assert.equal((await writeAttempt(guidedOwner, base)).firstIndependent, undefined);
  const unknown = randomUUID();
  await learnerDocument(db, unknown).collection('problemTimes').doc(id).collection('days').doc(String(day))
    .set({ day, first: Math.floor(at / 1000) - 30 });
  assert.equal((await writeAttempt(unknown, base)).firstSolved.assessment, undefined);
  for (const override of [{ problemSnapshot: guided }, { totalCases: 1, passedCases: 1 }, { checkSession: undefined }]) {
    const record = await writeAttempt(randomUUID(), { ...base, ...override });
    assert.ok(record.solved);
    assert.equal(record.firstIndependent, undefined);
  }
});
