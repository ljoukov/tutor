import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';
import { unflatten } from 'devalue';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('signed-in paper answers are private, including direct links and SvelteKit page data', {
  skip: !emulator && 'Requires a loopback Firestore emulator.'
}, async (t) => {
  assert.match(emulator, /^(?:localhost|127\.0\.0\.1|\[::1\]):\d+$/);
  Object.assign(process.env, {
    SUPERVISOR_APP: '', GCP_PROJECT_ID: 'demo-bio-threads', FIRESTORE_DATABASE_ID: 'tutor',
    FIREBASE_AUTH_API_KEY: 'sign-in-test', AUTH_SESSION_SECRET: randomUUID()
  });
  const vite = await createServer({ mode: 'test', logLevel: 'error', cacheDir:'node_modules/.vite-paper-access-test',
    server: { host: '127.0.0.1', port: 0, ws: false } });
  t.after(() => vite.close());
  await vite.listen();
  const origin = 'http://127.0.0.1:' + vite.httpServer.address().port;
  const { setLearner } = await vite.ssrLoadModule('/src/lib/server/auth/session.ts');
  const { selectedWritten } = await vite.ssrLoadModule('/src/lib/server/selected-written.ts');
  const year = 2024;
  const officialScheme = 'https://www.olympiad.org.uk/papers/2024/bio/bio24-marks.pdf';
  function learner() {
    const id = randomUUID();
    let cookie;
    setLearner({ set: (key, value) => { cookie = key + '=' + value; } },
      new URL(origin), process.env.AUTH_SESSION_SECRET, { id, name: 'Example', email: 'example@example.test' });
    return { cookie, id };
  }
  const a = learner(), b = learner();
  const call = (path, user, body) => fetch(origin + path, {
    redirect: 'manual', method: body ? 'POST' : 'GET',
    headers: { origin, cookie: user?.cookie ?? '', 'content-type': 'application/json',
      'x-paper-account': user?.id ?? '', 'x-ask-account': user?.id ?? '' },
    body: body && JSON.stringify(body)
  });
  async function redirects(path, target, user) {
    const res = await call(path, user);
    const location = res.headers.get('location') ?? (await res.json()).location;
    assert.ok(location && new URL(location,origin).pathname === target, path + ' should lead to ' + target);
  }
  async function readPage(response) {
    const first = (await response.text()).split('\n', 1)[0];
    return unflatten(JSON.parse(first).nodes.at(-1).data);
  }
  for (const path of ['/', '/curriculum?topic=nested-input', '/curriculum/papers', '/progress', '/practice/longest-run',
    '/text/paper-2024-q1b', '/curriculum/papers/2024/q1', '/curriculum/papers/2024/q1/__data.json',
    '/curriculum/papers/sit/2024', '/curriculum/papers/sit/2024/scheme', '/text/paper-2024-q1b/__data.json',
    '/curriculum/papers/sit/2024/__data.json', '/progress/__data.json']) await redirects(path, '/welcome');
  for (const path of ['/api/activity/problem', '/api/ask/threads?scope=general', '/api/progress',
    '/api/tutor', '/api/papers/sitting?year=2024', '/api/recommendations']) {
    const res = await call(path);
    assert.equal(res.status,401,path);
    assert.match(res.headers.get('cache-control'),/no-store/);
  }
  assert.equal((await call('/supervisor',a)).status,404);
  assert.equal((await call('/supervisor/mira/__data.json',a)).status,404);
  assert.equal((await call('/sign-in',a)).status,404);
  const sittingId = randomUUID();
  const path = '/api/papers/sitting';
  const action = (verb, extra = {}) => ({action:verb, year, id:sittingId, ...extra});
  assert.equal((await call(path,a,action('start'))).status,200);
  assert.equal((await call(path,a,action('save',{answers:{q1:'synthetic private exam draft'}}))).status,200);
  const foreign = await (await call(path+'?year='+year+'&id='+sittingId,b)).json();
  assert.equal(foreign.sitting,null);
  const official = 'paper-2024-q1b';
  const text = '/text/' + official;
  for (const link of [text,text+'/__data.json', '/curriculum?written='+official, '/text/paper-2025-q1b',
    '/curriculum/papers/2024/q1', '/curriculum/papers/2025/q3', '/curriculum/papers/2025/q3/__data.json',
    '/curriculum/papers?written='+official, '/curriculum/papers/sit/2024/scheme']) await redirects(link,'/curriculum/papers/sit/2024',a);
  const page = await readPage(await call('/curriculum/papers/sit/2024/__data.json',a));
  assert.equal(page.year,year);
  assert.equal(page.markScheme,undefined);
  assert.ok(!JSON.stringify(page).includes(officialScheme));
  assert.equal((await call('/api/ask/threads?scope=general',a)).status,423);
  assert.equal((await call('/api/tutor',a)).status,423);
  assert.equal((await call('/curriculum/papers/sit/2024/scheme',b)).status,403);
  assert.throws(() => selectedWritten(official, {activePaper:null, paperStatusUnavailable:true}), {status:503});
  assert.throws(() => selectedWritten('2024-q1b', {activePaper:null, paperStatusUnavailable:true}), {status:503});
  assert.ok(selectedWritten('foundation-run-trace', {activePaper:null, paperStatusUnavailable:true}));
  assert.equal((await call(path,a,action('finish'))).status,200);
  const review = await call('/curriculum/papers/sit/2024/scheme',a);
  assert.equal(review.headers.get('location'),officialScheme);
  assert.equal((await call('/curriculum/papers/sit/2024/scheme?attempt='+sittingId,b)).status,403);
  assert.equal((await call('/curriculum/papers/sit/2024/scheme?attempt='+sittingId,a)).headers.get('location'),officialScheme);
  const reopened = await readPage(await call(text+'/__data.json',a));
  assert.ok(!Object.hasOwn(reopened.writtenSubject,'answer') && !Object.hasOwn(reopened.writtenSubject,'markScheme'));
  for (const id of ['foundation-run-trace','reason-two-moves-largest-gap','2007-q1b',official]) {
    const key = selectedWritten(id,{activePaper:null,paperStatusUnavailable:false}).answer;
    for (const suffix of ['', '/__data.json']) {
      const response = await call('/text/'+id+suffix,b);
      assert.equal(response.status,200);
      assert.ok(!(await response.text()).includes(key),'confidential grading reference in '+id+suffix);
    }
  }
});
