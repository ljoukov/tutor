import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server, resumeDraft, chooseNextExercise, choosePracticeRecommendations, createRecommendations, practiceOptions, practiceSequence, rankPracticeAlternatives;
let addAttempt, codingDifficulty;
before(async () => {
  server = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  ({ resumeDraft, chooseNextExercise, choosePracticeRecommendations, practiceOptions, rankPracticeAlternatives } = await server.ssrLoadModule('/src/lib/curriculum/next-exercise.ts'));
  ({ createRecommendations } = await server.ssrLoadModule('/src/lib/progress/recommendations.svelte.ts'));
  ({ practiceSequence } = await server.ssrLoadModule('/src/lib/curriculum/sequence.ts'));
  ({ addAttempt } = await server.ssrLoadModule('/src/lib/progress/model.ts'));
  ({ codingDifficulty } = await server.ssrLoadModule('/src/lib/curriculum/difficulty.ts'));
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
  assert.deepEqual(choosePracticeRecommendations(progress, review).map(({ question }) => question.id), [target]);
  assert.notEqual(chooseNextExercise(progress, { ...review, questionId: last.questionId }, last).question.id, last.questionId);
});

test('Practice opens with three eligible choices across different topics before any recommendation arrives', () => {
  const choices = choosePracticeRecommendations({}, null);
  assert.deepEqual(choices.map(({ question }) => question.id), ['next-ticket', 'packing-trays', 'counter-wheels']);
  assert.deepEqual(choices.map(({ skillId }) => skillId), ['scan-input', 'integer-rules', 'digits-and-symbols']);
  for (const { href, kind } of choices) {
    assert.equal(kind, 'check');
    assert.equal(new URL(href, 'https://bio.example.test').searchParams.get('mode'), 'check');
  }
});

test('Practice continues offering alternatives as the learner advances through the course', () => {
  const progress = {};
  const start = Date.parse('2026-12-03T10:00:00.000Z');
  for (let i = 0; i < 95; i++) {
    const now = new Date(start + i * 3_600_000);
    const choices = choosePracticeRecommendations(progress, null, now);
    assert.equal(choices.length, 3, `choices after ${i} first solves`);
    const ids = choices.map(({ question }) => question.id);
    assert.equal(new Set(ids).size, choices.length);
    assert.equal(ids[0], chooseNextExercise(progress, null, undefined, now).question.id);
    assert.ok(ids.slice(1).every((id) => !progress[id]?.solved));
    if (choices[0].introductory) assert.ok(ids.every((id) => codingDifficulty(id) !== 'Hard'));

    const { question, kind } = choices[0];
    const attempt = { ...record(question.id, true, 'attempt-' + i).latest, recordedAt: now.toISOString(),
      ...(kind === 'check' || kind === 'transfer' ? { assessment: { mode: kind, assistance: 'none' } } : {}) };
    progress[question.id] = addAttempt(progress[question.id], attempt);
  }
});

test('Practice keeps the current model order and fills invalid or missing picks with eligible choices', () => {
  const failed = record('tray-transfers', false);
  const progress = { 'tray-transfers': failed, 'next-ticket': record('next-ticket', true) };
  const now = new Date('2026-12-03T13:30:00Z');
  const recommendation = {
    basedOnAttemptId: failed.latest.attemptId,
    questionId: 'shortest-checkout',
    picks: ['shortest-checkout', 'open-neighbours', 'counter-queue'],
    reason: 'Choose a next action using the current state.'
  };
  const ranked = choosePracticeRecommendations(progress, recommendation, now);
  assert.deepEqual(ranked.map(({ question }) => question.id), recommendation.picks);
  assert.deepEqual(ranked[0], chooseNextExercise(progress, recommendation, undefined, now));

  const options = practiceOptions(progress, undefined, now).map(({ question }) => question.id);
  const invalid = { ...recommendation, picks: ['shortest-checkout', 'next-ticket', 'unlisted', 'shortest-checkout', 'tray-neighbours'] };
  const filled = choosePracticeRecommendations(progress, invalid, now);
  assert.equal(filled[0].question.id, recommendation.questionId);
  assert.equal(filled.length, 3);
  assert.equal(new Set(filled.map(({ skillId }) => skillId)).size, 3);
  assert.ok(filled.every(({ question }) => options.includes(question.id) && !progress[question.id]?.solved));
  assert.equal(new Set(filled.map(({ question }) => question.id)).size, 3);

  const stale = { ...recommendation, basedOnAttemptId: 'previous-attempt' };
  assert.deepEqual(choosePracticeRecommendations(progress, stale, now), choosePracticeRecommendations(progress, null, now));
});

