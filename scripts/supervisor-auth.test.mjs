import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { createServer } from 'vite';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';

let vite, auth, sessionAuth, isSupervisor, configuredSupervisors, keys, signer;
const project = 'bio-neolab';
const issuer = 'https://securetoken.google.com/' + project;
const email = 'first@example.test';
const secondEmail = 'second@example.test';
const now = () => Math.floor(Date.now() / 1000);
const secret = randomUUID();
const origin = 'https://supervisor.example.test';
const sessionCookie = '__Host-bio_supervisor_session';

before(async () => {
  process.env.SUPERVISOR_APP = '1';
  process.env.SUPERVISOR_EMAILS = email + ', ' + secondEmail.toUpperCase();
  process.env.FIREBASE_AUTH_API_KEY = 'synthetic-firebase-web-key';
  process.env.SUPERVISOR_SESSION_SECRET = secret;
  delete process.env.AUTH_SESSION_SECRET;
  vite = await createServer({mode:'test', logLevel:'error', server:{middlewareMode:true,ws:false}});
  auth = await vite.ssrLoadModule('/src/lib/server/auth/supervisor.ts');
  sessionAuth = await vite.ssrLoadModule('/src/lib/server/auth/session.ts');
  ({isSupervisor, configuredSupervisors} = await vite.ssrLoadModule('/src/lib/server/supervisor-access.ts'));
  const pair = await generateKeyPair('RS256');
  signer = pair.privateKey;
  keys = createLocalJWKSet({keys:[{...await exportJWK(pair.publicKey),kid:'local-fixture',alg:'RS256'}]});
});
after(() => vite?.close());

function token(claims = {}, signingKey = signer) {
  const issued = now();
  return new SignJWT({iss:issuer,aud:project,sub:'supervisor-fixture',iat:issued,exp:issued+3600,auth_time:issued-1,
    email,email_verified:true,firebase:{sign_in_provider:'google.com'},...claims})
    .setProtectedHeader({alg:'RS256',kid:'local-fixture'}).sign(signingKey);
}

test('verified project identity and a separate two-address allowlist control supervisor sessions', async () => {
  assert.ok(auth.supervisorAuthSettings());
  for (const address of [email, secondEmail, 'other@example.test']) {
    const credential = await token({email:address});
    const first = await auth.verifySupervisorIdentity(credential, keys);
    const refreshed = await auth.verifySupervisorIdentity(credential, keys);
    assert.deepEqual(refreshed, first);
    assert.equal(isSupervisor(first.user), address !== 'other@example.test');
  }
  for (const invalid of [
    {iss:'https://securetoken.google.com/another-project'}, {aud:'another-project'},
    {exp:now()-1}, {iat:now()+3600}, {auth_time:now()+3600}, {email_verified:false},
    {firebase:{sign_in_provider:'password'}}, {firebase:{sign_in_provider:'google.com',tenant:'different-tenant'}}
  ]) await assert.rejects(auth.verifySupervisorIdentity(await token(invalid), keys));
  const unrelated = await generateKeyPair('RS256');
  await assert.rejects(auth.verifySupervisorIdentity(await token({}, unrelated.privateKey), keys));
});

test('an absent or empty supervisor allowlist grants nobody access', () => {
  for (const value of [undefined, '', '  , ']) assert.equal(configuredSupervisors(value).size, 0);
});

function cookieStore() {
  const values = new Map();
  const attributes = new Map();
  return {
    get: (name) => values.get(name),
    attributes,
    set(name,value,opts) {
      assert.ok(name.startsWith('__Host-'));
      assert.deepEqual([opts.secure,opts.httpOnly,opts.sameSite,opts.path,opts.domain], [true,true,'lax','/',undefined]);
      values.set(name,value);
      attributes.set(name,opts);
    },
    delete: (name) => values.delete(name)
  };
}

