import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('development login binds a Google identity to exactly one enabled production learner', async (t) => {
  process.env.BIO_DEV_AUTH_PROJECT = 'bio-development-fixture';
  process.env.GCP_PROJECT_ID = 'bio-production-fixture';
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  t.after(() => vite.close());
  const auth = await vite.ssrLoadModule('/src/lib/server/auth/development.ts');
  const learner = { id: 'dev-firebase-uid', name: 'Example learner', email: 'learner@example.test' };
  const googleSubject = '123456789';
  const matchingAccount = {
    localId: 'prod-firebase-uid',
    providerUserInfo: [{ providerId: 'google.com', rawId: googleSubject }]
  };
  let users = [matchingAccount];
  const request = t.mock.method(auth.developmentGoogleAuth('bio-production-fixture'), 'request', async ({ method, url, data }) => {
    assert.equal(method, 'POST');
    assert.equal(url, 'https://identitytoolkit.googleapis.com/v1/projects/bio-production-fixture/accounts:lookup');
    assert.deepEqual(data, { federatedUserId: [{ providerId: 'google.com', rawId: googleSubject }] });
    return { data: { users } };
  });

  assert.deepEqual(await auth.resolveDevelopmentLearner(learner, googleSubject),
    { ...learner, id: 'prod-firebase-uid' });
  for (const unavailable of [
    [],
    [matchingAccount, { ...matchingAccount, localId: 'ambiguous-firebase-uid' }],
    [{ ...matchingAccount, disabled: true }],
    [{ ...matchingAccount, providerUserInfo: [{ providerId: 'google.com', rawId: '987654321' }] }]
  ]) {
    users = unavailable;
    assert.equal(await auth.resolveDevelopmentLearner(learner, googleSubject), null);
  }
  await assert.rejects(auth.resolveDevelopmentLearner(learner, undefined));
  assert.equal(request.mock.callCount(), 5);
});
