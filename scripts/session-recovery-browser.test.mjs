import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('a restored tab retries session and paper reads without losing a paused paper', { timeout: 60_000 }, async t => {
  const app = await startAskFixture(t);
  const account = randomUUID();
  const { page, context, visit } = await app.session(account);
  t.after(() => context.close());
  await page.clock.install();
  await visit('/progress');
  const ask = page.getByRole('button', { name: 'Ask', exact: true });
  const resume = page.getByRole('link', { name: 'Resume paper', exact: true });
  await ask.waitFor();
  await page.evaluate(account => {
    const now = Date.now();
    localStorage.setItem('bio:paper:active:' + account, JSON.stringify({
      id: 'paused', year: 2025, deadline: now - 1, pausedAt: now - 10_000
    }));
    window.dispatchEvent(new Event('bio-paper-change'));
    const fetch = window.fetch;
    window.stalled = [];
    window.fetch = (input, init) => {
      const path = new URL(input.url ?? input, location.href).pathname;
      // The account reload sends a keepalive after Chrome detaches its request routing.
      if (path === '/api/activity' && init?.keepalive) return Promise.resolve(Response.json({ ok: true }));
      if (['/api/session', '/api/papers/sitting'].includes(path) && window.stalled.length < 2) {
        window.stalled.push(init.signal);
        return new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason)));
      }
      return fetch(input, init);
    };
    window.dispatchEvent(new Event('online'));
  }, account);
  await resume.waitFor();
  assert.equal(await page.evaluate(() => window.stalled.length), 2);
  await page.clock.fastForward(11_000);
  assert.ok(await page.evaluate(() => window.stalled.every(signal => signal.aborted)));
  assert.equal(await ask.count(), 0);

  let valid = false;
  await context.route('**/api/papers/sitting', route => route.fulfill({ json: valid ? { active: null } : {} }));
  const wake = event => Promise.all([
    page.waitForResponse('**/api/session'),
    page.waitForResponse('**/api/papers/sitting'),
    page.evaluate(event => window.dispatchEvent(event === 'pageshow'
      ? new PageTransitionEvent('pageshow', { persisted: true }) : new Event(event)), event)
  ]);
  await wake('pageshow');
  assert.equal(await ask.count(), 0, 'malformed status cannot unlock the sitting');
  await resume.waitFor();
  valid = true;
  // Clearing the sitting invalidates layout data and rebinds the session watcher.
  await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname.endsWith('/__data.json')).then(r => r.finished()),
    wake('online')
  ]);
  await ask.waitFor();
  assert.equal(await resume.count(), 0);
  // An offline tab can miss a sign-out or account change on another device.
  await context.route('**/api/session', route => route.fulfill({ json: { id: 'other' } }));
  await Promise.all([
    page.waitForEvent('framenavigated', frame => frame === page.mainFrame()),
    page.evaluate(() => window.dispatchEvent(new Event('online')))
  ]);
  await page.waitForLoadState('load');
  await ask.waitFor();
});

test('a stalled layout status cannot strand Ask or overwrite a newer result', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout: 60_000
}, async t => {
  const app = await startAskFixture(t, { localFirestore: true });
  const { getFirestore, learnerDocument } = await app.loadModule('/src/lib/server/firestore.ts');
  const db = getFirestore();
  t.after(() => db.terminate());
  const account = randomUUID();
  const paper = learnerDocument(db, account).collection('paperStatus').doc('active');
  await paper.set({ id: randomUUID(), year: 2024, deadline: Date.now() + 120_000 });
  const release = Promise.withResolvers();
  const held = Promise.withResolvers();
  const prototype = Object.getPrototypeOf(paper);
  const get = prototype.get;
  let initial = true;
  t.mock.method(prototype, 'get', async function (...args) {
    const snapshot = await get.apply(this, args);
    if (initial && this.path === paper.path) {
      initial = false;
      held.resolve();
      await release.promise;
    }
    return snapshot;
  });
  const { page, context } = await app.session(account);
  t.after(() => context.close());
  await page.clock.install();
  const ask = page.getByRole('button', { name: 'Ask', exact: true });
  try {
    await Promise.all([held.promise, page.waitForResponse('**/api/progress'), page.goto('/', { waitUntil: 'commit' })]);
    assert.equal(await ask.count(), 0);
    await paper.delete();
    await context.route('**/api/papers/sitting', route => route.fulfill({ status: 503 }), { times: 1 });
    await Promise.all([page.waitForResponse('**/api/papers/sitting'), page.clock.fastForward(11_000)]);
    await page.getByRole('button', { name: 'Paper status unavailable' }).waitFor();
    assert.equal(await ask.count(), 0, 'an unavailable status must not imply that no sitting is active');
    await Promise.all([page.waitForResponse('**/api/papers/sitting'), page.clock.fastForward(11_000)]);
    await ask.waitFor();
  } finally {
    release.resolve();
  }
  await page.waitForLoadState('load');
  await ask.click();
  await page.getByRole('textbox', { name: 'Ask a question' }).waitFor();
});