test('the persistent session survives the provider token, expires after seven days and clears at logout', async (t) => {
  const issued = now();
  t.mock.timers.enable({ apis: ['Date'], now: issued * 1000 });
  const cookies = cookieStore();
  const credential = await token();
  assert.equal(await auth.setSupervisor(cookies, credential, keys), true);
  const saved = cookies.get(sessionCookie);
  assert.notEqual(saved, credential);
  assert.equal(cookies.attributes.get(sessionCookie).maxAge, 604800);
  const noKey = () => assert.fail('Reading a signed session does not need Google keys');
  const reopened = cookieStore();
  reopened.set(sessionCookie, saved, cookies.attributes.get(sessionCookie));

  t.mock.timers.tick(3_601_000);
  await assert.rejects(auth.verifySupervisorIdentity(credential, keys));
  assert.equal((await auth.getSupervisor(reopened, noKey))?.email, email);
  t.mock.timers.tick((604800 - 3602) * 1000);
  assert.equal((await auth.getSupervisor(reopened, noKey))?.email, email);
  assert.equal(reopened.get(sessionCookie), saved, 'reading a session does not extend its expiry');
  auth.clearSupervisor(reopened);
  assert.equal(await auth.getSupervisor(reopened, noKey), null);
  t.mock.timers.tick(1000);
  assert.equal(await auth.getSupervisor(cookies, noKey), null, 'the server enforces expiry even if a cookie is sent');
});

test('only an authentic and allowlisted email can obtain or renew a supervisor session', async () => {
  const cookies = cookieStore();
  const params = { secure: true, httpOnly: true, sameSite: 'lax', path: '/' };
  const credential = await token();
  cookies.set(sessionCookie, credential, params);
  assert.equal((await auth.getSupervisor(cookies, keys))?.email, email);
  const renewed = cookies.get(sessionCookie);
  assert.notEqual(renewed, credential, 'a valid previous Firebase session is upgraded');

  const [payload, signature] = renewed.split('.');
  const tampered = (payload[0] === 'a' ? 'b' : 'a') + payload.slice(1);
  cookies.set(sessionCookie, `${tampered}.${signature}`, params);
  assert.equal(await auth.getSupervisor(cookies, keys), null);
  for (const invalid of [await token({ exp: now() - 1 }), await token({ email: 'outsider@example.test' })]) {
    cookies.set(sessionCookie, invalid, params);
    assert.equal(await auth.getSupervisor(cookies, keys), null);
    assert.equal(cookies.get(sessionCookie), invalid, 'an invalid previous credential is not upgraded');
  }
  assert.equal(await auth.setSupervisor(cookies, await token({ email: 'outsider@example.test' }), keys), false);
  assert.equal(cookies.get(sessionCookie), undefined);

  const profile = { id: 'supervisor-fixture', name: 'Fixture', email };
  const learnerCookie = sessionAuth.signAuthCookie('session', secret, 604800, profile);
  cookies.set(sessionCookie, learnerCookie, params);
  assert.equal(await auth.getSupervisor(cookies, keys), null, 'learner signing scope is different');
  const oldSupervisorCookie = sessionAuth.signAuthCookie('supervisor_session', secret, 604800, { ...profile, email: 'removed@example.test' });
  cookies.set(sessionCookie, oldSupervisorCookie, params);
  assert.equal(await auth.getSupervisor(cookies, keys), null, 'each request checks the current allowlist');
});

test('host-only login cookies bind a single callback and restore only internal supervisor routes', () => {
  const cookies = cookieStore();
  const state = randomUUID(), session = auth.supervisorSessionId();
  const next = '/student/qa-user?days=7';
  auth.saveSupervisorFlow(cookies,session,state,next);
  assert.equal(auth.consumeSupervisorFlow(cookies,'different-state'),null);
  assert.equal(auth.consumeSupervisorFlow(cookies,state),null);
  auth.saveSupervisorFlow(cookies,session,state,next);
  const flow = auth.consumeSupervisorFlow(cookies,state);
  assert.equal(flow.sessionId,session);
  assert.equal(flow.returnTo,next);
  assert.equal(auth.consumeSupervisorFlow(cookies,state),null);
  assert.equal(auth.supervisorReturnTo(next,origin),next);
  assert.equal(auth.supervisorReturnTo('/supervisor/qa-user?days=7',origin),next);
  assert.equal(auth.supervisorReturnTo('/supervisor/?days=7',origin),'/?days=7');
  assert.equal(auth.supervisorReturnTo('/feedback',origin),'/feedback');
  for (const value of ['//example.test','/auth/start','/progress','/supervisor/sign-in']) {
    assert.equal(auth.supervisorReturnTo(value,origin),'/');
  }
});
