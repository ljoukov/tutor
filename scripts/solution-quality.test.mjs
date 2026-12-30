import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer, loadEnv } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('Quality Gems follow the four dimensions, including mixed assessments', async (t) => {
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  t.after(() => vite.close());
  const { qualityScore } = await vite.ssrLoadModule('/src/lib/supervisor/quality-score.ts');
  const { levels } = await vite.ssrLoadModule('/src/lib/supervisor/code-quality.ts');
  const points = { clear: 3, refine: 2, concern: 1 };
  for (const naming of levels) for (const readability of levels) for (const logic of levels) for (const efficiency of levels) {
    const review = { naming, readability, logic, efficiency, note: 'concern' };
    assert.equal(qualityScore(review), Math.min(points[naming], points[readability], points[logic], points[efficiency]));
  }
});

test('Quality Gems use saved passing code and credit each problem at its highest score', {
  skip: !emulator && 'Requires a loopback Firestore emulator.'
}, async (t) => {
  assert.match(emulator, /^(127\.0\.0\.1|localhost):\d+$/);
  Object.assign(process.env, { GCP_PROJECT_ID: 'demo-bio-solution-quality', FIRESTORE_DATABASE_ID: 'tutor' });
  if (process.env.BIO_LIVE_QUALITY === '1') {
    const local = loadEnv('tutor-live', process.cwd(), 'LLM_AUTH_');
    for (const name of ['LLM_AUTH_URL', 'LLM_AUTH_API_KEY']) process.env[name] ??= local[name];
  }
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false } });
  t.after(() => vite.close());
  const { writeAttempt, readProgress } = await vite.ssrLoadModule('/src/lib/server/progress-store.ts');
  const { rateSolution, readSolutionQuality, fillCodeQuality } = await vite.ssrLoadModule('/src/lib/server/solution-quality.ts');
  const { supervisorCodeQuality } = await vite.ssrLoadModule('/src/lib/server/supervisor-code-quality.ts');
  const { GET } = await vite.ssrLoadModule('/src/routes/api/quality/+server.ts');
  const account = randomUUID();
  const questionId = 'next-ticket';
  const firstCode = 'tickets = [int(input())]\nfor n in tickets:\n    print(n + 1)';
  const improvedCode = 'ticket = int(input())\nprint(ticket + 1)';
  async function submit(text, options = {}) {
    const attemptId = randomUUID();
    const passed = options.passed ?? true;
    await writeAttempt(account, { attemptId, questionId, passed, passedCases: passed ? 6 : 2, totalCases: 6,
      recordedAt: new Date().toISOString() }, { text, ...(options.truncated && { truncated: true }) });
    return attemptId;
  }
  const first = await submit(firstCode);
  const duplicate = await submit(firstCode);
  assert.deepEqual(await readSolutionQuality(account, first), { status: 'pending' });
  const release = Promise.withResolvers();
  const started = Promise.withResolvers();
  function mockGrade(readability, expectedCode, wait) {
    return async ({ input, instructions, model, thinkingLevel, schema }) => {
      if (wait) { started.resolve(); await release.promise; }
      assert.equal(model, 'experimental-chatgpt-gpt-6.3-astra');
      assert.equal(thinkingLevel, 'low');
      assert.deepEqual(Object.keys(schema.shape), ['naming', 'readability', 'logic', 'efficiency', 'note']);
      assert.equal(JSON.parse(input).code, expectedCode);
      assert.match(JSON.parse(input).problem.title, /ticket/iu);
      assert.match(instructions, /competitive-programming/u);
      assert.match(instructions, /Short contest names/);
      // A conflicting model-supplied score can never influence the award.
      return { value: { gems: 1, naming: 'clear', readability, logic: 'clear', efficiency: 'clear',
        note: readability === 'refine' ? 'Remove the single-item list and loop.' : 'Single update for the next ticket.' } };
    };
  }
  const rating = rateSolution(account, first, false, mockGrade('refine', firstCode, true));
  try {
    await started.promise;
    assert.equal(await rateSolution(account, duplicate, false, () => assert.fail('Duplicate fingerprint should wait.')), 'busy');
    await fillCodeQuality(account, () => assert.fail('History should wait for an active grade.'));
  } finally { release.resolve(); }
  await rating;
  assert.deepEqual(await readSolutionQuality(account, first), { status: 'rated', gems: 2, earned: 2 });
  assert.deepEqual(await readSolutionQuality(account, duplicate), { status: 'rated', gems: 2 });
  assert.equal(await rateSolution(account, duplicate, false, () => assert.fail('Duplicate code should reuse its grade.')), 'done');
  const better = await submit(improvedCode);
  await rateSolution(account, better, false, mockGrade('clear', improvedCode));
  const failed = await submit('print(0)', { passed: false });
  const truncated = await submit('partial code', { truncated: true });
  for (const id of [failed, truncated]) {
    await rateSolution(account, id, false, () => assert.fail('This submission should never be rated.'));
    assert.deepEqual(await readSolutionQuality(account, id), { status: 'unavailable' });
  }
  assert.deepEqual((await readProgress(account))[questionId].bestQuality, { gems: 3, attemptId: better });
  const history = await supervisorCodeQuality(account, readProgress(account));
  assert.equal(history.length, 1);
  assert.equal(history[0].attemptId, first);
  assert.equal(history[0].review.naming, 'clear');
  assert.equal(history[0].review.readability, 'refine');
  async function request(viewer, header = viewer) {
    const url = new URL('https://bio.example.test/api/quality?attempt=' + better);
    return GET({ url, locals: { user: { id: viewer } },
      request: new Request(url, { headers: { 'x-bio-progress-account': header } }) });
  }
  assert.deepEqual(await (await request(account)).json(), { status: 'rated', gems: 3, earned: 1 });
  const other = randomUUID();
  assert.deepEqual(await (await request(other)).json(), { status: 'pending' });
  assert.equal((await request(other, account)).status, 409);

  if (process.env.BIO_LIVE_QUALITY === '1') {
    await t.test('the live grader distinguishes a simple entry from unnecessary state', async () => {
      const simple = await submit('print(int(input()) + 1)');
      const complex = await submit('visited = int(input())\na = [visited]\nb = []\nfor x in a:\n    b.append(x + 1)\nfor x in b:\n    print(x)');
      await Promise.all([rateSolution(account, simple, true), rateSolution(account, complex, true)]);
      const scores = await Promise.all([readSolutionQuality(account, simple), readSolutionQuality(account, complex)]);
      assert.equal(scores[0].status, 'rated');
      assert.equal(scores[0].gems, 3);
      assert.equal(scores[1].status, 'rated');
      assert.ok(scores[1].gems < scores[0].gems, JSON.stringify(scores));
      t.diagnostic('Live quality grades: ' + scores.map((row) => row.gems).join(', '));
    });
  }
});

