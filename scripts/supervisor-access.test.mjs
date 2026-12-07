import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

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
  const { getFirestore, learnerDocument } = await vite.ssrLoadModule('/src/lib/server/firestore.ts');
  const learnerId = randomUUID();
  const db = getFirestore();
  t.after(() => db.terminate());
  const learner = learnerDocument(db, learnerId);
  await learner.set({ identity: { uid: learnerId, name: 'Sample student', lastOffsetMinutes: 0 } });
  const recordedAt = '2026-12-04T12:00:00.000Z';
  await learner.collection('attempts').doc('example').set({ attemptId: 'example', questionId: 'score-after-each-round',
    recordedAt, passed: true, passedCases: 5, totalCases: 5, utcOffsetMinutes: 0 });
  await learner.collection('submissionCode').doc('example').set({ text: 'print(42)' });
  await learner.collection('activityEvents').doc('edit-example').set({ id:'edit-example', kind:'edit', at:Date.parse(recordedAt) - 1200,
    localDate: '2026-12-04', offsetMinutes: 0, resource: 'score-after-each-round', operations: 2, snapshot: { text: 'print(4)' } });
  const ask = learner.collection('askScopes').doc(Buffer.from('exercise/score-after-each-round').toString('base64url'));
  const thread = ask.collection('threads').doc('explanation');
  await thread.set({ id:'explanation', updatedAt: Date.parse(recordedAt) + 2500, turnCount: 1 });
  await thread.collection('turns').doc('example').set({ id:'example', sequence:1, request:{text:'Can I check the initial score?'},
    reply:'Which round changes the total first?', status:'answered', createdAt: Date.parse(recordedAt) + 1000, answeredAt: Date.parse(recordedAt) + 2500 });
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
    for (const url of ['/supervisor/__data.json','/supervisor/example/__data.json','/student/example/__data.json','/student/example/problem/score-after-each-round/__data.json']) {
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
    assert.match(await response.text(), /Loading students/);
    const data = await get('/supervisor/__data.json',cookie);
    const [initial, ...chunks] = (await data.text()).trim().split('\n').map(JSON.parse);
    assert.equal(initial.type,'data');
    assert.ok(chunks.some((chunk) => chunk.type === 'chunk' && JSON.stringify(chunk).includes(learnerId)));
    assert.equal((await get('/api/tutor',cookie)).status,404);
    assert.equal((await get('/curriculum',cookie)).status,404);
  }
  const cookie = await cookieFor(supervisors[0]);
  const activity = learner.collection('activityDays');
  const readActivity = activity.get;
  const gate = Promise.withResolvers();
  t.mock.method(Object.getPrototypeOf(activity), 'get', async function (...args) {
    if (this.path === activity.path) await gate.promise;
    return readActivity.apply(this, args);
  });
  try {
    const report = await send(origin + '/student/' + learnerId + '?date=2026-12-04&days=28', {
      redirect: 'manual', headers: { cookie }, signal: AbortSignal.timeout(10_000)
    });
    assert.equal(report.status, 200);
    assert.match(report.headers.get('cache-control'), /private.*no-store/);
    const stream = report.body.pipeThrough(new TextDecoderStream());
    const reader = stream.getReader();
    let shell = '';
    while (!shell.includes('Loading student activity')) {
      const chunk = await reader.read();
      assert.equal(chunk.done, false, 'expected a loading shell while the activity read is held');
      shell += chunk.value;
    }
    assert.match(shell, /<h1[^>]*>Sample student<\/h1>/);
    assert.match(shell, /name="days" value="28"/);
    assert.doesNotMatch(shell, /score-after-each-round/);
    gate.resolve();
    let page = shell;
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      page += chunk.value;
    }
    assert.match(page, /score-after-each-round/);
  } finally {
    gate.resolve();
  }
  const legacy = await get('/supervisor/' + learnerId + '?date=2026-12-04&days=28', cookie);
  assert.equal(legacy.status, 308);
  assert.equal(legacy.headers.get('location'), '/student/' + learnerId + '?date=2026-12-04&days=28');
  assert.equal((await get('/student/unknown-' + randomUUID(), cookie)).status, 404);
  const url = '/student/' + learnerId + '/problem/score-after-each-round?event=saved-example';
  const data = await get(url.replace('?', '/__data.json?'), cookie);
  assert.match(await data.text(), /print\(42\)/);
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  for (const width of [390, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    try {
      await context.addCookies([{ name: '__Host-bio_supervisor_session', value: cookie.split('=')[1], url: origin.replace('http:', 'https:') + '/', secure: true, httpOnly: true }]);
      const page = await context.newPage();
      await page.addInitScript(() => {
        window.replayShifts = [];
        new PerformanceObserver((list) => window.replayShifts.push(...list.getEntries().filter((entry) =>
          !entry.hadRecentInput && entry.sources.some((source) => source.node instanceof Element &&
            source.node.closest('h1, .review header, .desk > article'))).map((entry) => entry.value)))
          .observe({ type: 'layout-shift', buffered: true });
      });
      const replayGate = Promise.withResolvers();
      const opened = Promise.withResolvers();
      const activityRef = learner.collection('activityEvents');
      const queryProto = Object.getPrototypeOf(activityRef.where('resource', 'in', ['score-after-each-round']));
      const queryGet = queryProto.get;
      queryProto.get = async function (...args) {
        if (this._queryOptions?.collectionId === 'activityEvents') { opened.resolve(); await replayGate.promise; }
        return queryGet.apply(this, args);
      };
      try {
        await page.goto(origin + url, { waitUntil: 'commit' });
        const heading = page.getByRole('heading', { name: 'Running Sum of 1d Array', exact: true });
        const back = page.getByRole('link', { name: 'Sample student' });
        await heading.waitFor();
        await opened.promise;
        await page.getByText('Loading history', { exact: true }).waitFor();
        await page.evaluate(() => document.fonts.ready);
        const before = await back.boundingBox();
        const statement = page.getByRole('heading', { name: 'Problem statement' });
        const statementBefore = await statement.boundingBox();
        await page.evaluate(() => { window.replayShifts = []; });
        replayGate.resolve();
        const slider = page.getByRole('slider', { name: 'Timeline' });
        await slider.waitFor();
        assert.equal(await slider.inputValue(), '1');
        assert.equal(await page.locator('.selected p').first().textContent(), 'Accepted · 5/5 tests passed');
        assert.equal(await page.getByText('print(42)', {exact:true}).isVisible(), true);
        assert.deepEqual(await back.boundingBox(), before);
        assert.deepEqual(await statement.boundingBox(), statementBefore);
        assert.deepEqual(await page.evaluate(() => window.replayShifts), []);
        await slider.focus();
        await page.keyboard.press('ArrowRight');
        await page.getByText('Can I check the initial score?').waitFor();
        assert.equal(await page.getByText('Which round changes the total first?').count(), 0);
        await page.keyboard.press('ArrowRight');
        await page.getByText('Which round changes the total first?').waitFor();
        await page.keyboard.press('Home');
        await page.getByText('print(4)', {exact:true}).waitFor();
      } finally {
        replayGate.resolve();
        queryProto.get = queryGet;
      }
    } finally { await context.close(); }
  }
  assert.equal((await get('/practice/score-after-each-round', cookie)).status,404);
});
