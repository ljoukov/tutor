import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { createServer } from 'vite';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';

let vite, auth, isSupervisor, configuredSupervisors, keys, signer;
const project = 'bio-neolab';
const issuer = 'https://securetoken.google.com/' + project;
const email = 'first@example.test';
const secondEmail = 'second@example.test';
const now = () => Math.floor(Date.now() / 1000);

before(async () => {
  process.env.SUPERVISOR_APP = '1';
  process.env.SUPERVISOR_EMAILS = email + ', ' + secondEmail.toUpperCase();
  process.env.FIREBASE_AUTH_API_KEY = 'synthetic-firebase-web-key';
  delete process.env.AUTH_SESSION_SECRET;
  vite = await createServer({mode:'test', logLevel:'error', server:{middlewareMode:true,ws:false}});
  auth = await vite.ssrLoadModule('/src/lib/server/auth/supervisor.ts');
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

test('host-only login cookies bind a single callback and restore only internal supervisor routes', () => {
  const values = new Map();
  const cookies = {
    get: (name) => values.get(name),
    set(name,value,opts) {
      assert.ok(name.startsWith('__Host-'));
      assert.deepEqual([opts.secure,opts.httpOnly,opts.sameSite,opts.path,opts.domain], [true,true,'lax','/',undefined]);
      values.set(name,value);
    },
    delete: (name) => values.delete(name)
  };
  const state = randomUUID(), session = auth.supervisorSessionId();
  const next = '/supervisor/qa-user?days=7';
  auth.saveSupervisorFlow(cookies,session,state,next);
  assert.equal(auth.consumeSupervisorFlow(cookies,'different-state'),null);
  assert.equal(auth.consumeSupervisorFlow(cookies,state),null);
  auth.saveSupervisorFlow(cookies,session,state,next);
  const flow = auth.consumeSupervisorFlow(cookies,state);
  assert.equal(flow.sessionId,session);
  assert.equal(flow.returnTo,next);
  assert.equal(auth.consumeSupervisorFlow(cookies,state),null);
  const origin = 'https://supervisor.example.test';
  assert.equal(auth.supervisorReturnTo(next,origin),next);
  for (const value of ['//example.test','/auth/start','/progress','/supervisor/sign-in']) {
    assert.equal(auth.supervisorReturnTo(value,origin),'/supervisor');
  }
});