test('history and award jobs converge on one review without changing legacy scores', {
  skip: !emulator && 'Requires a loopback Firestore emulator.'
}, async (t) => {
  assert.match(emulator, /^(127\.0\.0\.1|localhost):\d+$/);
  Object.assign(process.env, { GCP_PROJECT_ID: 'demo-bio-solution-quality', FIRESTORE_DATABASE_ID: 'tutor' });
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  t.after(() => vite.close());
  const load = (name) => vite.ssrLoadModule('/src/lib/server/' + name + '.ts');
  const { writeAttempt } = await load('progress-store');
  const { getFirestore, learnerDocument } = await load('firestore');
  const { rateSolution, fillCodeQuality, readSolutionQuality, solutionFingerprint } = await load('solution-quality');
  const clear = { naming:'clear', readability:'clear', logic:'clear', efficiency:'clear', note:'One direct update.' };
  const concern = { ...clear, logic:'concern', note:'Missing update.' };
  const historyResponse = { value:{ reviews:[{ ...concern, key:'S0' }] } };
  const unused = () => assert.fail('The same solution should not need another model request.');
  async function setup() {
    const uid = randomUUID();
    const attemptId = randomUUID();
    const code = 'print(int(input()) + 1)';
    const attempt = { attemptId, questionId:'next-ticket', recordedAt:new Date().toISOString(),
      passed:true, passedCases:5, totalCases:5 };
    await writeAttempt(uid, attempt, { text:code });
    const learner = learnerDocument(getFirestore(), uid);
    return { uid, attemptId, entry:learner.collection('codeQuality').doc(attemptId),
      question:learner.collection('questions').doc(attempt.questionId),
      review:learner.collection('solutionQualityReviews').doc(solutionFingerprint(attempt, code)) };
  }
  const older = await setup();
  await older.review.set({ gems:2, review:clear });
  await fillCodeQuality(older.uid, unused);
  assert.deepEqual((await older.entry.get()).get('review'), clear);
  assert.equal(await rateSolution(older.uid, older.attemptId, false, unused), 'done');
  assert.deepEqual(await readSolutionQuality(older.uid, older.attemptId), { status:'rated', gems:2 });
  assert.equal((await older.question.get()).get('bestQuality'), undefined);

  const reviewed = await setup();
  await fillCodeQuality(reviewed.uid, () => historyResponse);
  assert.equal((await reviewed.question.get()).get('bestQuality'), undefined);
  await rateSolution(reviewed.uid, reviewed.attemptId, false, unused);
  assert.deepEqual(await readSolutionQuality(reviewed.uid, reviewed.attemptId), { status:'rated', gems:1, earned:1 });
  assert.deepEqual((await reviewed.review.get()).get('review'), concern);

  const overlapping = await setup();
  await fillCodeQuality(overlapping.uid, async () => {
    await rateSolution(overlapping.uid, overlapping.attemptId, false, () => ({ value:clear }));
    return historyResponse;
  });
  assert.deepEqual((await overlapping.entry.get()).get('review'), clear);
  assert.deepEqual(await readSolutionQuality(overlapping.uid, overlapping.attemptId), { status:'rated', gems:3, earned:3 });

  const store = await load('recommendation-store');
  async function queued() {
    const work = await setup();
    const { uid, attemptId } = work;
    const key = store.recommendationJobKey(uid);
    const job = store.analysisJobDocument(getFirestore(), key, attemptId);
    const recommendation = { source:'fallback', picks:[], focus:'', reason:'', rationale:'', questionId:null,
      basedOnAttemptId:attemptId, updatedAt:new Date().toISOString() };
    const claim = await store.claimRecommendationWork(key, attemptId);
    return { ...work, key, job,
      complete: () => store.saveRecommendationResult(key, attemptId, claim.lease, recommendation),
      finish: outcome => store.finishQualityReview(key, attemptId, outcome),
      due: () => store.dueRecommendationJobs(key),
      expire: () => job.update({ qualityUntil: Date.now() - 1, recoverAfter: Date.now() - 1 }),
      claim: () => store.claimDispatch(key, attemptId) };
  }

  await t.test('an expired grade gets one isolated recovery after the recommendation completes', async () => {
    const work = await queued();
    const { uid, attemptId, key, job } = work;
    await work.complete();
    const saved = await job.get();
    assert.equal(saved.get('recoverAfter'), saved.get('qualityUntil'));
    assert.ok(saved.get('recoverAfter') > Date.now());
    assert.equal(await work.claim(), null, 'the original workflow still has time to finish');
    await work.expire();
    assert.deepEqual(await work.due(), [attemptId]);
    const claims = (await Promise.all([work.claim(), work.claim()])).filter(Boolean);
    assert.equal(claims.length, 1);
    assert.equal(claims[0].qualityOnly, true);
    await store.finishDispatch(key, attemptId, claims[0].lease, false);
    await work.expire();
    const retry = await work.claim();
    assert.equal(retry.dispatchId, claims[0].dispatchId, 'an ambiguous admission retains its hook');
    await store.finishDispatch(key, attemptId, retry.lease, true);
    assert.deepEqual(await work.due(), []);
    assert.equal(await store.claimRecommendationWork(key, attemptId), 'finished');
    await work.review.set({ lease:'lost-worker', until:Date.now() + 90_000 });
    assert.equal(await rateSolution(uid, attemptId, 'recovery', unused), 'busy');
    await work.review.update({ until:Date.now() - 1 });
    await rateSolution(uid, attemptId, 'recovery', () => ({ value:clear }));
    await work.finish('complete');
    assert.equal(await rateSolution(uid, attemptId, 'recovery', unused), 'done');
    assert.deepEqual(await readSolutionQuality(uid, attemptId), { status:'rated', gems:3, earned:3 });
    assert.deepEqual((await job.get()).get('recommendation'), saved.get('recommendation'));
    assert.equal(await work.claim(), null);
  });

  await t.test('a terminal failure schedules one delayed grade, bounded across identical code and redelivery', async () => {
    const work = await queued();
    const { uid, attemptId, key, job } = work;
    let calls = 0;
    const outage = () => { calls++; throw new Error('Simulated provider outage'); };
    assert.equal(await rateSolution(uid, attemptId, true, outage), 'retry-later');
    await work.finish('retry-later');
    await work.complete();
    assert.deepEqual(await work.due(), []);
    assert.ok((await job.get()).get('recoverAfter') > Date.now());
    await work.expire();
    const dispatch = await work.claim();
    assert.equal(dispatch.qualityOnly, true);
    assert.equal(await rateSolution(uid, attemptId, 'recovery', outage), 'unavailable');
    await work.finish('incomplete');
    await store.finishDispatch(key, attemptId, dispatch.lease, true);
    assert.equal((await job.get()).get('qualityPending'), false, 'a late acknowledgement cannot reopen the job');
    assert.deepEqual(await work.due(), []);
    const duplicate = { ...(await job.get()).get('attempt'), attemptId:randomUUID() };
    await writeAttempt(uid, duplicate, { text:'print(int(input()) + 1)' });
    assert.equal(await rateSolution(uid, duplicate.attemptId, 'recovery', outage), 'unavailable');
    assert.equal(await rateSolution(uid, attemptId, true, outage), 'unavailable');
    assert.equal(calls, 2);
    assert.deepEqual(await readSolutionQuality(uid, attemptId), { status:'unavailable' });
  });

  await t.test('healthy quick grades never leave a recovery in either completion order', async () => {
    for (const first of [true, false]) {
      const work = await queued();
      if (first) await work.complete();
      await work.finish('complete');
      if (!first) await work.complete();
      assert.equal((await work.job.get()).get('recoverAfter'), undefined);
    }
  });

  await t.test('a delayed grade reuses a review that landed while the worker was unavailable', async () => {
    const work = await queued();
    await work.complete();
    await work.review.set({ unavailable:true });
    await work.finish('retry-later');
    await work.expire();
    assert.equal((await work.claim()).qualityOnly, true);
    await work.entry.set({ review:clear });
    await rateSolution(work.uid, work.attemptId, 'recovery', unused);
    await work.finish('complete');
    assert.deepEqual(await readSolutionQuality(work.uid, work.attemptId), { status:'rated', gems:3, earned:3 });
    assert.deepEqual(await work.due(), []);
  });
});

