import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { deflateRawSync } from 'node:zlib';
import test from 'node:test';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('the session archive pages through exact, account-scoped evidence and identifies formulation provenance', {
  skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a local emulator.',
  timeout: 60_000
}, async (t) => {
  assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/u);
  process.env.GCP_PROJECT_ID = 'demo-bio-threads';
  process.env.FIRESTORE_DATABASE_ID = 'tutor';
  const vite = await createServer({
    mode: 'test', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }
  });
  t.after(() => vite.close());
  const { getFirestore, learnerDocument } = await vite.ssrLoadModule('/src/lib/server/firestore.ts');
  const { createSessionArchive } = await vite.ssrLoadModule('/src/lib/server/session-archive.ts');
  const { publicProblem } = await vite.ssrLoadModule('/src/lib/server/ask-catalog.ts');
  const db = getFirestore();
  const learner = learnerDocument(db, 'archive-' + randomUUID());
  const other = learnerDocument(db, 'archive-other-' + randomUUID());
  const day = '2026-11-08';
  const at = Date.parse(day + 'T10:00:00Z');
  const problemId = 'longest-run';
  const attemptId = randomUUID();
  const writtenId = randomUUID();
  const turnId = randomUUID();
  const foreignId = randomUUID();
  const code = 'result = "🍎"\n' + '# exact saved comments\n'.repeat(820);
  const formulation = JSON.stringify({ ...publicProblem(problemId), prompt: 'Older wording of the public task.' });
  const pointer = createHash('sha256').update(formulation).digest('hex');
  const epochDay = Math.floor(at / 86_400_000);
  const bitmap = Buffer.alloc(10_800);
  bitmap[0] = 3;
  const thread = learner.collection('askScopes').doc(Buffer.from('exercise/' + problemId).toString('base64url'))
    .collection('threads').doc(randomUUID());
  const batch = db.batch();
  batch.set(db.collection('tutorProblemSnapshots').doc(pointer), { formulation });
  batch.set(learner.collection('activityDays').doc(day), { date: day, lastAt: at, counts: { edit: 21 } });
  batch.set(learner.collection('problemTimes').doc(problemId).collection('days').doc(String(epochDay)),
    { day: epochDay, present: deflateRawSync(bitmap), engaged: deflateRawSync(bitmap), sessions: 1, engagedSeconds: 2,
      formulations: [{ pointer, first: epochDay * 86_400, last: epochDay * 86_400 + 2 }] });
  batch.set(learner.collection('attempts').doc(attemptId), {
    attemptId, questionId: problemId, recordedAt: new Date(at).toISOString(), passed: true, passedCases: 5, totalCases: 5, problemSnapshot: pointer
  });
  batch.set(learner.collection('submissionCode').doc(attemptId), { text: code, truncated: true });
  for (let i = 0; i < 19; i++) {
    const id = randomUUID();
    batch.set(learner.collection('attempts').doc(id), {
      attemptId: id, questionId: problemId, recordedAt: new Date(at - 10_000).toISOString(), passed: false
    });
  }
  batch.set(learner.collection('textAttempts').doc(writtenId), { attemptId: writtenId,
    questionId: 'paper-2022-q1b', recordedAt: new Date(at).toISOString(),
    answer: 'My exact written answer.', grade: { verdict: 'partial', feedback: 'Explain the invariant.' } });
  batch.set(other.collection('attempts').doc(foreignId), {
    attemptId: foreignId, questionId: problemId, recordedAt: new Date(at).toISOString()
  });
  batch.set(thread, { updatedAt: at, turnCount: 1, title: 'This title need not leave database' });
  batch.set(thread.collection('turns').doc(turnId), { id: turnId, sequence: 1, status: 'answered', createdAt: at,
    answeredAt: at + 20, request: { action: 'ask', text: 'Can you explain del a[b]?', code: 'del a[b]' },
    reply: 'The **exact** answer.\n\n```python\ndel a[b]\n```', problemSnapshot: pointer, lease: 'private-lease', runId: 'private-run' });
  const eventIDs = Array.from({ length: 21 }, (_, index) => 'event-' + String(index).padStart(2, '0'));
  for (const [index, id] of eventIDs.entries()) {
    batch.set(learner.collection('activityEvents').doc(id), {
      id, at: at + index, localDate: day, resource: 'practice:' + problemId, kind: 'edit',
      snapshot: { text: '# editor snapshot ' + index }, problemSnapshot: pointer,
      ...(index === 20 && { kind: 'run', runOutput: 'SyntaxError: expected a colon' })
    });
  }
  await batch.commit();

  const archive = createSessionArchive(learner);
  const find = async (path) => {
    const result = await archive.list({ path });
    assert.equal(result.status, 'ok');
    return result.entries[0].path;
  };
  const read = async (path) => {
    let text = '';
    let read, offset = 0, chunks = 0;
    do {
      read = await archive.read({ path, offset });
      assert.equal(read.status, 'ok');
      chunks++;
      text += read.text;
      offset = read.nextOffset;
    } while (offset !== null);
    return { path, text, body: JSON.parse(text), evidence: read.evidence, chunks };
  };
  const checkWorkPages = async (file, value) => {
    const encoded = JSON.stringify(value);
    const end = file.text.indexOf(encoded) + encoded.length - 1;
    assert.ok(end >= encoded.length);
    const content = await archive.read({ path: file.path, offset: end - 1 });
    const metadata = await archive.read({ path: file.path, offset: end });
    assert.equal(content.work, true, 'the last character of the saved work is visible');
    assert.equal(metadata.work, false, 'the closing quote and metadata are not student work');
    assert.equal(metadata.evidence.event, file.evidence.event);
  };

  await find('/');
  const firstDay = await find('/activity');
  const dayEntries = await archive.list({ path: firstDay });
  const events = dayEntries.entries.find(({ kind }) => kind === 'directory').path;
  const firstEvents = await archive.list({ path: events });
  assert.ok(firstEvents.nextCursor);
  assert.equal((await archive.list({ path: '/activity', cursor: firstEvents.nextCursor })).status, 'invalid-cursor');
  const secondEvents = await archive.list({ path: events, cursor: firstEvents.nextCursor });
  assert.equal(secondEvents.nextCursor, null);
  const allEvents = [...firstEvents.entries, ...secondEvents.entries];
  assert.equal(allEvents.length, eventIDs.length);
  assert.equal(new Set(allEvents.map(({ path }) => path)).size, eventIDs.length);
  const lastEvent = await read(allEvents.at(-1).path);
  assert.equal(lastEvent.body.snapshot.text, '# editor snapshot 20');
  assert.equal(lastEvent.body.runOutput, 'SyntaxError: expected a colon');
  assert.equal(lastEvent.evidence.event, eventIDs.at(-1));
  await checkWorkPages(lastEvent, lastEvent.body.snapshot.text);
  const session = await read(await find(await find('/sessions')));
  assert.deepEqual(session.body.engaged, [[epochDay * 86_400, epochDay * 86_400 + 2]]);
  assert.equal((await read(session.body.formulations[0].problem)).body.provenance, 'recorded');

  const firstAttempts = await archive.list({ path: '/submissions' });
  assert.ok(firstAttempts.nextCursor);
  const secondAttempts = await archive.list({ path: '/submissions', cursor: firstAttempts.nextCursor });
  assert.equal(secondAttempts.nextCursor, null);
  assert.equal(new Set([...firstAttempts.entries, ...secondAttempts.entries].map(({ path }) => path)).size, 20);
  const saved = await read(firstAttempts.entries[0].path);
  assert.equal(saved.body.submissionCode.text, code);
  assert.equal(saved.body.submissionCode.truncated, true);
  assert.ok(saved.chunks > 1);
  assert.equal(saved.evidence.event, 'saved-' + attemptId);
  await checkWorkPages(saved, code);
  const recordedProblem = await read(saved.body.problem);
  assert.equal(recordedProblem.body.provenance, 'recorded');
  assert.equal(recordedProblem.body.problem.prompt, 'Older wording of the public task.');
  assert.equal(Object.hasOwn(recordedProblem.body.problem, 'tests'), false);
  assert.equal((await read('/problems/python/longest-run.json')).body.provenance, 'current');
  assert.equal((await archive.read({ path: '/problems/written/longest-run.json' })).status, 'not-found');

  const written = await read(await find(await find('/written')));
  assert.equal(written.evidence.event, 'written-' + writtenId);
  assert.equal(written.body.answer, 'My exact written answer.');
  assert.equal(written.body.grade.feedback, 'Explain the invariant.');
  await checkWorkPages(written, written.body.answer);
  const current = await read(written.body.problem);
  assert.equal(current.body.provenance, 'current-only');
  assert.equal(Object.hasOwn(current.body.problem, 'answer'), false);

  const askReply = await read(await find(await find(await find('/ask'))));
  assert.equal(askReply.body.reply, 'The **exact** answer.\n\n```python\ndel a[b]\n```');
  assert.equal(askReply.body.question, 'Can you explain del a[b]?');
  assert.equal(askReply.evidence.event, 'ask-' + turnId);
  assert.doesNotMatch(JSON.stringify(askReply.body), /private-lease|private-run/);

  const foreign = createSessionArchive(other);
  await foreign.list({ path: '/' });
  const foreignSubmissions = await foreign.list({ path: '/submissions' });
  assert.equal((await archive.read({ path: foreignSubmissions.entries[0].path })).status, 'not-found');
  assert.equal((await archive.list({ path: '/submissions/../../tutorLearners' })).status, 'not-found');
});
