import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('Python drafts isolate accounts and assessment modes and make concurrent saves retry-safe', {
  skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a loopback emulator.',
  timeout: 60_000
}, async (t) => {
  assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  const secret = randomUUID();
  Object.assign(process.env, {
    GCP_PROJECT_ID: 'demo-bio-threads', FIRESTORE_DATABASE_ID: 'tutor', FIRESTORE_SERVICE_ACCOUNT_JSON: '',
    GCP_WORKLOAD_IDENTITY_POOL_ID: '', FIREBASE_AUTH_API_KEY: 'draft-test', AUTH_SESSION_SECRET: secret
  });
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { host: '127.0.0.1', port: 0, ws: false } });
  t.after(() => vite.close());
  await vite.listen();
  const origin = 'http://127.0.0.1:' + vite.httpServer.address().port;
  const [{ setLearner }, { getFirestore }, { pythonDraftAccountHeader, pythonDraftHistorySteps }] = await Promise.all([
    vite.ssrLoadModule('/src/lib/server/auth/session.ts'), vite.ssrLoadModule('/src/lib/server/firestore.ts'),
    vite.ssrLoadModule('/src/lib/python/draft.ts')
  ]);
  t.after(() => getFirestore().terminate());
  const url = origin + '/api/python/draft';
  const owner = randomUUID();
  const other = randomUUID();
  const questionId = 'next-ticket';
  const practicePath = '?questionId=' + questionId;
  const checkPath = practicePath + '&assessment=check';

  function client(account) {
    let cookie;
    setLearner({ set(name, value) { cookie = `${name}=${value}`; } }, new URL(origin), secret,
      { id: account, name: 'Draft test learner', email: account + '@example.test' });
    const accountHeaders = { cookie, [pythonDraftAccountHeader]: account };
    return {
      get(query, headers) { return fetch(url + query, { headers: { ...accountHeaders, ...headers } }); },
      put(data, headers) {
        return fetch(url, { method: 'PUT', headers: { ...accountHeaders, origin, 'content-type': 'application/json', ...headers }, body: JSON.stringify(data) });
      }
    };
  }

  const device = client(owner);
  const secondDevice = client(owner);
  const differentLearner = client(other);
  const history = { version: 1, done: [{ changes: [[8, 'print(1)']] }], undone: [] };
  const write = (changes = {}) => ({
    questionId, assessment: null, code: 'print(2)', history, assisted: false,
    revision: randomUUID(), baseRevision: null, ...changes
  });

  assert.equal((await fetch(url + practicePath)).status, 401);
  assert.deepEqual(await (await device.get(practicePath, { [pythonDraftAccountHeader]: other })).json(), { error: 'account_changed' });
  assert.equal((await device.put(write(), { [pythonDraftAccountHeader]: other })).status, 409);
  assert.equal((await device.put(write(), { origin: 'https://example.test' })).status, 403);
  assert.equal((await device.put(write(), { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await device.put(write({ assessment: 'transfer' }))).status, 400);
  assert.equal((await device.get('?questionId=../missing')).status, 400);
  assert.equal((await device.put(write({ code: 'π'.repeat(40_000) }))).status, 413);
  const tooManyEdits = { ...history, done: Array.from({ length: pythonDraftHistorySteps + 1 }, () => ({})) };
  assert.equal((await device.put(write({ history: tooManyEdits }))).status, 400);
  const oversizedHistory = { ...history, done: [{ changes: [[0, 'x'.repeat(270 * 1024)]] }] };
  assert.equal((await device.put(write({ history: oversizedHistory }))).status, 413);
  assert.deepEqual(await (await device.get(practicePath)).json(), { draft: null, assisted: false });

  const first = write();
  const competing = write({ code: 'print(3)' });
  const results = await Promise.all([device.put(first), secondDevice.put(competing)]);
  const accepted = results.findIndex(({ status }) => status === 200);
  assert.notEqual(accepted, -1);
  assert.equal(results[1 - accepted].status, 409);
  assert.equal(results[accepted].headers.get('cache-control'), 'private, no-store');
  const winningWrite = [first, competing][accepted];
  const stored = await results[accepted].json();
  assert.deepEqual(await results[1 - accepted].json(), stored);
  assert.equal(stored.draft.revision, winningWrite.revision);
  assert.equal(stored.draft.code, winningWrite.code);
  assert.deepEqual(stored.draft.history, history);
  assert.deepEqual(await (await secondDevice.get(practicePath)).json(), stored);
  assert.deepEqual(await (await device.put(winningWrite)).json(), stored);

  const check = await device.put(write({ assessment: 'check', code: 'print(8)' }));
  assert.equal(check.status, 200);
  const savedCheck = await check.json();
  assert.equal(savedCheck.assisted, true);
  assert.equal(savedCheck.draft.code, 'print(8)');
  assert.deepEqual(await (await secondDevice.get(checkPath)).json(), savedCheck);
  assert.deepEqual(await (await secondDevice.get(practicePath)).json(), stored);
  assert.deepEqual(await (await differentLearner.get(practicePath)).json(), { draft: null, assisted: false });

  const afterReset = await secondDevice.put(write({ baseRevision: winningWrite.revision, code: '', history: null }));
  assert.equal(afterReset.status, 200);
  const resetDraft = await afterReset.json();
  const oldRetry = await device.put(winningWrite);
  assert.equal(oldRetry.status, 409);
  assert.deepEqual(await oldRetry.json(), resetDraft);
  assert.equal(resetDraft.draft.code, '');
  assert.deepEqual(await (await device.get(checkPath)).json(), savedCheck);

  const helpOnly = write({ code: '', history: null, assisted: true });
  assert.equal((await differentLearner.put(helpOnly)).status, 200);
  const stillAssisted = await differentLearner.put(write({ baseRevision: helpOnly.revision, code: '', history: null }));
  assert.equal((await stillAssisted.json()).assisted, true);
  assert.deepEqual(await (await differentLearner.get(checkPath)).json(), { draft: null, assisted: true });
});
