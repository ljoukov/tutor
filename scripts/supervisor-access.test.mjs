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
  let starts = 0;
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const target = String(input?.url ?? input);
    if (target === googleKeys) return Response.json({keys:[key]});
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
  const summary = 'Keep strengthening the move from tracing an update to choosing your own state representation.';
  const strength = {
    title: 'Maintains a running total',
    observation: 'The accepted submission carries a total across multiple inputs.',
    evidence: [{ problemId:'score-after-each-round', event:'saved-example', at:recordedAt, label:'Accepted submission' }]
  };
  const growthEdge = {
    title: 'Test across a change of state',
    observation: 'Identify which data should persist when the active object changes.',
    evidence: [{ problemId:'score-after-each-round', event:'ask-example', at:recordedAt, label:'Ask conversation' }]
  };
  const outlook = {
    title: 'More complex state updates',
    observation: 'A clear trace on a fresh task would support moving to interacting state changes.',
    evidence: strength.evidence
  };
  const pattern = {
    comparison:'across-problems',
    title:'State and output ordering',
    observation:'A running value and an ordered sequence place different demands on what must survive one operation.',
    nextCheck:'Have the student predict the next two outputs from a fresh sequence before writing code.',
    evidence:[...strength.evidence, { problemId:'cut-and-deal', event:'run-without-ask', at:recordedAt, label:'Practice run' }]
  };
  const probe = {
    questionId:'cut-and-deal',
    why:'A new context tests the ability to track which state changes on each step.',
    successCheck:'Predict the order for two rounds, then check it against the program.',
    ifReady:'Add a case where the input is shorter than the number of moves.',
    ifBlocked:'Write down the state before and after the first round.'
  };
  const plan = {
    extend:{
      topicId:'grid-rules',
      why:'Use the state updates from the card simulation to reason about positions on a grid.',
      milestone:'Predict the next grid after two updates and verify it on a fresh example.',
      evidence:[{ problemId:'cut-and-deal', event:'run-without-ask', at:recordedAt, label:'Practice run' }]
    },
    introduce:[
      {
        topicId:'scan-input',
        why:'Start with a new way to read a mixed sequence of commands.',
        milestone:'Write a short command reader from the statement alone.'
      },
      {
        topicId:'shortest-routes',
        why:'Introduce a search topic in Q3 while continuing Q2 practice.',
        milestone:'Trace two routes and correctly explain what makes one shortest.'
      }
    ],
    checkpoint:{
      action:'Complete an unfamiliar programming part and written part under a time limit.',
      standard:'Record the marks for each part and one decision about where to spend time.'
    }
  };
  const recommendation = {
    questionId:probe.questionId, reason:'Select a fresh state-tracing exercise.', basedOnAttemptId:'example',
    updatedAt:recordedAt, source:'model', picks:[probe.questionId], focus:'State updates', rationale:'Use another context.',
    analysis:{
      summary, coaching:'probe', covered:{ from:recordedAt, to:recordedAt, coding:1, written:0, ask:1 },
      profile:{ pattern, strengths:[strength], growthEdge, outlook, probe, plan }
    }
  };
  const recommendationRef = recommendationDocument(db, recommendationJobKey(learnerId));
  await recommendationRef.set({ recommendation, pending:false });
  const gapAt = Date.parse('2026-12-06T15:00:00Z');
  const gapThread = learner.collection('askScopes').doc(Buffer.from('exercise/display-reading').toString('base64url'))
    .collection('threads').doc('saved-conversation');
  await gapThread.set({ id:gapThread.id, updatedAt:gapAt, turnCount:1 });
  await gapThread.collection('turns').doc('saved-question').set({ id:'saved-question', sequence:1, createdAt:gapAt,
    request:{ text:'What does the input return?', utcOffsetMinutes:0 }, status:'failed' });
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
      const noMessages = askMessages.getByText('No Ask messages in this part of the timeline.', {exact:true});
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
        assert.match(await row.innerText(), /Q1\s+1\/\d/);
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
      const judgment = review.getByText(summary, { exact:true });
      const patternRegion = review.getByRole('region', { name:pattern.title, exact:true });
      const roundOne = review.getByRole('region', { name:'Round One plan', exact:true });
      const coding = page.getByRole('region', { name:'Coding progress', exact:true });
      const topicCoverage = coding.locator('details');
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
      for (const heading of ['Demonstrated strengths', 'Priority gap', 'Near-term trajectory', 'Next diagnostic']) {
        assert.ok(await review.getByRole('heading', { name:heading, exact:true }).isVisible());
      }
      for (const passage of [strength.observation, growthEdge.observation, outlook.observation,
        probe.why, probe.successCheck, probe.ifReady, probe.ifBlocked]) {
        assert.ok(await review.getByText(passage, { exact:true }).isVisible());
      }
      assert.ok(await patternRegion.getByText(pattern.observation, { exact:true }).isVisible());
      assert.ok(await patternRegion.getByText('What to check next ' + pattern.nextCheck, { exact:true }).isVisible());
      assert.equal(await patternRegion.getByRole('link', { name:/Cut and deal.*Practice run/i }).getAttribute('href'),
        '/student/' + learnerId + '/problem/cut-and-deal?event=run-without-ask&date=2026-12-04');
      const acceptance = review.getByRole('link', { name:/Running Sum of 1d Array.*Accepted submission/i }).first();
      assert.equal(await acceptance.getAttribute('href'), url + '&date=2026-12-04');
      for (const heading of ['Build on current skills', 'Open new topics', 'Contest checkpoint']) {
        assert.ok(await roundOne.getByRole('heading', { name:heading, exact:true }).isVisible());
      }
      const milestone = (step) => roundOne.getByText('Milestone ' + step.milestone, { exact:true });
      const readyWhen = roundOne.getByText('Ready when ' + plan.checkpoint.standard, { exact:true });
      for (const passage of [plan.extend.why, plan.checkpoint.action, ...plan.introduce.map(({ why }) => why)]) {
        assert.ok(await roundOne.getByText(passage, { exact:true }).isVisible());
      }
      for (const step of [plan.extend, ...plan.introduce]) assert.ok(await milestone(step).isVisible());
      assert.ok(await readyWhen.isVisible());
      assert.match(await roundOne.innerText(), /Q2\s*Grid updates and regions/);
      assert.match(await roundOne.innerText(), /Q3\s*Shortest paths/);
      const planEvidence = roundOne.getByRole('link', { name:/Cut and deal.*Practice run/i });
      assert.equal(await planEvidence.getAttribute('href'), '/student/' + learnerId + '/problem/cut-and-deal?event=run-without-ask&date=2026-12-04');
      await coding.getByText('0 coding problems solved', { exact:true }).waitFor();
      assert.equal(await coding.getByRole('heading', { name:'Timed paper marks' }).count(), 0);
      const coverageToggle = topicCoverage.getByText('Topics still to cover', { exact:true });
      await coverageToggle.click();
      await topicCoverage.getByText('Read and scan input', { exact:true }).waitFor();
      for (const [track, total, topic] of [['Q1', 4, 'Exact arithmetic'], ['Q2', 5, 'Grid updates and regions'], ['Q3', 6, 'Shortest paths']]) {
        const trackCoverage = coding.getByRole('region', { name:track + ' topic coverage' });
        assert.equal(await trackCoverage.getByText(`0 / ${total}`, { exact:true }).isVisible(), true);
        assert.ok(await topicCoverage.getByRole('region', { name:track + ' remaining topics' })
          .getByText(topic, { exact:true }).isVisible());
      }
      const nominatedProblem = review.getByRole('link', { name:'Cut and deal', exact:true });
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
        for (const locator of [judgment, acceptance, patternRegion.getByText(pattern.observation, { exact:true }),
          review.getByText(probe.successCheck, { exact:true }),
          roundOne.getByText(plan.extend.why, { exact:true }), readyWhen,
          milestone(plan.introduce[1]), planEvidence, coverageToggle,
          topicCoverage.getByText('Shortest paths', { exact:true }), coding.getByText('0 coding problems solved', { exact:true }),
          coding.getByText('Q1', { exact:true }).first(), coding.getByText('0 / 4', { exact:true })]) {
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
      const easyBadge = submission.locator('a + .badge [data-difficulty="Easy"]');
      const compactRating = submission.locator('a + .badge [data-rating="800"]');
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
        await assertNoAskMessages();
        await slider.focus();
        await page.keyboard.press('ArrowRight');
        await page.getByText('Why did this run fail?', {exact:true}).waitFor();
        assert.equal(await askMessages.locator('.reply').count(), 0);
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
        await assertNoAskMessages();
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
        assert.notEqual(currentChoice.id, probe.questionId);
        await page.goto(origin + '/student/' + learnerId + '?date=2026-12-04');
        await review.getByRole('link', { name:currentChoice.title, exact:true }).waitFor();
        assert.equal(await review.getByText(probe.successCheck, { exact:true }).count(), 0);
        assert.equal(await review.getByRole('link', { name:'Cut and deal', exact:true }).count(), 0);
        assert.ok(await patternRegion.getByText(pattern.observation, { exact:true }).isVisible());
        assert.equal(await review.getByText('Updated review pending', { exact:true }).isVisible(), true);
        assert.ok(await milestone(plan.extend).isVisible());
        assert.ok(await roundOne.getByText(plan.introduce[1].why, { exact:true }).isVisible());
        assert.ok(await roundOne.getByText(plan.checkpoint.action, { exact:true }).isVisible());
        assert.equal(await roundOne.getByText(plan.introduce[0].why, { exact:true }).count(), 0);
        await coverageToggle.click();
        assert.equal(await topicCoverage.getByText('Read and scan input', { exact:true }).count(), 0);
        assert.ok(await coding.getByRole('list', { name:'Covered topics' }).getByText('Read and scan input', { exact:true }).isVisible());
        const quality = coding.getByRole('region', { name: 'Quality Gems' });
        await quality.getByText('2 from 1 rated problem', { exact: true }).waitFor();
        await quality.getByText('Best score by problem', { exact: true }).click();
        await quality.getByText('Running Sum of 1d Array', { exact: true }).waitFor();
        assert.match(await quality.getByRole('listitem').innerText(), /2 \/ 3/);
        for (const colorScheme of ['light', 'dark']) {
          await page.emulateMedia({ colorScheme });
          assert.ok(await textContrast(quality.getByText('2 / 3', { exact: true })) >= 4.5);
        }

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
        assert.deepEqual([expected.covered, expected.total, expected.solved], [3, 15, 9]);
        await page.goto(origin + '/student/' + learnerId + '?date=2026-12-05');
        await coding.getByText('9 coding problems solved', { exact:true }).waitFor();
        assert.match(await coding.locator('.total').textContent(), /3\s*\/\s*15/);
        for (const track of expected.tracks) {
          const section = coding.getByRole('region', { name:`Q${track.number} topic coverage` });
          assert.equal(await section.getByText(`${track.covered} / ${track.skills.length}`, { exact:true }).isVisible(), true);
          assert.deepEqual(await section.getByRole('listitem').allTextContents(),
            track.skills.filter(({ stage }) => stage !== 'unstarted').map(({ title }) => title));
        }
        await coverageToggle.click();
        assert.ok(await topicCoverage.getByRole('region', { name:'Q1 remaining topics' })
          .getByRole('listitem').filter({ hasText:'Exact arithmetic' }).getByText('· Attempted', { exact:true }).isVisible());
        assert.equal(await coding.getByRole('heading', { name:'Timed paper marks' }).count(), 0);

        const sittingStart = Date.parse(recordedAt) - 60_000;
        await learner.collection('paperSittings').doc('coverage-partial').set({
          year:2024, startedAt:sittingStart, deadline:sittingStart + 180 * 60_000,
          finishedAt:Date.parse(recordedAt), marks:{ q1:5 }
        });
        await page.goto(origin + '/student/' + learnerId + '?date=2026-12-04');
        const marks = coding.getByRole('region', { name:'Timed paper marks' });
        await marks.getByText('2024 paper', { exact:true }).waitFor();
        assert.match(await marks.innerText(), /Q1 coding\s+5 \/ \d+/);
        assert.doesNotMatch(await marks.innerText(), /Q2 coding|Q1 written|0 \/| total/u);

        collection.get = async function (...args) {
          if (this.path === questions.path) throw new Error('Progress temporarily unavailable in browser fixture');
          return readQuestions.apply(this, args);
        };
        try {
          await page.goto(origin + '/student/' + learnerId + '?date=2026-12-04');
          await coding.getByText('Coding progress is temporarily unavailable.', { exact:true }).waitFor();
          assert.equal(await coding.getByText(/coding problems solved/).count(), 0);
          assert.equal(await roundOne.getByRole('heading', { name:'Open new topics', exact:true }).count(), 0);
          assert.ok(await milestone(plan.extend).isVisible());
        } finally {
          collection.get = readQuestions;
        }

        const legacySummary = 'A previous review tied the student’s progress to a single accepted submission.';
        await recommendationRef.set({ pending:true, recommendation:{ ...recommendation, analysis:{
          summary:legacySummary, coaching:'trace', covered:recommendation.analysis.covered,
          confidence:'low', findings:[{ kind:'strength', observation:strength.observation, evidence:strength.evidence }],
          objective:'Check tracking in a fresh context.', successCheck:'Trace a second example.'
        } } });
        await page.goto(origin + '/student/' + learnerId + '?date=2026-12-04');
        await review.getByText(legacySummary, { exact:true }).waitFor();
        await review.getByText('Notes from the previous review', { exact:true }).click();
        assert.equal(await review.getByRole('link', { name:/Running Sum of 1d Array.*Accepted submission/i }).first()
          .getAttribute('href'), url + '&date=2026-12-04');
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
      await replay.getByRole('region', { name:'Ask conversations' }).getByText('What does the input return?', { exact:true }).waitFor();
    } finally { await context.close(); }
  }
  assert.equal((await get('/practice/score-after-each-round', cookie)).status,404);
});