test('unranked alternatives favor breadth without replacing explicit model choices', () => {
  const repeated = { skillId: 'scan-input' };
  const arithmetic = { skillId: 'integer-rules' };
  const anotherArithmetic = { skillId: 'integer-rules' };
  const digits = { skillId: 'digits-and-symbols' };
  const eligible = [repeated, arithmetic, anotherArithmetic, digits];
  assert.deepEqual(rankPracticeAlternatives('scan-input', eligible), [arithmetic, digits]);
  assert.deepEqual(rankPracticeAlternatives('scan-input', eligible, [anotherArithmetic]), [anotherArithmetic, digits]);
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

test('the Practice alternatives obey the same linked-text eligibility rules as the main choice', () => {
  const progress = { 'cut-and-deal': record('cut-and-deal', true) };
  const now = new Date('2026-12-03T13:30:00Z');
  const base = {
    questionId: 'longest-run', picks: ['longest-run', 'packing-trays', 'rail-switch-log'],
    reason: 'Trace the final run.', basedOnAttemptId: 'text-receipt', basedOnTextAt: '2026-12-03T12:00:00.000Z',
    relatedToText: true, relatedPicks: ['longest-run', 'packing-trays']
  };
  const supported = choosePracticeRecommendations(progress, { ...base, basedOnTextVerdict: 'incorrect' }, now);
  assert.deepEqual(supported.map(({ question }) => question.id), base.picks);
  assert.equal(new URL(supported[1].href, 'https://bio.example.test').searchParams.get('mode'), 'check');
  for (const recommendation of [{ ...base, basedOnTextVerdict: 'correct' },
    { ...base, basedOnTextVerdict: 'partial', relatedToText: false, relatedPicks: [] }]) {
    const choices = choosePracticeRecommendations(progress, recommendation, now);
    assert.equal(choices.length, 3);
    assert.equal(choices[0].question.id, 'rail-switch-log');
    assert.ok(choices.every(({ question }) => !base.relatedPicks.includes(question.id)));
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
  const answer = { basedOnAttemptId: 'v2', questionId: 'next-ticket', picks: ['next-ticket', 'packing-trays', 'counter-wheels'], reason: 'Read one value.' };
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
    const result = { basedOnAttemptId: 'accepted', questionId:'two-baskets', picks:['two-baskets', 'packing-trays'], reason:'Read two inputs together.' };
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


test('the most recent edit resumes in the correct editor until a newer submission supersedes it', () => {
  const now = new Date('2026-12-03T11:00:00.000Z');
  const draft = { questionId: 'counter-queue', assessment: 'check', updatedAt: now.getTime() - 1000 };
  assert.equal(resumeDraft({}, draft, now).href, '/practice/counter-queue?mode=check');
  assert.equal(resumeDraft({}, { ...draft, assessment: null }, now).href, '/practice/counter-queue');
  assert.equal(resumeDraft({ 'counter-queue': record('counter-queue', true) }, draft, now), undefined);
  assert.equal(resumeDraft({}, draft, now, now.toISOString()), undefined);
  const blocked = record('counter-queue', false);
  assert.equal(resumeDraft({ 'counter-queue': blocked }, { ...draft, updatedAt: Date.parse(blocked.latest.recordedAt) - 10 }, now), undefined);
  assert.equal(resumeDraft({}, { ...draft, updatedAt: now.getTime() - 8 * 86400000 }, now), undefined);
  assert.equal(resumeDraft({}, { ...draft, questionId: 'unknown' }, now), undefined);
});

test('a recommendation from another curriculum cannot change the Round One choice', () => {
  const earlier = record('next-ticket', true);
  const progress = { 'next-ticket': earlier };
  const base = choosePracticeRecommendations(progress, null);
  const alternative = { questionId: base[1].question.id, basedOnAttemptId: earlier.latest.attemptId, reason: 'Old suggestion.' };
  assert.equal(chooseNextExercise(progress, alternative).question.id, alternative.questionId);
  assert.equal(chooseNextExercise(progress, { ...alternative, curriculumVersion: 'other' }).question.id, base[0].question.id);
});
