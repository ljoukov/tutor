import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
test('private text grading deduplicates model calls, stores feedback with the analysis job and locks during timed papers', {
  skip: !emulator && 'Requires a loopback Firestore emulator.', timeout: 60_000
}, async (t) => {
  assert.match(emulator, /^(?:localhost|127\.0\.0\.1|\[::1\]):\d+$/);
  Object.assign(process.env, { GCP_PROJECT_ID:'demo-bio-threads', FIRESTORE_DATABASE_ID:'tutor',
    FIRESTORE_SERVICE_ACCOUNT_JSON:'', GCP_WORKLOAD_IDENTITY_POOL_ID:'' });
  const server = await createServer({ mode:'test', logLevel:'error', server:{ middlewareMode:true, ws:false } });
  t.after(() => server.close());
  const load = path => server.ssrLoadModule('/src/lib/server/' + path + '.ts');
  const [text, store, progress, worker, ask, paper, firestore] = await Promise.all([
    'text-completions','recommendation-store','progress-store','recommendation-worker','ask-store','paper-sittings','firestore'
  ].map(load));
  const endpoint = await server.ssrLoadModule('/src/routes/api/text-completions/+server.ts');
  const account = 'text-' + randomUUID();
  const secondAccount = 'text-' + randomUUID();
  const key = store.recommendationJobKey(account);
  const questionId = 'foundation-run-trace';
  const input = { questionId, attemptId:randomUUID(), answer:'The longest group has length three.', assessment:'partial' };
  const call = (signedIn, method, body, id = questionId, expected = signedIn) => {
    const url = new URL('https://example.test/api/text-completions');
    url.searchParams.set('questionId', id);
    const request = new Request(url, { method, headers:{ origin:url.origin, 'content-type':'application/json',
      'x-bio-progress-account':expected ?? '' }, body:body && JSON.stringify(body) });
    return endpoint[method]({ request, url, locals:{ user:signedIn && { id:signedIn } } });
  };
  assert.equal((await call(null, 'GET')).status, 401);
  assert.equal((await call(account, 'POST', input, questionId, secondAccount)).status, 409);
  assert.equal((await call(account, 'POST', { ...input, answer:'  ' })).status, 400);
  assert.equal((await call(account, 'POST', { ...input, assessment:'perfect-score' })).status, 400);
  assert.equal((await call(account, 'POST', { ...input, questionId:'longest-run' })).status, 404);
  assert.equal((await call(account, 'POST', { ...input, grade:{ verdict:'correct' } })).status, 400);
  const judgment = { verdict:'partial', feedback:'Which step would justify that conclusion?' };
  const started = Promise.withResolvers();
  const resume = Promise.withResolvers();
  let calls = 0;
  const saving = text.saveTextCompletion(account, input, async (subject, answer) => {
    assert.equal(subject.id, questionId);
    assert.ok(subject.answer);
    assert.equal(answer,input.answer);
    calls++;
    started.resolve();
    await resume.promise;
    return judgment;
  });
  await started.promise;
  const pending = await call(account, 'POST', input);
  assert.equal(pending.status, 409);
  assert.equal((await pending.json()).error, 'grading_pending');
  assert.ok(Number(pending.headers.get('retry-after')) > 0);
  resume.resolve();
  const saved = await saving;
  const neverGrade = async () => { assert.fail('A saved grade should be reused'); };
  assert.deepEqual(await text.saveTextCompletion(account,input,neverGrade),saved);
  assert.equal(calls,1);
  assert.deepEqual(saved.grade,judgment);
  assert.equal(saved.kind, 'text');
  assert.equal(saved.passed, undefined);
  assert.equal(saved.totalCases, undefined);
  const clone = { ...input, attemptId:randomUUID() };
  assert.deepEqual(await text.saveTextCompletion(account,clone,neverGrade), saved);
  assert.deepEqual(await store.dueRecommendationJobs(key), [input.attemptId]);
  assert.deepEqual(await progress.readProgress(account), {});
  assert.deepEqual(await (await call(secondAccount,'GET')).json(), { completion:null });
  assert.deepEqual(await (await call(account,'GET')).json(), { completion:saved });
  const claim = await store.claimDispatch(key,input.attemptId);
  await store.finishDispatch(key,input.attemptId,claim.lease,true);
  assert.deepEqual(await (await call(account,'POST',input)).json(), { completion:saved });
  assert.equal((await call(account,'POST',{ ...input, answer:'Different answer on the same receipt.' })).status,409);

  const scope = 'written/' + questionId, turn = randomUUID();
  const { threadId } = await ask.readThreadView(account,scope);
  const { lease } = await ask.beginAskTurn(account,scope,threadId,turn,{ action:'ask', writtenId:questionId, text:'When does the counter reset?' });
  await ask.completeAskTurn(account,scope,threadId,turn,lease,'At the boundary.');
  const recommendation = { picks:['longest-run'],focus:'Trace the counter',rationale:'Check the counter at a boundary.',source:'model' };
  assert.equal(await worker.processRecommendationJob(key,input.attemptId, async evidence => {
    assert.deepEqual(evidence.attempt,saved);
    assert.deepEqual(evidence.recentText,[saved]);
    assert.equal(evidence.conversations[0].scope,scope);
    assert.equal(evidence.conversations[0].turns[0].question,'When does the counter reset?');
    return recommendation;
  }), 'completed');
  const textRecommendation = (await store.readRecommendationState(account)).recommendation;
  assert.equal(textRecommendation.basedOnTextAt,saved.recordedAt);
  assert.equal(textRecommendation.basedOnTextVerdict,judgment.verdict);
  assert.equal(textRecommendation.relatedToText,true);
  const revised = { ...input, attemptId:randomUUID(), answer:'The run resets after each boundary and grows by one within it.' };
  await assert.rejects(text.saveTextCompletion(account,revised,async () => { throw Error('Provider failed'); }),{ code:'grading_unavailable' });
  const changed = await text.saveTextCompletion(account,revised,async () => ({verdict:'correct',feedback:'Correct.'}));
  assert.deepEqual(await text.saveTextCompletion(account,clone,neverGrade),saved);
  assert.deepEqual(await text.readTextCompletion(account,questionId),changed);
  const revisit = { ...input, attemptId:randomUUID() };
  const revisited = await text.saveTextCompletion(account,revisit,neverGrade);
  assert.equal(revisited.attemptId,revisit.attemptId);
  assert.deepEqual(revisited.grade,saved.grade);
  assert.deepEqual(await text.readTextCompletion(account,questionId),revisited);
  assert.deepEqual(await text.saveTextCompletion(account,clone,neverGrade),saved);
  assert.deepEqual(await text.saveTextCompletion(account,revisit,neverGrade),revisited);
  const offline = await text.saveTextCompletion(account,{ ...input, attemptId:randomUUID(),
    recordedAt:'2020-01-01T00:00:00.000Z', answer:'Earlier offline answer.' },async () => judgment);
  assert.deepEqual(await text.readTextCompletion(account,questionId),revisited);
  assert.ok((await store.dueRecommendationJobs(key)).includes(offline.attemptId));
  const coding = { questionId:'longest-run',attemptId:randomUUID(),recordedAt:new Date(Date.now() + 10).toISOString(),passed:true,totalCases:4,passedCases:4 };
  await progress.writeAttempt(account,coding);
  assert.equal(await worker.processRecommendationJob(key,coding.attemptId, async evidence => {
    assert.deepEqual(evidence.attempt,coding);
    assert.deepEqual(evidence.recentText[0],revisited);
    assert.deepEqual(new Set(evidence.recentText.map(({ attemptId }) => attemptId)),
      new Set([revisited.attemptId, changed.attemptId, saved.attemptId, offline.attemptId]));
    return recommendation;
  }), 'completed');
  const codingRecommendation = (await store.readRecommendationState(account)).recommendation;
  assert.equal(codingRecommendation.basedOnTextAt,undefined);
  assert.equal(codingRecommendation.basedOnTextVerdict,undefined);
  assert.equal(codingRecommendation.relatedToText,undefined);
  assert.equal(await worker.processRecommendationJob(key,changed.attemptId,async () => recommendation),'completed');
  assert.equal((await store.readRecommendationState(account)).recommendation.basedOnAttemptId,coding.attemptId);
  const sitting = randomUUID();
  const race = { ...input, attemptId:randomUUID(), answer:'Checked just before starting a paper.' };
  await assert.rejects(text.saveTextCompletion(account,race,async () => {
    await paper.startPaperSitting(account,2024,sitting);
    return judgment;
  }),{code:'paper_active'});
  assert.equal((await call(account,'POST',{ ...input, attemptId:randomUUID() })).status,423);
  assert.equal((await call(account,'GET',undefined,'paper-2024-q1b')).status,423);
  await paper.updatePaperSitting(account,2024,sitting,'finish',{}, {});
  assert.equal((await call(account,'GET',undefined,'paper-2024-q1b')).status,200);
  const learner = firestore.learnerDocument(firestore.getFirestore(),account);
  await learner.collection('textGradingStatus').doc('usage').set({ calls:Array(8).fill(Date.now()) });
  const limited = await call(account,'POST',race);
  assert.equal(limited.status,429);
  assert.ok(Number(limited.headers.get('retry-after')) >= 1);
  assert.equal((await call(account,'POST',input)).status,200);
  // Old ungraded receipts receive a distinct grading and analysis revision, preserving the earlier receipt.
  const legacyUser = 'legacy-' + randomUUID();
  const legacyDoc = firestore.learnerDocument(firestore.getFirestore(),legacyUser);
  const legacy = { ...input, kind:'text', recordedAt:'2020-01-01T00:00:00.000Z' };
  await legacyDoc.collection('textAttempts').doc(input.attemptId).set(legacy);
  await legacyDoc.collection('textCompletions').doc(questionId).set(legacy);
  const graded = await text.saveTextCompletion(legacyUser,input,async () => judgment);
  assert.deepEqual(graded.grade,judgment);
  assert.notEqual(graded.attemptId,input.attemptId);
  assert.deepEqual(await text.saveTextCompletion(legacyUser,input,neverGrade),graded);
});
