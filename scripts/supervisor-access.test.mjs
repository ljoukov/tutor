import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const supervisors = ['first@example.test', 'second@example.test'];

test('supervisor HTML and page data require the separate verified Google session', {
  skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a loopback emulator.'
}, async (t) => {
  assert.match(emulator, /^(?:localhost|127\.0\.0\.1|\[::1\]):\d+$/);
  Object.assign(process.env,{ SUPERVISOR_APP:'1', SUPERVISOR_EMAILS:supervisors.join(','), GCP_PROJECT_ID:'demo-bio-threads', FIRESTORE_DATABASE_ID:'supervisor-reports-test', FIREBASE_AUTH_API_KEY:'synthetic-fixture' });
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const kid = randomUUID();
  const key = { ...await exportJWK(publicKey), kid, alg:'RS256' };
  const send = globalThis.fetch;
  const googleKeys = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
  t.mock.method(globalThis,'fetch',(input, init) => String(input?.url ?? input) === googleKeys ? Response.json({keys:[key]}) : send(input,init));
  const vite = await createServer({mode:'test',logLevel:'error',server:{host:'127.0.0.1',port:0,ws:false}});
  t.after(() => vite.close());
  await vite.listen();
  const origin = 'http://127.0.0.1:' + vite.httpServer.address().port;
  const get = (path, cookie = '') => send(origin + path,{redirect:'manual',headers:{cookie}});
  async function cookieFor(email) {
    const jwt = await new SignJWT({email,email_verified:true,auth_time:Math.floor(Date.now()/1000)-1,firebase:{sign_in_provider:'google.com'}})
      .setProtectedHeader({kid,alg:'RS256'}).setIssuer('https://securetoken.google.com/bio-neolab').setAudience('bio-neolab')
      .setSubject('local-test-supervisor').setIssuedAt().setExpirationTime('15m').sign(privateKey);
    return '__Host-bio_supervisor_session=' + jwt;
  }
  const unrelated = await cookieFor('other@example.test');
  for (const cookie of ['',unrelated,'bio_session=unrelated-learner-session']) {
    const shell = await get('/supervisor',cookie);
    assert.equal(shell.status,303);
    assert.match(shell.headers.get('location'),/^\/supervisor\/sign-in/);
    for (const url of ['/supervisor/__data.json','/supervisor/example/__data.json']) {
      const response = await get(url,cookie);
      const body = await response.json();
      assert.equal(body.type,'redirect');
      assert.match(body.location,/^\/supervisor\/sign-in/);
    }
  }
  for (const email of supervisors) {
    const cookie = await cookieFor(email);
    const response = await get('/supervisor',cookie);
    assert.equal(response.status,200);
    assert.match(response.headers.get('cache-control'),/private.*no-store/);
    assert.match(await response.text(), /Students/);
    const data = await get('/supervisor/__data.json',cookie);
    assert.equal((await data.json()).type,'data');
    assert.equal((await get('/api/tutor',cookie)).status,404);
    assert.equal((await get('/curriculum',cookie)).status,404);
  }
});
