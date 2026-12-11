import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';

// Run against a local Firestore emulator with FIRESTORE_EMULATOR_HOST=127.0.0.1:8080.
const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('Firestore keeps Ask threads private, resumable, and safe to retry', {
  skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a local emulator.',
  timeout: 60_000
}, async (t) => {
  assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  process.env.GCP_PROJECT_ID = 'demo-bio-threads';
  process.env.FIRESTORE_DATABASE_ID = 'tutor';
  const vite = await createServer({
    mode: 'test', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }
  });
  t.after(() => vite.close());
  const store = await vite.ssrLoadModule('/src/lib/server/ask-store.ts');
  const { getFirestore, learnerDocument } = await vite.ssrLoadModule('/src/lib/server/firestore.ts');
  const db = getFirestore();
  const account = 'qa-' + randomUUID();
  const other = 'qa-' + randomUUID();
  const scope = 'exercise/longest-run';
  const empty = await store.readThreadView(account, scope);
  const thread = empty.activeId;
  assert.deepEqual(empty.threads, []);
  assert.deepEqual(empty.turns, []);
  assert.equal((await store.readThreadView(account, scope)).activeId, thread);
  const noChange = await store.changeThread(account, scope, 'new', randomUUID());
  assert.equal(noChange.activeId, thread);

  const firstId = randomUUID();
  const original = { questionId: 'longest-run', action: 'ask', text: 'Why did my test fail?', code: 'print(3)',
    runOutput: 'Example 1: error\nTraceback (most recent call last):\n  File "solution.py", line 1\nTypeError: sample diagnostic' };
  const reserve = () => store.beginAskTurn(account, scope, thread, firstId, original, 'Example 1');
  const competing = await Promise.all([reserve(), reserve()]);
  assert.deepEqual(competing.map((result) => result.kind).sort(), ['busy', 'claimed']);
  const reservation = competing.find((result) => result.kind === 'claimed');
  const pending = competing.find((result) => result.kind === 'busy');
  assert.equal(pending.lease, reservation.lease);
  assert.equal((await store.beginAskTurn(account, scope, thread, randomUUID(), original)).lease, undefined);
  assert.deepEqual(await store.readAskStream(account, scope, thread, firstId), { kind: 'pending', runId: null });
  assert.equal(await store.readAskStream(other, scope, thread, firstId), null);
  assert.equal(await store.readAskClaim(other, scope, thread, firstId, reservation.lease), null);
  assert.equal(await store.attachAskRun(account, scope, thread, firstId, reservation.lease, 'wrun_a'), true);
  assert.equal(await store.attachAskRun(account, scope, thread, firstId, reservation.lease, 'wrun_a'), true);
  assert.equal(await store.attachAskRun(account, scope, thread, firstId, reservation.lease, 'wrun_b'), false);
  assert.deepEqual(await store.readAskStream(account, scope, thread, firstId), { kind: 'pending', runId: 'wrun_a' });
  const publicPending = (await store.readThreadView(account, scope)).turns[0];
  assert.equal(Object.hasOwn(publicPending, 'runId'), false);
  assert.equal(Object.hasOwn(publicPending, 'lease'), false);
  await store.failAskTurn(account, scope, thread, firstId, reservation.lease);
  assert.deepEqual(await store.readAskStream(account, scope, thread, firstId), { kind: 'failed' });
  assert.equal((await store.readThreadView(account, scope)).turns[0].status, 'failed');
  const retry = await store.beginAskTurn(account, scope, thread, firstId, { ...original, code: 'print(9)', runOutput: 'Newer run' });
  assert.equal(retry.kind, 'claimed');
  const claim = await store.readAskClaim(account, scope, thread, firstId, retry.lease);
  assert.equal(claim.request.code, original.code);
  assert.equal(claim.request.runOutput, original.runOutput);
  assert.equal(await store.readAskClaim(account, scope, thread, firstId, reservation.lease), null);
  assert.equal(await store.attachAskRun(account, scope, thread, firstId, reservation.lease, 'wrun_a'), false);
  assert.deepEqual(await store.readAskStream(account, scope, thread, firstId), { kind: 'pending', runId: null });
  assert.equal(await store.completeAskTurn(account, scope, thread, firstId, reservation.lease, 'Obsolete reply'), false);
  const reply = 'Which input gives a different result?';
  const reasoning = ['**Small examples**\nCompare one input at a time.'];
  assert.equal(await store.completeAskTurn(account, scope, thread, firstId, retry.lease, reply, reasoning), true);
  assert.deepEqual(await reserve(), { kind: 'answered', reply, reasoning });
  assert.deepEqual(await store.readAskStream(account, scope, thread, firstId), { kind: 'answered', reply, reasoning });

  const secondId = randomUUID();
  const second = await store.beginAskTurn(account, scope, thread, secondId, {
    questionId: 'longest-run', action: 'ask', text: 'What about this version?', code: 'print(4)'
  });
  assert.equal(second.kind, 'claimed');
  const grounded = await store.readAskClaim(account, scope, thread, secondId, second.lease);
  assert.equal(grounded.request.code, 'print(4)');
  assert.deepEqual(grounded.request.history[0].context.attachedRun, { label: 'Example 1', code: original.code, output: original.runOutput });
  assert.ok(grounded.request.history.some((message) => message.text.includes(reply)));
  assert.equal(grounded.request.history.some((message) => message.text.includes('Small examples')), false);
  assert.equal(grounded.previousWork.code, original.code);
  await store.completeAskTurn(account, scope, thread, secondId, second.lease, 'Which case did you run?');

  const saved = await store.readThreadView(account, scope);
  assert.equal(saved.threads.length, 1);
  assert.equal(saved.threads[0].turnCount, 2);
  assert.deepEqual(saved.turns.map((turn) => turn.id), [firstId, secondId]);
  assert.deepEqual(saved.turns.map((turn) => turn.status), ['answered', 'answered']);
  assert.equal(saved.turns[0].caseLabel, 'Example 1');
  assert.equal(saved.turns[0].request.code, original.code);
  assert.deepEqual(saved.turns[0].reasoning, reasoning);
  assert.equal(Object.hasOwn(saved.turns[0], 'runId'), false);

  const newer = randomUUID();
  const changed = await store.changeThread(account, scope, 'new', newer);
  assert.equal(changed.activeId, newer);
  assert.deepEqual(changed.turns, []);
  assert.deepEqual(changed.threads.map((summary) => summary.id), [thread]);
  assert.equal((await store.changeThread(account, scope, 'new', randomUUID())).activeId, newer);
  assert.equal((await store.readThreadView(account, scope, { threadId: thread })).turns.length, 2);
  assert.equal((await store.readThreadView(account, scope)).activeId, newer);
  const restored = await store.changeThread(account, scope, 'select', thread);
  assert.deepEqual(restored.turns.map((turn) => turn.id), [firstId, secondId]);
  assert.deepEqual((await store.readThreadView(other, scope)).turns, []);
  await assert.rejects(store.readThreadView(other, scope, { threadId: newer }), { status: 404 });
  assert.deepEqual((await store.readThreadView(account, 'general')).turns, []);
  assert.deepEqual((await store.readThreadView(account, 'written/foundation-run-trace')).turns, []);

  const warningId = randomUUID();
  const warning = await store.beginAskTurn(account, scope, thread, warningId, { ...original, text: 'First comment' });
  assert.equal((await store.readAskClaim(account, scope, thread, warningId, warning.lease)).warned, false);
  assert.equal(await store.completeAskTurn(account, scope, thread, warningId, warning.lease, 'Keep it respectful.', undefined, 'warning'), true);
  assert.equal((await store.readThreadView(account, scope)).closed, undefined);
  const closureId = randomUUID();
  const request = { ...original, text: 'Second comment' };
  const closure = await store.beginAskTurn(account, scope, thread, closureId, request);
  const afterWarning = await store.readAskClaim(account, scope, thread, closureId, closure.lease);
  assert.equal(afterWarning.warned, true);
  assert.equal(afterWarning.previousWork.code, 'print(4)');
  assert.equal(await store.completeAskTurn(account, scope, thread, closureId, closure.lease, 'Conversation ended.', undefined, 'closed'), true);
  const closedThread = await store.readThreadView(account, scope);
  assert.equal(closedThread.closed, true);
  assert.deepEqual(closedThread.turns.slice(-2).map((turn) => turn.notice), ['warning', 'closed']);
  assert.deepEqual(await store.readAskStream(account, scope, thread, closureId),
    { kind: 'answered', reply: 'Conversation ended.', notice: 'closed' });
  assert.equal((await store.beginAskTurn(account, scope, thread, closureId, request)).notice, 'closed');
  await assert.rejects(store.beginAskTurn(account, scope, thread, randomUUID(), original), { status: 409, code: 'conversation-closed' });
  assert.equal((await store.changeThread(account, scope, 'select', newer)).closed, undefined);
  const fresh = await store.beginAskTurn(account, scope, newer, randomUUID(), original);
  assert.equal(fresh.kind, 'claimed');

  // Seed enough history to cross both page boundaries, including timestamp ties.
  const general = learnerDocument(db, account).collection('askScopes').doc(Buffer.from('general').toString('base64url'));
  const threads = Array.from({ length: 27 }, () => randomUUID());
  const batch = db.batch();
  batch.set(general, { activeId: threads[0] });
  for (const [index, id] of threads.entries()) {
    batch.set(general.collection('threads').doc(id), {
      id, title: 'Conversation ' + index, turnCount: index === 0 ? 35 : 1, updatedAt: 1_000
    });
  }
  const turns = general.collection('threads').doc(threads[0]).collection('turns');
  for (let sequence = 1; sequence <= 35; sequence++) {
    const id = randomUUID();
    batch.set(turns.doc(id), {
      id, sequence, request: { action: 'ask', text: 'Question ' + sequence, page: 'practice' },
      reply: 'Answer ' + sequence, status: 'answered', createdAt: sequence, lease: null, leaseUntil: 0
    });
  }
  await batch.commit();
  const latest = await store.readThreadView(account, 'general');
  const earlier = await store.readThreadView(account, 'general', {
    threadId: latest.threadId, beforeTurn: latest.beforeTurn, beforeThread: latest.beforeThread
  });
  assert.equal(latest.turns.length, 32);
  assert.equal(latest.threads.length, 24);
  assert.equal(earlier.beforeThread, null);
  assert.equal(earlier.beforeTurn, null);
  assert.deepEqual([...earlier.turns, ...latest.turns].map((turn) => turn.sequence),
    Array.from({ length: 35 }, (_, index) => index + 1));
  assert.deepEqual([...latest.threads, ...earlier.threads].map((item) => item.id).sort(), threads.sort());
});
