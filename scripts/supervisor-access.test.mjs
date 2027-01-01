import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { realpath } from 'node:fs/promises';
import test from 'node:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const supervisors = ['first@example.test', 'second@example.test'];

function textContrast(locator) {
  return locator.evaluate((element) => {
    const canvas = new OffscreenCanvas(1, 1);
    const context = canvas.getContext('2d');
    function rgba(color) {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    }
    function luminance(channels) {
      const [red, green, blue] = channels.slice(0, 3).map((channel) => {
        const value = channel / 255;
        return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
      });
      return .2126 * red + .7152 * green + .0722 * blue;
    }
    for (let layer = element; layer; layer = layer.parentElement) {
      const background = rgba(getComputedStyle(layer).backgroundColor);
      if (background[3] !== 255) continue;
      const colors = [luminance(background), luminance(rgba(getComputedStyle(element).color))];
      return (Math.max(...colors) + .05) / (Math.min(...colors) + .05);
    }
    return 0;
  });
}

test('supervisor HTML and page data require the separate verified Google session', {
  skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a loopback emulator.'
}, async (t) => {
  assert.match(emulator, /^(?:localhost|127\.0\.0\.1|\[::1\]):\d+$/);
  Object.assign(process.env,{ SUPERVISOR_APP:'1', SUPERVISOR_EMAILS:supervisors.join(','), GCP_PROJECT_ID:'demo-bio-threads', FIRESTORE_DATABASE_ID:'supervisor-reports-test', FIREBASE_AUTH_API_KEY:'synthetic-fixture', SUPERVISOR_SESSION_SECRET:randomUUID() });
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const kid = randomUUID();
  const key = { ...await exportJWK(publicKey), kid, alg:'RS256' };
  const send = globalThis.fetch;
  const googleKeys = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
  t.mock.method(globalThis,'fetch',(input, init) => String(input?.url ?? input) === googleKeys ? Response.json({keys:[key]}) : send(input,init));
  const vite = await createServer({mode:'test',logLevel:'error',server:{host:'127.0.0.1',port:0,ws:false,
    fs:{allow:[process.cwd(), await realpath('node_modules')]}}});
  t.after(() => vite.close());
  await vite.listen();
  const origin = 'http://127.0.0.1:' + vite.httpServer.address().port;
  const get = (path, cookie = '') => send(origin + path,{redirect:'manual',headers:{cookie}});
  const { getFirestore, learnerDocument } = await vite.ssrLoadModule('/src/lib/server/firestore.ts');
  const learnerId = randomUUID();
  const db = getFirestore();
  t.after(() => db.terminate());
  const learner = learnerDocument(db, learnerId);
  await learner.set({ identity: { uid: learnerId, name: 'Sample student', lastOffsetMinutes: 0 }, streakCredits: { '2026-12-05': { reason: 'Runner unavailable' } } });
  const recordedAt = '2026-12-04T12:00:00.000Z';
  await learner.collection('attempts').doc('example').set({ attemptId: 'example', questionId: 'score-after-each-round',
    recordedAt, passed: true, passedCases: 5, totalCases: 5, utcOffsetMinutes: 0 });
  await learner.collection('submissionCode').doc('example').set({ text: 'print(42)' });
  await learner.collection('activityEvents').doc('edit-example').set({ id:'edit-example', kind:'edit', at:Date.parse(recordedAt) - 1200,
    localDate: '2026-12-04', offsetMinutes: 0, resource: 'score-after-each-round', operations: 2, snapshot: { text: 'print(4)' } });
  await learner.collection('activityEvents').doc('run-without-ask').set({ id:'run-without-ask', kind:'run', at:Date.parse(recordedAt),
    localDate:'2026-12-04', offsetMinutes:0, resource:'cut-and-deal', outcome:'passed', cases:1, failedCases:0, snapshot:{text:'print(7)'} });
  for (const resource of ['deck-translator', 'nested-lookup']) {
    await learner.collection('activityEvents').doc('run-' + resource).set({ id: 'run-' + resource, kind:'run',
      at:Date.parse(recordedAt), localDate:'2026-12-04', offsetMinutes:0, resource, outcome:'passed' });
  }
  const ask = learner.collection('askScopes').doc(Buffer.from('exercise/score-after-each-round').toString('base64url'));
  const thread = ask.collection('threads').doc('explanation');
  const attachedCode = 'print(total(0))';
  const runOutput = `Example 1: error\nTraceback (most recent call last):\n  File "solution.py", line 1, in <module>\n    ${attachedCode}\nTypeError: 'list' object is not callable`;
  await thread.set({ id:'explanation', updatedAt: Date.parse(recordedAt) + 2500, turnCount: 1 });
  await thread.collection('turns').doc('example').set({ id:'example', sequence:1,
    request:{text:'Why did this run fail?', code:attachedCode, runOutput},
    reply:'What does `total(0)` ask Python to do?', status:'answered', createdAt: Date.parse(recordedAt) + 1000, answeredAt: Date.parse(recordedAt) + 2500 });
  const { feedbackItems, feedbackThemes } = await vite.ssrLoadModule('/src/lib/server/feedback-store.ts');
  const feedbackId = randomUUID();
  const feedbackText = 'The score was difficult to find in fixture ' + feedbackId.slice(0, 8) + '.';
  const themeTitle = 'Finding the score ' + feedbackId.slice(0, 8);
  const report = feedbackItems(db).doc(feedbackId);
  await report.set({ id: feedbackId, learnerId, scope:'exercise/score-after-each-round', threadId:'explanation', turnId:'example',
    at:Date.parse(recordedAt), kind:'usability', summary:feedbackText, themeId:null });
  const workerToken = await new SignJWT({}).setProtectedHeader({alg:'RS256'}).setIssuedAt().setExpirationTime('5m').sign(privateKey);
  const oldToken = process.env.VERCEL_OIDC_TOKEN;
  process.env.VERCEL_OIDC_TOKEN = workerToken;
  t.after(() => { if (oldToken === undefined) delete process.env.VERCEL_OIDC_TOKEN; else process.env.VERCEL_OIDC_TOKEN = oldToken; });
  const themeId = randomUUID();
  let starts = 0, reviewRequests = 0;
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const target = String(input?.url ?? input);
    if (target === googleKeys) return Response.json({keys:[key]});
    if (target === 'https://bio.eviworld.com/api/recommendations/refresh') {
      assert.equal(init.method, 'POST');
      assert.equal(init.headers.authorization, 'Bearer ' + workerToken);
      assert.deepEqual(JSON.parse(init.body), { uid: learnerId });
      if (++reviewRequests === 1) return new Response(null, { status: 503 });
      await recommendationRef.collection('jobs').doc('refresh').set({
        pending:true, qualityPending:true, qualityUntil:Date.now() + 60_000, workUntil:Date.now() + 60_000
      });
      await recommendationRef.update({ revision: 'refresh', pending:true });
      return new Response(null, { status:202 });
    }
    if (target !== 'https://bio.eviworld.com/api/feedback/summarize') return send(input, init);
    assert.equal(init.method, 'POST');
    assert.equal(init.headers.authorization, 'Bearer ' + workerToken);
    starts++;
    await feedbackThemes(db).doc(themeId).set({ id:themeId, title:themeTitle, finding:'The score was hard to find.',
      nextStep:'Check the score placement.', reports:1, students:1, updatedAt:Date.now() });
    await report.update({ themeId });
    return Response.json({ status: 'queued' }, { status:202 });
  });
  async function cookieFor(email) {
    const jwt = await new SignJWT({email,email_verified:true,auth_time:Math.floor(Date.now()/1000)-1,firebase:{sign_in_provider:'google.com'}})
      .setProtectedHeader({kid,alg:'RS256'}).setIssuer('https://securetoken.google.com/bio-neolab').setAudience('bio-neolab')
      .setSubject('local-test-supervisor').setIssuedAt().setExpirationTime('15m').sign(privateKey);
    return '__Host-bio_supervisor_session=' + jwt;
  }
  const unrelated = await cookieFor('other@example.test');
  const cookie = await cookieFor(supervisors[0]);
  for (const retired of ['/supervisor?date=2026-12-04', '/supervisor/__data.json', '/supervisor/sign-in',
    '/supervisor/' + learnerId + '?date=2026-12-04&days=28', '/supervisor/' + learnerId + '/__data.json']) {
    for (const session of ['', cookie]) assert.equal((await get(retired, session)).status,404,retired);
  }
  const signedOutPage = await get('/sign-in');
  assert.equal(signedOutPage.status,200);
  assert.match(await signedOutPage.text(),/Sign in with Google/);
  const studentTarget = '/student/' + learnerId + '?days=28';
  const signedInRedirect = await get('/sign-in?' + new URLSearchParams({ next:studentTarget }),cookie);
  assert.equal(signedInRedirect.status,303);
  assert.equal(signedInRedirect.headers.get('location'),studentTarget);
  for (const cookie of ['',unrelated,'bio_session=unrelated-learner-session']) {
    const shell = await get('/',cookie);
    assert.equal(shell.status,303);
    const signIn = new URL(shell.headers.get('location'),origin);
    assert.equal(signIn.pathname,'/sign-in');
    assert.equal(signIn.searchParams.get('next'),'/');
    for (const url of ['/__data.json','/feedback/__data.json','/student/example/__data.json','/student/example/problem/score-after-each-round/__data.json']) {
      const response = await get(url,cookie);
      const body = await response.json();
      assert.equal(body.type,'redirect');
      assert.match(body.location,/^\/sign-in\?/);
    }
  }
  for (const email of supervisors) {
    const cookie = await cookieFor(email);
    const response = await get('/',cookie);
    assert.equal(response.status,200);
    assert.match(response.headers.get('cache-control'),/private.*no-store/);
    assert.match(response.headers.get('set-cookie'), /Max-Age=604800/);
    const html = await response.text();
    assert.match(html, /Loading students/);
    assert.doesNotMatch(html, /BIO practice/);
    const data = await get('/__data.json',cookie);
    const [initial, ...chunks] = (await data.text()).trim().split('\n').map(JSON.parse);
    assert.equal(initial.type,'data');
    assert.ok(chunks.some((chunk) => chunk.type === 'chunk' && JSON.stringify(chunk).includes(learnerId)));
    assert.equal((await get('/api/tutor',cookie)).status,404);
    assert.equal((await get('/api/feedback/summarize',cookie)).status,404);
    assert.equal((await get('/curriculum',cookie)).status,404);
  }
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
    assert.doesNotMatch(shell, /edit-example/);
    gate.resolve();
    let page = shell;
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      page += chunk.value;
    }
    assert.match(page, /edit-example/);
  } finally {
    gate.resolve();
  }
  assert.equal((await get('/student/unknown-' + randomUUID(), cookie)).status, 404);
  const url = '/student/' + learnerId + '/problem/score-after-each-round?event=saved-example';
  const data = await get(url.replace('?', '/__data.json?'), cookie);
  assert.match(await data.text(), /print\(42\)/);
  const { recommendationDocument, recommendationJobKey } = await vite.ssrLoadModule('/src/lib/server/recommendation-store.ts');
  const { curriculumVersion } = await vite.ssrLoadModule('/src/lib/curriculum/round-one/index.ts');
  const { sessionAnalysisVersion } = await vite.ssrLoadModule('/src/lib/progress/session-analysis.ts');
  const observation = {
    comparison: 'observation',
    text: 'The accepted submission carries a total across multiple inputs.',
    evidence: [
      { problemId:'score-after-each-round', event:'saved-example', at:recordedAt, label:'Accepted submission' },
      { problemId:'cut-and-deal', event:'run-without-ask', at:recordedAt, label:'Practice run' },
      { problemId:'paper-2022-q1b', event:'written-example', at:recordedAt, label:'Written answer' }
    ]
  };
  const nextCheck = {
    questionId:'cut-and-deal',
    successCheck:'Predict the order for two rounds, then check it against the program.',
    ifBlocked:'Write down the state before and after the first round.'
  };
  const recommendation = {
    curriculumVersion, questionId:nextCheck.questionId, reason:'Select a fresh state-tracing exercise.', basedOnAttemptId:'example',
    updatedAt:recordedAt, source:'model', picks:[nextCheck.questionId, 'counter-queue', 'safe-regions'],
    focus:'State updates', rationale:'Use another context.',
    analysis:{
      version:sessionAnalysisVersion, coaching:'probe',
      covered:{ from:recordedAt, to:recordedAt, coding:1, written:1, ask:0 },
      observation, nextCheck
    }
  };
  const recommendationRef = recommendationDocument(db, recommendationJobKey(learnerId));
  const currentHeader = { curriculumVersion, recommendation, pending:false, revision:'example', analysisVersion:sessionAnalysisVersion,
    latest:(await learner.collection('attempts').doc('example').get()).data() };
  await recommendationRef.set(currentHeader);
  const gapAt = Date.parse('2026-12-06T15:00:00Z');
  const gapThread = learner.collection('askScopes').doc(Buffer.from('exercise/display-reading').toString('base64url'))
    .collection('threads').doc('saved-conversation');
  await gapThread.set({ id:gapThread.id, updatedAt:gapAt, turnCount:1 });
  const { reviewContext } = await vite.ssrLoadModule('/src/lib/components/quality/review-context.ts');
  const reviewedCode = 'n = input()\ni = 0\nwhile i < 1:\n    print(n)\n    i += 1';
  const attachedNote = 'The reading only needs to be printed once.';
  const explanation = 'The loop executes once, so one print call has the same effect.';
  const reviewAttachment = reviewContext(reviewedCode, { status: 'ready', review: { note:attachedNote }, detail: {
    changes: [{ from:2, to:5, aspect:'readability', explanation, after:'print(n)' }]
  } }, 6, 2);
  await gapThread.collection('turns').doc('saved-question').set({ id:'saved-question', sequence:1, createdAt:gapAt,
    request:{ text:'Why is the while loop unnecessary?', code:reviewedCode, reviewContext:reviewAttachment, utcOffsetMinutes:0 }, status:'failed' });
  // The timeline spans days and the old 120-event page boundary. Large
  // snapshots must be fetched on demand without constraining event selection.
  const replayId = randomUUID();
  const long = learnerDocument(db, replayId);
  const seeds = db.batch();
  seeds.set(long, { identity: { uid:replayId, name:'Long history', lastOffsetMinutes:0 } });
  const days = ['2026-12-03', '2026-12-07'];
  const at = i => Date.parse(days[Number(i >= 80)] + 'T12:00:00Z') + i * 10_000;
  const historyCode = i => '# Draft ' + i + '\n' + 'x'.repeat(5800);
  for (let i = 0; i < 150; ++i) {
    const id = 'edit-' + i;
    seeds.set(long.collection('activityEvents').doc(id), { id, at: at(i), kind:i === 149 ? 'run' : 'edit',
      localDate: days[Number(i >= 80)], offsetMinutes:0, resource:'practice:longest-run', snapshot:{ text:historyCode(i) } });
  }
  const conversations = long.collection('askScopes').doc(Buffer.from('exercise/longest-run').toString('base64url')).collection('threads');
  const askAt = (session, index, i) => {
    const t = conversations.doc(session);
    seeds.set(t, { id:session, updatedAt:at(i) + 2000, turnCount:index });
    seeds.set(t.collection('turns').doc('turn-' + i), { id:'turn-' + i, sequence:index, createdAt:at(i) + 1000, answeredAt:at(i) + 2000,
      status:'answered', request:{ text:'Question ' + i, code:'draft_' + i }, reply:'Reply ' + i });
  };
  askAt('one', 1, 0);
  askAt('one', 2, 145);
  askAt('two', 1, 146);
  await seeds.commit();
  const historyPath = '/student/' + replayId + '/history/longest-run?event=edit-0';
  assert.equal((await get(historyPath)).status, 303);
  assert.equal((await get(historyPath.replace('longest-run','next-ticket'), cookie)).status, 404);
  assert.equal((await get(historyPath.replace(replayId,learnerId), cookie)).status, 404);
  const historyResult = await get(historyPath, cookie);
  assert.match(historyResult.headers.get('cache-control'), /private.*no-store/);
  assert.deepEqual(await historyResult.json(), { snapshot:{text:historyCode(0)} });
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  for (const width of [390, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    try {
      await context.addCookies([{ name: '__Host-bio_supervisor_session', value: cookie.split('=')[1], url: origin.replace('http:', 'https:') + '/', secure: true, httpOnly: true }]);
      const firstTab = await context.newPage();
      await firstTab.goto(origin + '/');
      await firstTab.getByRole('heading', { name:'Students', exact:true }).waitFor();
      const [session] = (await context.cookies(origin)).filter(({ name }) => name === '__Host-bio_supervisor_session');
      const remaining = session.expires - Date.now() / 1000;
      assert.ok(remaining > 604750 && remaining <= 604801, 'server issues a persistent seven-day cookie');
      assert.equal(session.httpOnly,true);
      assert.equal(session.secure,true);
      await firstTab.close();
      const page = await context.newPage();
      await page.goto(origin + '/');
      await page.getByRole('heading', { name:'Students', exact:true }).waitFor();
      assert.equal(new URL(page.url()).pathname,'/');
      const askMessages = page.getByRole('region', {name:'Ask conversations'});
      const noMessages = askMessages.getByText('No Ask messages recorded.', {exact:true});
      const assertNoAskMessages = async () => {
        await noMessages.waitFor();
        assert.equal(await askMessages.getByRole('listitem').count(), 0);
      };
      await page.goto(origin + '/feedback');
      if (width === 390) {
        await page.getByText(feedbackText).waitFor();
        const run = page.getByRole('button', {name:'Summarize new feedback'});
        assert.equal(await run.isEnabled(), true);
        await run.click();
      }
      await page.getByRole('link', { name:themeTitle, exact:true }).click();
      await page.getByRole('heading', {name:'Source reports'}).waitFor();
      assert.match(await page.getByRole('link', {name:'View Ask message'}).getAttribute('href'), /exercise|problem\/score-after-each-round\?event=ask-example/);
      assert.equal(starts, 1);
      await page.addInitScript(() => {
        window.replayShifts = [];
        new PerformanceObserver((list) => window.replayShifts.push(...list.getEntries().filter((entry) =>
          !entry.hadRecentInput && entry.sources.some((source) => source.node instanceof Element &&
            source.node.closest('h1, .review header, .desk > article, .shell, .day-head, .streaks .heading'))).map((entry) => entry.value)))
          .observe({ type: 'layout-shift', buffered: true });
      });
      const roster = db.collection('tutorLearners');
      const collection = Object.getPrototypeOf(roster);
      const list = collection.listDocuments;
      const rosterGate = Promise.withResolvers();
      collection.listDocuments = async function (...args) {
        if (this.path === roster.path) await rosterGate.promise;
        return list.apply(this, args);
      };
      try {
        await page.goto(origin + '/?date=2026-11-01', { waitUntil:'commit' });
        await page.getByText('Loading students', { exact:true }).waitFor();
        await page.evaluate(() => document.fonts.ready);
        const title = page.getByRole('heading', { name:'Students', exact:true });
        const navigation = page.getByRole('link', { name:'BIO supervisor home' });
        assert.equal(await navigation.getAttribute('href'), '/');
        const before = await Promise.all([title.boundingBox(), navigation.boundingBox()]);
        await page.evaluate(() => { window.replayShifts = []; });
        rosterGate.resolve();
        const row = page.getByRole('list', { name:'Students' }).locator('a[href="/student/' + learnerId + '"]');
        await row.waitFor();
        assert.equal(await page.locator('input[type=date]').count(), 0);
        assert.equal(await row.getAttribute('href'), '/student/' + learnerId);
        assert.match(await row.innerText(), /Q1\s*0\/12/); // A preparatory exercise alone does not establish the topic.
        const rosterXp = row.locator('.measure').filter({ has:page.getByText('XP', { exact:true }) }).locator('strong');
        assert.equal(await rosterXp.textContent(), '1');
        for (const colorScheme of ['light', 'dark']) {
          await page.emulateMedia({ colorScheme });
          assert.ok(await textContrast(rosterXp) >= 4.5, `roster XP contrast at ${width}px in ${colorScheme} mode`);
        }
        assert.deepEqual(await Promise.all([title.boundingBox(), navigation.boundingBox()]), before);
        assert.deepEqual(await page.evaluate(() => window.replayShifts), []);
        assert.equal(await row.evaluate((element) => element.scrollWidth <= element.clientWidth), true);
      } finally {
        rosterGate.resolve();
        collection.listDocuments = list;
      }
      const dayGate = Promise.withResolvers();
      const activityGet = collection.get;
      collection.get = async function (...args) {
        if (this.path === activity.path) await dayGate.promise;
        return activityGet.apply(this, args);
      };
      try {
        await page.goto(origin + '/student/' + learnerId + '?date=2026-12-05', { waitUntil:'commit' });
        const streak = page.getByRole('region', { name:'Streaks' });
        const loading = page.getByText('Loading student activity', {exact:true});
        const dateInput = page.getByLabel('Report date', { exact: true });
        const xp = page.locator('.profile-xp');
        const title = page.getByRole('heading', { name:'Sample student', exact:true });
        const students = page.getByRole('link', { name:'Students', exact:true }).last();
        assert.equal(await students.getAttribute('href'), '/');
        await loading.waitFor();
        assert.equal(await xp.getAttribute('aria-busy'), 'true');
        await page.evaluate(() => document.fonts.ready);
        const heading = streak.getByRole('heading', {name:'Streaks'});
        const fixed = [heading, dateInput, xp, title, students];
        const before = await Promise.all(fixed.map((locator) => locator.boundingBox()));
        await page.evaluate(() => { window.replayShifts = []; });
        dayGate.resolve();
        await streak.getByText('Streak credited', {exact:true}).waitFor();
        await page.getByRole('region', { name:'Feedback from Ask' }).getByText(feedbackText).waitFor();
        assert.match(await streak.innerText(), /Day streak\s+2/);
        assert.match(await streak.innerText(), /Week streak\s+1/);
        assert.match(await xp.innerText(), /Total XP\s+1/);
        assert.equal(await xp.getAttribute('aria-busy'), 'false');
        assert.equal(await streak.getByRole('link', {name:/Sat,? 5 Dec · Streak credited/i}).getAttribute('aria-current'), 'date');
        const after = await Promise.all(fixed.map((locator) => locator.boundingBox()));
        for (const [index, box] of after.entries()) {
          assert.ok(box && before[index]);
          for (const axis of ['x','y','width','height']) assert.ok(Math.abs(box[axis] - before[index][axis]) < 1);
        }
        const shift = await page.evaluate(() => window.replayShifts.reduce((total, value) => total + value, 0));
        assert.ok(shift < .001, 'the report controls have no visible shift during loading');
        for (const colorScheme of ['light', 'dark']) {
          await page.emulateMedia({ colorScheme });
          for (const item of ['dt', 'dd']) {
            assert.ok(await textContrast(xp.locator(item)) >= 4.5, `student XP contrast at ${width}px in ${colorScheme} mode`);
          }
        }
      } finally {
        dayGate.resolve();
        collection.get = activityGet;
      }

      const review = page.getByRole('region', { name:'Learning review' });
      const judgment = review.getByText(observation.text, { exact:true });
      const nextProblems = review.getByRole('region', { name:'Next problems', exact:true });
      const evidence = review.getByRole('region', { name:'What the work shows', exact:true });
      const coding = page.getByRole('region', { name:'Round One progress', exact:true });
      const trackCoverage = number => coding.locator('details[data-track="' + number + '"]');
      const topicCoverage = coding.locator('[data-topic="1.01"]');
      const coverageToggle = trackCoverage(1).locator(':scope > summary');
      const questions = learner.collection('questions');
      const progressGate = Promise.withResolvers();
      const readQuestions = collection.get;
      collection.get = async function (...args) {
        if (this.path === questions.path) await progressGate.promise;
        return readQuestions.apply(this, args);
      };
      try {
        await page.goto(origin + '/student/' + learnerId + '?date=2026-12-04', { waitUntil:'commit' });
        await review.getByText('Loading learning review', { exact:true }).waitFor();
        await coding.getByText('Loading coding progress', { exact:true }).waitFor();
        const controls = [
          page.getByRole('link', { name:'BIO supervisor home' }),
          page.getByRole('heading', { name:'Sample student', exact:true }),
          page.getByLabel('Report date', { exact:true })
        ];
        await page.getByRole('region', { name:'Timeline', exact:true }).waitFor();
        await page.evaluate(() => document.fonts.ready);
        const before = await Promise.all(controls.map((locator) => locator.boundingBox()));
        await page.evaluate(() => { window.replayShifts = []; });
        progressGate.resolve();
        await judgment.waitFor();
        assert.deepEqual(await Promise.all(controls.map((locator) => locator.boundingBox())), before);
        assert.deepEqual(await page.evaluate(() => window.replayShifts), []);
      } finally {
        progressGate.resolve();
        collection.get = readQuestions;
      }
      assert.ok(await nextProblems.isVisible());
      assert.equal(await nextProblems.getByRole('listitem').count(), 3);
      assert.equal(await nextProblems.getByText(recommendation.rationale, { exact:true }).count(), 1);
      assert.ok(await nextProblems.getByText(nextCheck.successCheck, { exact:true }).isVisible());
      assert.ok(await nextProblems.getByText(nextCheck.ifBlocked, { exact:true }).isVisible());
      assert.equal(await evidence.getByText(observation.text, { exact:true }).count(), 1);
      assert.equal(await evidence.getByRole('link', { name:/Cut and deal.*Practice run/i }).getAttribute('href'),
        '/student/' + learnerId + '/problem/cut-and-deal?event=run-without-ask&date=2026-12-04');
      const acceptance = evidence.getByRole('link', { name:/Running Sum of 1d Array.*Accepted submission/i });
      assert.equal(await acceptance.getAttribute('href'), url + '&date=2026-12-04');
      assert.equal(await evidence.getByRole('link', { name:/Decrypt.*Written answer/i }).locator('[data-rating]').innerText(), '1100');
      for (const region of [nextProblems, evidence]) {
        for (const link of await region.getByRole('link').all()) {
          const rating = link.locator('[data-rating]');
          assert.ok(await rating.isVisible());
          assert.match(await rating.innerText(), /^[0-9]+$/);
          assert.match(await link.locator('[data-difficulty]').innerText(), /^[EMH]$/);
        }
      }
      await coding.getByText('0 coding problems solved', { exact:true }).waitFor();
      await coding.getByText('No timed papers yet.', {exact:true}).waitFor();
      for (const [number, total] of [[1,12],[2,13],[3,12]]) {
        const track = trackCoverage(number);
        assert.equal(await track.getByText(`0 / ${total}`, { exact:true }).isVisible(), true);
        assert.equal(await track.locator('[data-topic]').count(), total);
      }
      await coverageToggle.click();
      await topicCoverage.getByText('Scanning, counting and sets', { exact:true }).waitFor();
      await topicCoverage.locator('summary').click();
      const firstCheck = topicCoverage.locator('.evidence').filter({ hasText:'Next check' }).getByRole('link').first();
      await firstCheck.waitFor();
      assert.ok(await firstCheck.locator('[data-rating]').isVisible());
      assert.ok(await firstCheck.locator('[data-difficulty]').isVisible());
      const nominatedProblem = nextProblems.getByRole('link', { name:/^Cut and deal/ });
      assert.equal(await nominatedProblem.getAttribute('href'), '/student/' + learnerId + '/problem/cut-and-deal?date=2026-12-04');
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        const typography = await judgment.evaluate((element) => {
          function font(node) {
            const { fontFamily, fontSize, fontWeight } = getComputedStyle(node);
            return { fontFamily, fontSize, fontWeight };
          }
          return {
            summary: font(element), body: font(document.body), heading: font(document.getElementById('learning-review'))
          };
        });
        assert.deepEqual(typography.summary, typography.body, `summary uses body typography at ${width}px in ${colorScheme} mode`);
        assert.notEqual(typography.summary.fontFamily, typography.heading.fontFamily);
        for (const locator of [judgment, acceptance, nominatedProblem,
          ...await review.locator('[data-rating]').all(), ...await review.locator('[data-difficulty]').all(),
          nextProblems.getByText(nextCheck.successCheck, { exact:true }), coverageToggle,
          topicCoverage.getByText('Scanning, counting and sets', { exact:true }), firstCheck, coding.getByText('0 coding problems solved', { exact:true }),
          coding.getByText('Q1', { exact:true }).first(), trackCoverage(1).getByText('0 / 12', { exact:true })]) {
          assert.ok(await textContrast(locator) >= 4.5, `review text contrast at ${width}px in ${colorScheme} mode`);
        }
      }
      assert.ok(await topicCoverage.evaluate((element) => element.scrollWidth <= element.clientWidth));
      await coverageToggle.click();
      assert.ok(await review.evaluate((element) => element.scrollWidth <= element.clientWidth));
      const timeline = page.getByRole('region', { name:'Timeline', exact:true });
      const submission = timeline.getByRole('listitem').filter({ hasText:'Accepted submission' });
      const problemLink = submission.getByRole('link', { name:'Running Sum of 1d Array' });
      await problemLink.waitFor();
      const easyBadge = problemLink.locator('[data-difficulty="Easy"]');
      const compactRating = problemLink.locator('[data-rating="800"]');
      assert.equal(await easyBadge.textContent(), 'E');
      assert.equal(await compactRating.innerText(), '800');
      assert.ok(await easyBadge.isVisible() && await compactRating.isVisible());
      if (width === 1280) {
        const tooltip = submission.locator('[role="tooltip"]');
        assert.equal(await problemLink.getAttribute('aria-describedby'), await tooltip.getAttribute('id'));
        await tooltip.waitFor({ state:'hidden' });
        await easyBadge.hover();
        await tooltip.waitFor();
        assert.match(await tooltip.innerText(), /Easy[\s\S]*Direct implementation or a short trace\.[\s\S]*Carry a running total/);
        await timeline.getByRole('heading', { name:'Timeline' }).hover();
        await tooltip.waitFor({ state:'hidden' });
        await problemLink.focus();
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Tab');
        assert.equal(await problemLink.evaluate((element) => element === document.activeElement), true);
        await tooltip.waitFor();
        await page.keyboard.press('Escape');
        await tooltip.waitFor({ state:'hidden' });
        for (const colorScheme of ['light', 'dark']) {
          await page.emulateMedia({ colorScheme });
          for (const [difficulty, short] of [['Easy', 'E'], ['Medium', 'M'], ['Hard', 'H']]) {
            const badge = timeline.locator('[data-difficulty="' + difficulty + '"]').first();
            assert.equal(await badge.textContent(), short);
            assert.ok(await textContrast(badge) >= 4.5, `${difficulty} badge contrast in ${colorScheme} mode`);
          }
          assert.ok(await textContrast(compactRating) >= 4.5, `timeline rating contrast in ${colorScheme} mode`);
        }
      } else {
        await problemLink.click();
        await page.locator('.review header [data-difficulty="Easy"]').waitFor();
      }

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
        const difficulty = page.locator('.review header [data-difficulty="Easy"]');
        const rating = page.locator('.review header [data-rating="800"]');
        assert.equal(await difficulty.textContent(), 'Easy');
        assert.equal(await difficulty.isVisible(), true);
        assert.ok(await rating.isVisible());
        assert.equal(await rating.innerText(), '800');
        const difficultyNote = page.locator('.review header .difficulty-note');
        assert.deepEqual(await difficultyNote.allTextContents(), ['Each round has one value to add and one total to report.']);
        assert.ok(await difficultyNote.isVisible());
        for (const colorScheme of ['light', 'dark']) {
          await page.emulateMedia({ colorScheme });
          assert.ok(await textContrast(difficulty) >= 4.5, `full difficulty label contrast in ${colorScheme} mode`);
          assert.ok(await textContrast(rating) >= 4.5, `problem rating contrast in ${colorScheme} mode`);
          assert.ok(await textContrast(difficultyNote) >= 4.5, `problem difficulty note contrast at ${width}px in ${colorScheme} mode`);
        }
        await page.evaluate(() => document.fonts.ready);
        const before = await back.boundingBox();
        const noteBefore = await difficultyNote.boundingBox();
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
        assert.deepEqual(await difficultyNote.boundingBox(), noteBefore);
        assert.deepEqual(await statement.boundingBox(), statementBefore);
        assert.deepEqual(await page.evaluate(() => window.replayShifts), []);
        assert.equal(await askMessages.getByRole('listitem').count(), 2, 'a submit link includes the later conversation');
        await slider.focus();
        await page.keyboard.press('ArrowRight');
        await page.getByText('Why did this run fail?', {exact:true}).waitFor();
        assert.equal(await askMessages.locator('.reply').count(), 1, 'an Ask deep link includes the answer');
        assert.equal(await askMessages.locator('[aria-current=true]').count(), 1);
        await askMessages.getByText('Work attached to this message', {exact:true}).click();
        const attachment = askMessages.locator('details[open]');
        await attachment.getByRole('heading', {name:'Run result'}).waitFor();
        assert.deepEqual(await attachment.locator('pre').allTextContents(), [attachedCode, runOutput]);
        await slider.focus();
        await page.keyboard.press('ArrowRight');
        const formatted = askMessages.locator('.reply code');
        await formatted.waitFor();
        assert.equal(await formatted.textContent(), 'total(0)');
        await page.keyboard.press('Home');
        await page.getByText('print(4)', {exact:true}).waitFor();
        assert.equal(await askMessages.getByRole('listitem').count(), 2, 'the oldest checkpoint still shows the complete thread');
      } finally {
        replayGate.resolve();
        queryProto.get = queryGet;
      }
      await page.goto(origin + '/student/' + learnerId + '/problem/cut-and-deal');
      await page.getByText('print(7)', {exact:true}).waitFor();
      await assertNoAskMessages();
      if (width === 1280) {
        const attempt = { attemptId:'example', questionId:'score-after-each-round', recordedAt, passed:true, passedCases:5, totalCases:5 };
        const progress = { [attempt.questionId]: { solved:true, attempts:1, latest:attempt, best:attempt, firstSolved:attempt,
          bestQuality: { gems: 2, attemptId: attempt.attemptId } } };
        await learner.collection('questions').doc(attempt.questionId).set(progress[attempt.questionId]);
        const { chooseNextExercise } = await vite.ssrLoadModule('/src/lib/curriculum/next-exercise.ts');
        const currentChoice = chooseNextExercise(progress, recommendation).question;
        assert.notEqual(currentChoice.id, nextCheck.questionId);
        await page.goto(origin + '/student/' + learnerId + '?date=2026-12-04');
        await nextProblems.getByRole('link').filter({ hasText:currentChoice.title }).waitFor();
        assert.equal(await nextProblems.getByText(nextCheck.successCheck, { exact:true }).count(), 0);
        assert.ok(await judgment.isVisible());
        assert.ok(await review.getByText('Suggestions have been adjusted for current progress.', { exact:true }).isVisible());
        assert.ok(await review.getByText('Review complete', { exact:true }).isVisible());
        await coverageToggle.click();
        await topicCoverage.locator('summary').click();
        const step = topicCoverage.locator('.evidence').filter({ hasText:'Step solved' });
        const stepLink = step.getByRole('link', { name:'Running Sum of 1d Array' });
        await stepLink.waitFor();
        assert.equal(await stepLink.getAttribute('href'), url + '&date=2026-12-04');
        assert.equal(await stepLink.locator('[data-rating]').innerText(), '800');
        assert.match(await step.locator('time').innerText(), /4 Dec 2026.*12:00 UTC/);
        const quality = page.getByRole('region', { name: 'Code quality' });
        await quality.getByText('First solutions reviewed · 0 of 1', { exact:true }).waitFor();
        assert.match(await quality.getByRole('listitem').innerText(), /Original score 2 \/ 3/);
        assert.equal(await quality.getByRole('link', { name:'Running Sum of 1d Array' }).getAttribute('href'), url + '&date=2026-12-04');

        const { addAttempt } = await vite.ssrLoadModule('/src/lib/progress/model.ts');
        const { progressOverview } = await vite.ssrLoadModule('/src/lib/progress/overview.ts');
        for (const [questionId, passed] of [
          ['next-ticket', true], ['vote-cards', true], ['cut-and-deal', true], ['counter-queue', true],
          ['numbered-dial', true], ['closed-landing', true], ['stepping-stones-small', true], ['three-blue-flags', true],
          ['packing-trays', false]
        ]) {
          progress[questionId] = addAttempt(undefined, {
            ...attempt, attemptId: 'coverage-' + questionId, questionId, passed, passedCases: passed ? 5 : 2
          });
          await questions.doc(questionId).set(progress[questionId]);
        }
        const expected = progressOverview(progress, new Date());
        assert.deepEqual([expected.total, expected.solved], [37, 9]);
        assert.equal(expected.solo, 0, 'no independent evidence is recorded for these attempts');
        await page.goto(origin + '/student/' + learnerId + '?date=2026-12-05');
        await coding.getByText('9 coding problems solved', { exact:true }).waitFor();
        assert.equal((await coding.locator('.total').textContent()).replaceAll(' ', ''), expected.covered + '/37');
        for (const track of expected.tracks) {
          const section = trackCoverage(track.number);
          assert.ok(await section.getByText(`${track.covered} / ${track.skills.length}`, { exact:true }).isVisible());
          await section.locator(':scope > summary').click();
          assert.deepEqual((await section.locator('[data-topic] .name').allTextContents()).map(name => name.trim()),
            track.skills.map(({ title }) => title));
        }
        await topicCoverage.locator('summary').click();
        await topicCoverage.getByText('Practised', {exact:true}).first().waitFor();
        assert.ok(await topicCoverage.getByText('0 independent', {exact:true}).isVisible());
        const rounding = coding.locator('[data-topic="1.04"]');
        await rounding.locator('summary').click();
        await rounding.getByText('Attempted', {exact:true}).first().waitFor();
        await coding.getByText('No timed papers yet.', {exact:true}).waitFor();

        const sittingStart = Date.parse(recordedAt) - 60_000;
        await learner.collection('paperSittings').doc('coverage-partial').set({
          year:2024, startedAt:sittingStart, deadline:sittingStart + 180 * 60_000,
          finishedAt:Date.parse(recordedAt), marks:{ q1:5 }
        });
        await page.goto(origin + '/student/' + learnerId + '?date=2026-12-04');
        const marks = coding.getByRole('region', { name:'Timed papers' });
        await marks.getByText('2024 paper', { exact:true }).waitFor();
        const questionMarks = marks.getByRole('list', {name:'Q1 marks by part'});
        assert.match(await questionMarks.innerText(), /\(a\) Code\s+5\/\d+/);
        assert.match(await questionMarks.innerText(), /\(b\) Written\s+Pending/);
        assert.match(await marks.innerText(), /Marking in progress/);
        assert.equal(await marks.getByRole('link').count(), 0, 'No student routes in supervisor paper results');
        assert.doesNotMatch(await marks.innerText(), /0\s*\/| total/u);

        collection.get = async function (...args) {
          if (this.path === questions.path) throw new Error('Progress temporarily unavailable in browser fixture');
          return readQuestions.apply(this, args);
        };
        try {
          await page.goto(origin + '/student/' + learnerId + '?date=2026-12-04');
          await coding.getByText('Coding progress is temporarily unavailable.', { exact:true }).waitFor();
          assert.equal(await coding.getByText(/coding problems solved/).count(), 0);
          assert.ok(await judgment.isVisible());
        } finally {
          collection.get = readQuestions;
        }

        const legacySummary = 'A previous review tied progress to an accepted submission.';
        await recommendationRef.set({ ...currentHeader, pending:true, recommendation:{ ...recommendation, analysis:{ summary:legacySummary } } });
        await page.goto(origin + '/student/' + learnerId + '?date=2026-12-04');
        await review.getByText('Review stalled', { exact:true }).waitFor();
        assert.equal(await review.getByText(legacySummary, { exact:true }).count(), 0);
        assert.equal(await evidence.count(), 0);
      }
      // Use real supervisor routes against the emulator, replacing only the remote workflow.
      await recommendationRef.set(currentHeader);
      const quality = page.getByRole('region', { name:'Code quality' });
      const problemIds = ['next-ticket', 'counter-queue', 'packing-trays', 'letter-recurrence', 'lc-394-decode-string', 'relief-cascade'];
      const reports = learner.collection('codeQuality');
      const note = 'Name the pending actions by their role in the next round.';
      for (const [index, id] of problemIds.entries()) {
        const first = { ...currentHeader.latest, attemptId:'quality-' + id, questionId:id,
          recordedAt:new Date(Date.parse(recordedAt) + (index + 1) * 86400000).toISOString() };
        await questions.doc(id).set({ firstSolved:first, best:first, latest:first, solved:true, attempts:1 });
        if (index === 5) continue;
        await reports.doc(first.attemptId).set({ review:{
          naming:index < 2 ? 'refine' : 'clear', readability:'clear', efficiency:'clear',
          logic:index === 3 ? 'concern' : 'clear', note:'Each event has its own update.'
        } });
      }
      await page.goto(origin + '/student/' + learnerId);
      await quality.getByText('Naming', { exact:true }).waitFor();
      const runReview = review.getByRole('button', {name:'Run review'});
      await runReview.click();
      if (width === 390) {
        await review.getByText(/Could not confirm/).waitFor();
        assert.ok(await judgment.isVisible());
        await review.getByRole('button', { name:'Check status' }).click();
        await runReview.click();
      }
      await review.getByText('Review running', { exact:true }).waitFor();
      assert.ok(await review.getByRole('button', {name:'Review in progress'}).isDisabled());
      assert.ok(await judgment.isVisible());
      await reports.doc('quality-relief-cascade').set({review:{
        naming:'refine', readability:'clear', logic:'clear', efficiency:'clear', note
      }});
      await recommendationRef.collection('jobs').doc('refresh').update({pending:false, qualityPending:false});
      await recommendationRef.update({pending:false});
      await review.getByText('Review complete', { exact:true }).waitFor({timeout:12_000});
      await quality.getByText(note).waitFor();
      assert.ok(await runReview.isEnabled());
      assert.equal(await quality.getByRole('listitem').count(), 5);
      const firstLink = quality.getByRole('link', {name:'Relief cascade', exact:true});
      assert.equal(await firstLink.getAttribute('href'), '/student/' + learnerId + '/problem/relief-cascade?event=saved-quality-relief-cascade&date=2026-12-10');
      for (const colorScheme of ['light','dark']) {
        await page.emulateMedia({colorScheme});
        assert.ok(await quality.evaluate((el) => el.scrollWidth <= el.clientWidth));
        for (const text of [runReview, firstLink, quality.getByText(note), quality.locator('.change').first(),
          quality.locator('.findings .serious').first(), quality.locator('[data-rating]').first(), quality.locator('small').first()]) {
          assert.ok(await textContrast(text) >= 4.5, 'Quality and review text contrast');
        }
      }
      await quality.getByRole('button', {name:/Show all/}).click();
      assert.ok(await quality.getByRole('listitem').count() >= 6);
      await quality.getByRole('combobox').selectOption('Medium');
      assert.equal(await quality.getByText(/A comparison needs four/).count(), 1);
      assert.equal(await quality.locator('[data-difficulty="Easy"]').count(), 0);
      await quality.getByRole('combobox').selectOption('');
      const saved = (await questions.doc('packing-trays').get()).get('firstSolved');
      await learner.collection('attempts').doc(saved.attemptId).set(saved);
      await learner.collection('submissionCode').doc(saved.attemptId).set({ text:'n, c = map(int, input().split())\nq = (n + c - 1) // c\nprint(q)' });
      const reviewLink = quality.getByRole('listitem').filter({ hasText:'Packing trays' }).getByRole('link', { name:'View code review' });
      const reviewHref = await reviewLink.getAttribute('href');
      assert.equal(reviewHref, await quality.getByRole('link', {name:'Packing trays', exact:true}).getAttribute('href') + '&view=quality');
      let generations = 0;
      const reloadGate = Promise.withResolvers();
      const reviewNote = 'Name the result after the trays being counted.';
      const answer = { status:'ready', gems:2, review:{ naming:'refine', readability:'clear', logic:'clear', efficiency:'clear', note:reviewNote },
        detail:{ strength:'The initial count is read once.', check:'Try one full tray.',
          changes:[{ aspect:'naming', explanation:'Name the count by its role.', from:2, to:3, after:'trays = (n + c - 1) // c\nprint(trays)' }] } };
      await page.route('**/problem/packing-trays/quality?*', async route => {
        assert.equal(new URL(route.request().url()).searchParams.get('attempt'), 'quality-packing-trays');
        if (route.request().method() === 'POST') {
          generations++;
          return route.fulfill({ json:answer });
        }
        if (generations === 1) await reloadGate.promise;
        return route.fulfill({ json:{ status:'available', review:answer.review, gems:2 } });
      });
      await reviewLink.click();
      const comparison = page.getByRole('region', { name:'Code review', exact:true });
      const revision = comparison.getByRole('region', { name:'Suggested revision' });
      await revision.waitFor({ timeout:35_000 });
      assert.equal(generations, 1);
      await comparison.getByText('Suggested revision passed all 7 tests.', {exact:false}).waitFor();
      assert.equal(await revision.textContent(), 'n, c = map(int, input().split())\ntrays = (n + c - 1) // c\nprint(trays)');
      assert.equal(await comparison.getByRole('region', { name:'Before' }).textContent(), 'q = (n + c - 1) // c\nprint(q)');
      assert.equal(await comparison.getByRole('region', { name:'Submitted solution' }).textContent(), 'n, c = map(int, input().split())\nq = (n + c - 1) // c\nprint(q)');
      for (const colorScheme of ['light','dark']) {
        await page.emulateMedia({colorScheme});
        assert.ok(await comparison.evaluate(el => el.scrollWidth <= el.clientWidth));
        for (const el of [comparison.getByText('Refine', { exact:true }), comparison.getByText('Clear', { exact:true }).first(),
          revision, comparison.getByText(reviewNote)]) assert.ok(await textContrast(el) >= 4.5);
      }
      await page.reload({ waitUntil:'domcontentloaded' });
      await comparison.getByText('Loading review', {exact:true}).waitFor();
      await page.evaluate(() => document.fonts.ready);
      const controls = [page.getByRole('link', { name:'View problem history' }), page.getByText('Read the problem statement')];
      const positions = await Promise.all(controls.map(el => el.boundingBox()));
      await page.evaluate(() => { window.replayShifts = []; });
      reloadGate.resolve();
      const generate = comparison.getByRole('button', {name:'Generate details'});
      await generate.waitFor({ timeout:35_000 });
      assert.equal(generations, 1, 'reloading does not pay for a second review');
      assert.deepEqual(await page.evaluate(() => window.replayShifts), []);
      assert.deepEqual(await Promise.all(controls.map(el => el.boundingBox())), positions);
      await generate.click();
      await revision.waitFor();
      assert.equal(generations, 2);
      await page.getByRole('link', { name:'View problem history' }).click();
      await page.getByRole('region', { name:'Problem history', exact:true }).getByRole('link', { name:'View code review' }).waitFor();
      await learner.collection('attempts').doc('quality-packing-trays').delete();
      await learner.collection('submissionCode').doc('quality-packing-trays').delete();
      if (width === 390) {
        for (const id of problemIds) {
          await questions.doc(id).delete();
          await reports.doc('quality-' + id).delete();
        }
        await recommendationRef.set(currentHeader);
      }
      await page.goto(origin + '/student/' + learnerId + '?date=2026-12-06');
      const gapTimeline = page.getByRole('region', { name:'Timeline', exact:true });
      const gapNote = gapTimeline.getByText('Run and edit history is unavailable for 6 Dec.');
      await gapNote.waitFor();
      assert.equal(await gapTimeline.getByRole('listitem').count(), 1);
      assert.ok(await gapTimeline.getByText('Saved Ask conversation', { exact:true }).isVisible());
      for (const colorScheme of ['light','dark']) {
        await page.emulateMedia({ colorScheme });
        assert.ok(await textContrast(gapNote) >= 4.5, `missing history notice contrast at ${width}px in ${colorScheme} mode`);
      }
      await gapTimeline.getByRole('link', { name:'Display reading', exact:true }).click();
      await page.waitForURL((url) => url.pathname.endsWith('/problem/display-reading') && url.searchParams.get('event') === 'ask-saved-question');
      const replay = page.getByRole('region', { name:'Problem history', exact:true });
      await replay.getByRole('slider', { name:'Timeline' }).waitFor();
      await askMessages.getByText('Why is the while loop unnecessary?', { exact:true }).waitFor();
      const summary = askMessages.getByText('Code review attached to this message · Lines 2–5', {exact:true});
      await summary.click();
      const excerpt = askMessages.locator('details[open]');
      assert.deepEqual(await excerpt.locator('p').allTextContents(), [attachedNote, explanation]);
      assert.deepEqual(await excerpt.locator('pre').allTextContents(), [reviewedCode.split('\n').slice(1).join('\n'), 'print(n)', reviewedCode]);
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        assert.ok(await textContrast(summary) >= 4.5);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      await page.goto(origin + '/student/' + replayId + '/problem/longest-run?date=2026-12-03&event=ask-turn-0');
      const slider = replay.getByRole('slider', {name:'Timeline'});
      await slider.waitFor();
      assert.equal(await slider.getAttribute('max'), '155');
      assert.equal(await slider.inputValue(), '1');
      const codeView = replay.locator('[aria-labelledby=work-title] pre');
      assert.equal(await codeView.textContent(), historyCode(0));
      assert.equal(await askMessages.getByRole('listitem').count(), 4);
      assert.equal(await askMessages.getByText('Reply 145',{exact:true}).count(), 1);
      assert.match(await askMessages.locator('[aria-current=true]').innerText(), /Question 0/);
      assert.equal(await page.getByRole('link', {name:'Long history'}).getAttribute('href'), '/student/' + replayId + '?date=2026-12-03');
      for (const colorScheme of ['light','dark']) {
        await page.emulateMedia({colorScheme});
        assert.ok(await textContrast(askMessages.locator('.jump-message time').first()) >= 4.5);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      const picker = replay.getByRole('combobox',{name:'Ask conversation'});
      await picker.selectOption('two');
      await askMessages.getByText('Reply 146', {exact:true}).waitFor();
      await codeView.filter({ hasText:'# Draft 146' }).waitFor();
      assert.equal(await slider.inputValue(), '152');
      await page.route('**/history/longest-run?event=edit-149', route =>
        route.fulfill({ status:200, json:{ snapshot:{} } }), { times:1 });
      await slider.focus();
      await page.keyboard.press('End');
      await replay.getByText('Could not load this checkpoint.', {exact:false}).waitFor();
      await replay.getByRole('button', {name:'Try again'}).click();
      await codeView.filter({ hasText:'# Draft 149' }).waitFor();
      assert.equal(await slider.inputValue(), '155');
      assert.equal(await codeView.textContent(), historyCode(149));
      await slider.focus();
      await page.keyboard.press('Home');
      assert.equal(await codeView.textContent(), historyCode(0));
      const latestMessage = askMessages.getByRole('listitem').filter({hasText:'Question 145'});
      await latestMessage.getByText('Work attached to this message').click();
      await latestMessage.getByText('draft_145', {exact:true}).waitFor();
      await latestMessage.getByRole('button').click();
      assert.equal(await slider.inputValue(), '148');
      await codeView.filter({ hasText:'# Draft 145' }).waitFor();
    } finally { await context.close(); }
  }
  assert.equal((await get('/practice/score-after-each-round', cookie)).status,404);
});
