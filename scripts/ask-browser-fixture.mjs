import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

// Exercise a client-side route change without depending on a particular navigation control.
export async function clickClientLink(page, href) {
  await page.locator('main').evaluate((main, href) => {
    const link = document.createElement('a');
    link.href = href;
    main.append(link);
    link.click();
    link.remove();
  }, href);
}

// Start unrelated journeys in full screen, including after a reload. Leave visibility and focus
// events intact so attention tests still exercise the real pause and return flow.
export async function assumeFullscreen(context) {
  await context.addInitScript(() => {
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => document.documentElement });
  });
}

export async function resumeStudy(page, { fullscreen = true, reason = 'thinking' } = {}) {
  const prompt = page.getByRole('combobox', { name: 'What interrupted you?', exact: true });
  const resume = page.getByRole('button', { name: fullscreen ? 'Resume' : 'Resume in full screen', exact: true });
  await prompt.waitFor();
  assert.ok(await resume.isDisabled(), 'resuming requires an explanation');
  await prompt.selectOption(reason);
  await resume.click();
  await prompt.waitFor({ state: 'hidden' });
}

// Real sessions and rendered pages on loopback. Screen tests opt into Chrome's native API.
export async function startAskFixture(t, { localFirestore = false, liveGrading = false, daytonaConfigured = false, realFullscreen = false } = {}) {
  const secret = randomUUID();
  if (localFirestore) {
    assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/);
    process.env.FIRESTORE_DATABASE_ID = 'tutor';
    process.env.FIRESTORE_SERVICE_ACCOUNT_JSON = '';
    process.env.GCP_WORKLOAD_IDENTITY_POOL_ID = '';
  }
  process.env.GCP_PROJECT_ID = localFirestore ? 'demo-bio-threads' : '';
  process.env.DAYTONA_API_KEY = daytonaConfigured ? 'fixture-key-for-availability-only' : '';
  if (liveGrading) {
    assert.ok(localFirestore && process.env.LLM_AUTH_API_KEY, 'Live grading needs the local emulator and a scoped LLM Auth key.');
  } else {
    process.env.LLM_AUTH_API_KEY = '';
  }
  process.env.FIREBASE_AUTH_API_KEY = 'browser-test';
  process.env.AUTH_SESSION_SECRET = secret;
  const cacheDir = await mkdtemp(join(tmpdir(), 'bio-ask-vite-'));
  const streams = new Map();
  const requests = [];
  const scripted = new Map();
  const streamKey = (account, scope, threadId, turnId) => JSON.stringify([account, scope, threadId, turnId]);
  const vite = await createServer({
    mode: 'test', cacheDir, logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, fs: { allow: [process.cwd(), await realpath('node_modules'), cacheDir] } },
    plugins: [{
      name: 'bio-ask-fixture-stream',
      configureServer(server) {
        server.middlewares.use('/__bio_ask_fixture_stream', (req, res) => {
          const query = new URL(req.url, 'http://localhost').searchParams;
          const ids = [req.headers['x-ask-account'], ...['scope', 'threadId', 'turnId'].map((key) => query.get(key))];
          const stream = streams.get(streamKey(...ids));
          const startIndex = Number(query.get('startIndex'));
          requests.push({ turnId: ids[3], startIndex });
          if (!stream) {
            res.writeHead(404, { 'content-type': 'application/json' }).end('{"message":"Message not found."}');
            return;
          }
          if (!stream.bound) {
            res.writeHead(202, { 'content-type': 'application/json' }).end('{"status":"pending"}');
            return;
          }
          res.writeHead(200, { 'content-type': 'application/x-ndjson' }).flushHeaders();
          let index = startIndex;
          function flush() {
            if (res.destroyed || res.writableEnded) return;
            while (index < stream.events.length) {
              res.write(JSON.stringify(stream.events[index++]) + '\n');
              if (stream.cutoff === index) {
                stream.cutoff = null;
                res.end('{"type":"ans');
                return;
              }
            }
            if (stream.finished) res.end();
          }
          stream.readers.add(flush);
          res.once('close', () => stream.readers.delete(flush));
          flush();
        });
      }
    }]
  });
  t.after(async () => { await vite.close(); await rm(cacheDir, {recursive: true, force: true}); });
  await vite.listen();
  const origin = 'http://127.0.0.1:' + vite.httpServer.address().port;
  const { setLearner } = await vite.ssrLoadModule('/src/lib/server/auth/session.ts');
  const { addAttempt, progressAccountHeader } = await vite.ssrLoadModule('/src/lib/progress/model.ts');
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const accounts = new Map();
  const progressByAccount = new Map();
  const posts = [];
  const admissionGates = new Map();
  const gates = new Map();
  const fail = new Set();

  function collection(account, scope) {
    const key = account + ':' + scope;
    if (!accounts.has(key)) accounts.set(key, { activeId: '00000000-0000-4000-8000-000000000000', threads: new Map() });
    return accounts.get(key);
  }

  function view(data, threadId = data.activeId) {
    const summaries = [...data.threads].map(([id, turns]) => ({
      id, title: turns[0].request.text, updatedAt: turns.at(-1).createdAt, turnCount: turns.length
    })).sort((a, b) => b.updatedAt - a.updatedAt);
    const turns = data.threads.get(threadId) ?? [];
    return { activeId: data.activeId, threadId, turns, ...(turns.some((turn) => turn.notice === 'closed') && { closed: true }),
      beforeTurn: null, threads: summaries, beforeThread: null };
  }

  async function session(account, viewport = { width: 1400, height: 850 }, displayName = account) {
    const phone = viewport.width < 600;
    const context = await browser.newContext({ baseURL: origin, viewport, isMobile: phone, hasTouch: phone, serviceWorkers: 'block' });
    if (!realFullscreen) await assumeFullscreen(context);
    let currentAccount;
    async function switchAccount(id, name = id) {
      currentAccount = id;
      let cookie;
      setLearner({ set: (name, value) => { cookie = { name, value, url: origin }; } },
        new URL(origin), secret, { id, name, email: id + '@example.test' });
      await context.addCookies([cookie]);
    }
    await switchAccount(account, displayName);
    if (!localFirestore) {
      await context.route('**/api/activity', route => route.fulfill({json:{ok:true}}));
      await context.route('**/api/activity/problem?*', route => route.fulfill({json:{days:[],detail:[]}}));
    }
    await context.route('**/api/progress', route => {
      const request = route.request();
      const expected = request.headers()[progressAccountHeader];
      if ((request.method() === 'POST' || expected !== undefined) && expected !== currentAccount) {
        return route.fulfill({ status: 409, json: { error: 'account_changed' } });
      }
      if (!progressByAccount.has(currentAccount)) progressByAccount.set(currentAccount, { questions: {}, receipts: new Set() });
      const { questions, receipts } = progressByAccount.get(currentAccount);
      if (request.method() === 'GET') return route.fulfill({ json: { progress: questions } });
      const attempt = request.postDataJSON();
      if (!receipts.has(attempt.attemptId)) {
        questions[attempt.questionId] = addAttempt(questions[attempt.questionId], { ...attempt, passed: attempt.passedCases === attempt.totalCases });
        receipts.add(attempt.attemptId);
      }
      return route.fulfill({ json: { progress: questions[attempt.questionId] } });
    });
    await context.route('**/api/recommendations', (route) => route.fulfill({ json: { recommendation: null, pending: false } }));
    await context.route('**/api/ask/threads*', async (route) => {
      const req = route.request();
      if (req.headers()['x-ask-account'] !== currentAccount) return route.fulfill({status:409, json:{message:'Account changed.'}});
      const url = new URL(req.url());
      const body = req.method() === 'POST' ? req.postDataJSON() : null;
      const data = collection(currentAccount, body?.scope ?? url.searchParams.get('scope'));
      if (body?.action === 'select' || (body?.action === 'new' && data.threads.has(data.activeId))) {
        data.activeId = body.threadId;
      }
      return route.fulfill({ json: view(data, url.searchParams.get('threadId') ?? data.activeId) });
    });
    await context.route('**/api/tutor/stream?*', (route) => {
      if (route.request().headers()['x-ask-account'] !== currentAccount) {
        return route.fulfill({ status: 409, json: { message: 'Account changed.', code: 'account-changed' } });
      }
      return route.continue({ url: origin + '/__bio_ask_fixture_stream' + new URL(route.request().url()).search });
    });
    await context.route('**/api/tutor', async (route) => {
      if (route.request().method() === 'GET') return route.fulfill({ json: { status: 'ready' } });
      const request = route.request().postDataJSON();
      if (route.request().headers()['x-ask-account'] !== currentAccount) return route.fulfill({status:409, json:{message:'Account changed.'}});
      await admissionGates.get(request.text)?.promise;
      posts.push(request);
      const data = collection(currentAccount, request.scope);
      const turns = data.threads.get(request.threadId) ?? [];
      data.threads.set(request.threadId, turns);
      let turn = turns.find((item) => item.id === request.turnId);
      if (!turn && turns.some((item) => item.notice === 'closed')) {
        return route.fulfill({ status: 409, json: { code: 'conversation-closed', message: 'This Ask conversation has ended.' } });
      }
      if (!turn) {
        turn = { id: request.turnId, sequence: turns.length + 1, request, caseLabel: request.caseLabel,
          reply: '', status: 'pending', createdAt: Date.now() };
        turns.push(turn);
      }
      if (turn.status === 'answered') {
        return route.fulfill({ json: { kind: request.action === 'hint' ? 'hint' : 'answer', text: turn.reply, reasoning: turn.reasoning,
          notice: turn.notice, qualityReview: turn.qualityReview } });
      }
      const key = streamKey(currentAccount, request.scope, request.threadId, request.turnId);
      const existing = streams.get(key);
      if (!existing?.bound || turn.status === 'failed') {
        const script = scripted.get(request.text);
        const stream = {
          events: [...(script?.initial ?? [{ type: 'thinking' }])], cutoff: script?.cutoff, finished: false,
          bound: !script?.unboundOnce || Boolean(existing), readers: new Set()
        };
        streams.set(key, stream);
        turn.status = 'pending';
        if (!stream.bound) return route.fulfill({ status: 202, json: { status: 'pending' } });
        script?.ready.resolve((event) => {
          assert.equal(stream.finished, false, 'Cannot emit after a terminal frame.');
          stream.events.push(event);
          for (const flush of stream.readers) flush();
        });
        const gate = gates.get(request.text)?.promise;
        void (async () => {
          await gate;
          if (fail.delete(request.text)) {
            turn.status = 'failed';
            stream.events.push({ type: 'failed', message: 'Could not reply. Try again.' });
          } else {
            turn.status = 'answered';
            turn.reply = script?.reply ?? 'Reply to: ' + (request.text || 'Hint');
            turn.reasoning = script?.reasoning;
            turn.notice = script?.notice;
            turn.qualityReview = script?.qualityReview;
            stream.events.push({ type: 'finished', reply: turn.reply, reasoning: turn.reasoning, notice: turn.notice, qualityReview: turn.qualityReview });
          }
          stream.finished = true;
          for (const flush of stream.readers) flush();
        })();
      }
      return route.fulfill({ status: 202, json: { status: 'pending' } });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    page.setDefaultNavigationTimeout(75_000);
    async function hydrated(navigate) {
      // These SSR buttons can be painted before the Svelte event handlers are attached in development.
      await Promise.all([
        page.waitForResponse((res) => new URL(res.url()).pathname === '/api/progress', {timeout:75_000}),
        navigate().then((response) => assert.ok(response?.ok(), 'Expected a successful navigation to ' + page.url()))
      ]);
    }
    return { page, context, switchAccount, visit: (path) => hydrated(() => page.goto(new URL(path, origin).href)),
      reload: () => hydrated(() => page.reload()) };
  }

  function gateAt(gates, text) {
    const gate = Promise.withResolvers();
    gates.set(text, gate);
    return () => { gates.delete(text); gate.resolve(); };
  }
  return {
    browser, origin, session, posts, requests,
    hold: (text) => gateAt(gates, text),
    holdAdmission: (text) => gateAt(admissionGates, text),
    loadModule: (path) => vite.ssrLoadModule(path), failOnce: (text) => fail.add(text),
    scriptAnswer(text, stream) {
      const ready = Promise.withResolvers();
      scripted.set(text, { ...stream, ready });
      return async (event) => (await ready.promise)(event);
    }
  };
}
