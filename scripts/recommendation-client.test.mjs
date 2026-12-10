import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server, chooseNextExercise, createRecommendations, practiceOptions, practiceSequence;
before(async () => {
  server = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  ({ chooseNextExercise, practiceOptions } = await server.ssrLoadModule('/src/lib/curriculum/next-exercise.ts'));
  ({ createRecommendations } = await server.ssrLoadModule('/src/lib/progress/recommendations.svelte.ts'));
  ({ practiceSequence } = await server.ssrLoadModule('/src/lib/curriculum/sequence.ts'));
});
after(async () => server?.close());

function record(questionId, passed, attemptId = questionId) {
  const latest = { questionId, passed, attemptId, recordedAt: '2026-12-03T10:00:00.000Z', passedCases: Number(passed), totalCases: 1 };
  return { solved: passed, attempts: 1, latest, best: latest };
}

test('home and submit use the latest matching recommendation and reject obsolete or solved picks', () => {
  const failed = record('tray-transfers', false);
  const progress = { 'tray-transfers': failed, 'next-ticket': record('next-ticket', true) };
  const match = { basedOnAttemptId: failed.latest.attemptId, questionId: 'next-room-layer', reason: 'List the states reachable from the current layer.' };
  for (const selected of [undefined, failed.latest]) {
    const next = chooseNextExercise(progress, match, selected);
    assert.equal(next.question.id, match.questionId);
    assert.equal(next.reason, match.reason);
    assert.equal(next.kind, 'repair');
    for (const stale of [{ ...match, basedOnAttemptId: 'old' }, { ...match, questionId: 'next-ticket' },
      { ...match, questionId: 'tray-neighbours' }]) {
      const fallback = chooseNextExercise(progress, stale, selected);
      assert.equal(fallback.question.id, 'next-room-layer');
      assert.notEqual(fallback.reason, match.reason);
    }
  }
  assert.equal(chooseNextExercise({}, null).question.id, 'next-ticket');
});

test('an all-solved account can receive a deliberate review of another exercise', () => {
  const progress = Object.fromEntries(practiceSequence.map(({ question }) => [question.id, record(question.id, true)]));
  const last = Object.values(progress).toSorted((a,b) => b.latest.attemptId.localeCompare(a.latest.attemptId))[0].latest;
  const target = practiceOptions(progress, last)[1].question.id;
  const review = { basedOnAttemptId: last.attemptId, questionId: target, reason: 'Revisit this boundary.' };
  assert.equal(chooseNextExercise(progress, review).question.id, target);
  assert.notEqual(chooseNextExercise(progress, { ...review, questionId: last.questionId }, last).question.id, last.questionId);
});

test('a text reflection can guide the home choice even before the first coding submission', () => {
  const match = {
    questionId: 'longest-run', reason: 'Trace the final run.', relatedToText: true, basedOnTextVerdict: 'correct',
    basedOnAttemptId: 'text-receipt', basedOnTextAt: '2026-12-03T12:00:00.000Z'
  };
  const previous = record('tray-transfers', false);
  const progress = { 'tray-transfers': previous };
  assert.equal(chooseNextExercise({}, match).question.id, match.questionId);
  assert.equal(chooseNextExercise(progress, match).question.id, match.questionId);
  assert.equal(chooseNextExercise({}, { ...match, questionId: 'fewest-corridors' }).question.id, 'next-ticket');
  assert.notEqual(chooseNextExercise(progress, match, previous.latest).question.id, match.questionId);
  assert.notEqual(chooseNextExercise(progress, { ...match, basedOnTextAt:'2026-12-02T10:00:00.000Z' }).question.id, match.questionId);
});

test('a lower text recommendation after a stronger coding pass requires an incorrect or partial linked result', () => {
  const match = { questionId:'longest-run', reason:'Trace the final run.', basedOnAttemptId:'text-receipt', basedOnTextAt:'2026-12-03T12:00:00.000Z' };
  const progress = { 'cut-and-deal': record('cut-and-deal', true) };
  for (const status of [match, { ...match, basedOnTextVerdict:'correct', relatedToText:true },
    { ...match, basedOnTextVerdict:'incorrect', relatedToText:false }]) {
    const next = chooseNextExercise(progress, status);
    assert.equal(next.question.id, 'rail-switch-log');
  }
  for (const verdict of ['incorrect', 'partial']) {
    const next = chooseNextExercise(progress, { ...match, basedOnTextVerdict:verdict, relatedToText:true });
    assert.equal(next.question.id, match.questionId);
    assert.equal(next.reason, match.reason);
  }
});

test('guest sessions make no requests and stale account replies cannot replace the active response', async (t) => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', (_url, options) => new Promise((resolve) => requests.push({ options, resolve })));
  const store = createRecommendations();
  store.setAccount(null);
  assert.equal(requests.length, 0);
  store.setAccount('first');
  store.setAccount('second');
  const [first, second] = requests;
  assert.equal(first.options.signal.aborted, true);
  assert.equal(second.options.headers['x-bio-progress-account'], 'second');
  const answer = { basedOnAttemptId: 'v2', questionId: 'next-ticket', reason: 'Read one value.' };
  second.resolve(Response.json({ pending: false, recommendation: answer }));
  await new Promise((r) => setImmediate(r));
  first.resolve(Response.json({ pending: false, recommendation: { ...answer, reason:'private old answer' } }));
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(store.current, answer);
  store.setAccount(null);
  assert.equal(store.current, null);
});

test('polls a pending recommendation and publishes the result for the acknowledged attempt', async (t) => {
  const queue = [];
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(globalThis, 'fetch', () => new Promise((resolve) => queue.push(resolve)));
  const priorDocument = globalThis.document;
  globalThis.document = { visibilityState: 'visible' };
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  const store = createRecommendations();
  try {
    store.setAccount('signed-in');
    queue.shift()(Response.json({ recommendation: null, pending: false }));
    await settle();
    store.refresh('accepted');
    queue.shift()(Response.json({ recommendation: { basedOnAttemptId:'earlier', questionId:'next-ticket', reason:'Read one value.' }, pending:true }));
    await settle();
    assert.equal(store.current,null);
    t.mock.timers.tick(901);
    assert.equal(queue.length, 1);
    const result = { basedOnAttemptId: 'accepted', questionId:'two-baskets', reason:'Read two inputs together.' };
    queue.shift()(Response.json({ recommendation: result, pending: false }));
    await settle();
    assert.deepEqual(store.current, result);
    t.mock.timers.tick(10_000);
    assert.equal(queue.length, 0);
  } finally {
    store.setAccount(null);
    if (priorDocument === undefined) delete globalThis.document;
    else globalThis.document = priorDocument;
  }
});