test('supervisor history scores only first accepts, keeps old awards and separates unavailable code from missing reviews', {
  skip: !emulator && 'Requires a loopback Firestore emulator.'
}, async (t) => {
  assert.match(emulator, /^(127\.0\.0\.1|localhost):\d+$/);
  Object.assign(process.env, { GCP_PROJECT_ID: 'demo-bio-solution-quality', FIRESTORE_DATABASE_ID: 'tutor' });
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  t.after(() => vite.close());
  const load = (name) => vite.ssrLoadModule('/src/lib/server/' + name + '.ts');
  const [{ writeAttempt, readProgress }, { fillCodeQuality, reviewSavedSolutions }, { supervisorCodeQuality },
    { getFirestore, learnerDocument }] = await Promise.all(['progress-store', 'solution-quality', 'supervisor-code-quality', 'firestore'].map(load));
  const { qualityTrend } = await vite.ssrLoadModule('/src/lib/supervisor/code-quality.ts');
  const uid = randomUUID();
  const learner = learnerDocument(getFirestore(), uid);
  const ids = ['next-ticket', 'longest-run', 'counter-queue', 'lc-394-decode-string', 'bank-bookends', 'letter-recurrence'];
  async function save(questionId, day, snapshot, passed = true) {
    const attempt = { questionId, attemptId: randomUUID(), recordedAt: new Date(Date.UTC(2026, 11, day, 23, 30)).toISOString(),
      utcOffsetMinutes: 60, passed, passedCases: passed ? 4 : 2, totalCases: 4 };
    await writeAttempt(uid, attempt, snapshot);
    return attempt.attemptId;
  }
  const first = [];
  for (const [index, id] of ids.entries()) first.push(await save(id, index + 1,
    index === 4 ? undefined : { text: 'PRIVATE_' + index, ...(index === 5 && { truncated: true }) }));
  await save(ids[0], 7, { text: 'LATER_REVISION' });
  await save('packing-trays', 8, { text: 'FAILED' }, false);
  await learner.collection('questions').doc(ids[0]).update({ bestQuality: { attemptId:first[0], gems:3 } });
  const read = () => supervisorCodeQuality(uid, readProgress(uid, { repairLegacy:false }));
  const before = await read();
  assert.equal(before.length, 6);
  assert.equal(before.at(-1).previousScore, 3);
  const grade = { naming:'clear', readability:'clear', logic:'clear', efficiency:'clear', note:'Direct state update.' };
  const historical = { kind:'python', id:'display-reading', input:'A signed decimal reading.' };
  await reviewSavedSolutions([{ problem:historical, code:'print(int(input()))' }], ({ input, instructions }) => {
    const [row] = JSON.parse(input);
    assert.deepEqual(row.problem, historical);
    assert.match(row.currentInput, /Zero and positive readings have no sign/);
    assert.match(instructions, /permitted by BOTH input descriptions/);
    return { value:{ reviews:[{ key:row.key, ...grade }] } };
  });
  const invalid = () => ({ value: { reviews: [{ key:'S1', ...grade }, { key:'S1', ...grade }] } });
  await assert.rejects(reviewSavedSolutions([{code:'x'}, {code:'y'}], invalid), /Incomplete/);
  await assert.rejects(fillCodeQuality(uid, invalid), /unavailable/);
  let calls = 0;
  await fillCodeQuality(uid, async ({ model, thinkingLevel, instructions, input }) => {
    calls++;
    assert.equal(model, 'experimental-chatgpt-gpt-6.3-astra');
    assert.equal(thinkingLevel, 'medium');
    assert.match(instructions, /Short contest names/);
    assert.doesNotMatch(input, /LATER_REVISION|FAILED|PRIVATE_5/);
    assert.ok(!input.includes(uid));
    const rows = JSON.parse(input);
    assert.equal(rows.length, 4);
    return { value:{ reviews:rows.map(({ key }, index) => ({ ...grade, key, naming:index < 2 ? 'clear' : 'refine' })).reverse() } };
  });
  assert.equal(calls, 1);
  await fillCodeQuality(uid, () => assert.fail('Repeated runs must reuse the stored assessments.'));
  const rows = await read();
  assert.equal(rows[0].noCode, true);
  assert.equal(rows[1].noCode, true);
  assert.equal(rows[2].problem.rating.score, 1300);
  assert.equal(rows.at(-1).date, '2026-12-02');
  assert.equal(rows.at(-1).attemptId, first[0]);
  assert.equal(rows.at(-1).review.naming, 'refine');
  assert.equal((await readProgress(uid))[ids[0]].bestQuality.gems, 3);
  assert.equal((await learner.collection('solutionQualityReviews').get()).size, 0);
  assert.doesNotMatch(JSON.stringify(rows), /PRIVATE|LATER_REVISION/);
  assert.deepEqual(await supervisorCodeQuality(randomUUID(), Promise.resolve({})), []);
  assert.equal(await supervisorCodeQuality(uid, Promise.resolve(null)), null);
  const trend = qualityTrend(rows);
  assert.equal(trend.total, 4);
  assert.equal(trend.earlier.size, 2);
  assert.equal(trend.recent.size, 2);
  assert.equal(trend.recent.high, 1300);
  assert.deepEqual(trend.measures[0], { key:'naming', label:'Naming', earlier:0, recent:2 });
  assert.equal(qualityTrend(rows.slice(0, 5)).earlier.size, 0);
  assert.equal(qualityTrend([...rows, ...rows, ...rows]).recent.size, 5);
});
