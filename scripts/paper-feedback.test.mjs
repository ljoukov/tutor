import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
test('feedback grades the frozen paper answer once and stays private during active sittings', {
  skip: !emulator && 'Requires a loopback Firestore emulator.', timeout: 60_000
}, async (t) => {
  assert.match(emulator, /^(?:localhost|127\.0\.0\.1|\[::1\]):\d+$/);
  Object.assign(process.env, { GCP_PROJECT_ID:'demo-bio-threads', FIRESTORE_DATABASE_ID:'tutor',
    FIRESTORE_SERVICE_ACCOUNT_JSON:'', GCP_WORKLOAD_IDENTITY_POOL_ID:'' });
  const server = await createServer({mode:'test',logLevel:'error',server:{middlewareMode:true,ws:false}});
  t.after(() => server.close());
  const [store, { paperFeedback }, api, { getFirestore, learnerDocument }] = await Promise.all([
    '/src/lib/server/paper-sittings.ts', '/src/lib/server/paper-feedback.ts', '/src/routes/api/papers/feedback/+server.ts',
    '/src/lib/server/firestore.ts'
  ].map(path => server.ssrLoadModule(path)));
  const account = 'paper-feedback-' + randomUUID(), id = randomUUID(), year = 2026;
  const submitted = 'My frozen response.';
  const expected = { verdict:'partial',feedback:'Which step supports your conclusion?' };
  const call = (method, body, user = account, as = user) => {
    const url = new URL('https://example.test/api/papers/feedback');
    if (method === 'GET') url.search = new URLSearchParams(body).toString();
    const request = new Request(url, {method, headers:{origin:url.origin, 'x-paper-account':as ?? '', 'content-type':'application/json'},
      body:method === 'POST' ? JSON.stringify(body) : undefined});
    return api[method]({locals:{user:user && {id:user}},url,request});
  };
  const selection = { id, part:'q1b' };
  assert.equal((await call('POST', selection, null)).status, 401);
  assert.equal((await call('POST', selection, account, 'wrong-account')).status, 409);
  assert.equal((await call('POST', {...selection, answer:'Client supplied answer.'})).status, 400);
  await store.startPaperSitting(account,year,id);
  await store.updatePaperSitting(account,year,id,'save',{q1b:submitted},{});
  assert.equal((await call('POST', selection)).status, 423);
  await store.updatePaperSitting(account,year,id,'finish',{},{});
  await store.updatePaperSitting(account,year,id,'save',{q1b:'Later edit.'},{});
  assert.equal((await call('POST', selection, 'alien-' + randomUUID())).status, 404);
  assert.equal((await call('POST', {id,part:'q1z'})).status, 404);
  assert.equal((await call('POST', {id,part:'q2b'})).status, 422);
  assert.deepEqual(await (await call('GET', selection)).json(), {grade:null});
  const admitted = Promise.withResolvers(), release = Promise.withResolvers();
  let count = 0;
  const started = paperFeedback(account,id,'q1b',true,async (subject,answer) => {
    assert.equal(subject.id,'paper-2026-q1b');
    assert.equal(answer,submitted);
    count++;
    admitted.resolve(); await release.promise;
    return expected;
  });
  await admitted.promise;
  assert.equal((await call('POST', selection)).status, 409);
  const next = await store.startPaperSitting(account,year,randomUUID());
  release.resolve();
  await assert.rejects(started, error => error.status === 423);
  assert.equal((await call('GET',selection)).status, 423);
  await store.updatePaperSitting(account,year,next.id,'save',{q1b:'An expired response.'},{});
  const learner = learnerDocument(getFirestore(), account);
  const deadline = Date.now() - 1;
  const batch = getFirestore().batch();
  batch.update(learner.collection('paperStatus').doc('active'), { deadline });
  batch.update(learner.collection('paperSittings').doc(next.id), { deadline });
  await batch.commit();
  assert.deepEqual(await (await call('POST', selection)).json(), {grade:expected});
  assert.deepEqual(await (await call('GET', selection)).json(), {grade:expected});
  assert.equal(count,1);
  assert.deepEqual((await store.readPaperSitting(account,year,id)).marks,{});
  const quota = learner.collection('textGradingStatus').doc('usage');
  await quota.set({calls:Array(8).fill(Date.now())});
  const throttled = await call('POST',{id:next.id,part:'q1b'});
  assert.equal(throttled.status,429);
  assert.ok(Number(throttled.headers.get('retry-after')) > 0);
  assert.deepEqual(await (await call('POST', selection)).json(), {grade:expected});
  await quota.set({calls:[]});
  await assert.rejects(paperFeedback(account,next.id,'q1b',true,async () => { throw new Error('Simulated provider outage'); }));
  const recovered = await paperFeedback(account,next.id,'q1b',true,async (_subject,answer) => {
    assert.equal(answer,'An expired response.');
    return expected;
  });
  assert.deepEqual(recovered,expected);
});
