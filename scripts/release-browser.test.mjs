import assert from 'node:assert/strict';
import test from 'node:test';
import pkg from '../package.json' with { type: 'json' };
import { startAskFixture } from './ask-browser-fixture.mjs';

const [major, minor, patch] = pkg.version.split('.').map(Number);
const older = [major - 1, 99, 99].join('.');
const newer = [major, minor + 10, patch].join('.');
const versionPath = '**/_app/version.json*';

test('a long-lived BIO tab only upgrades to a verified newer release at a safe moment', { timeout: 120_000 }, async t => {
  const app = await startAskFixture(t);

  async function tab(t, id, phone = false) {
    const viewport = phone ? { width: 390, height: 844 } : { width: 1280, height: 900 };
    const { page, context, visit, reload } = await app.session(id, viewport);
    t.after(() => context.close());
    await page.clock.install();
    await page.emulateMedia({ colorScheme: phone ? 'dark' : 'light' });
    await context.route('**/api/activity/summary', route => route.fulfill({ json: { days: [] } }));
    await context.route('**/api/papers/sitting', route => route.fulfill({ json: { active: null } }));
    const served = { version: pkg.version, probes: 0 };
    await context.route(versionPath, route => {
      served.probes++;
      return route.fulfill({ json: { version: served.version } });
    });
    const documents = [];
    page.on('request', request => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
        documents.push(new URL(request.url()).pathname);
      }
    });
    const account = page.getByLabel('Account for ' + id, { exact: true });
    const update = page.getByRole('button', { name: /^Update BIO/ });
    const mainLink = name => page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name, exact: true });
    async function check(version) {
      served.version = version;
      await page.clock.fastForward(11_000);
      const [response] = await Promise.all([
        page.waitForResponse(versionPath),
        page.evaluate(() => window.dispatchEvent(new Event('focus')))
      ]);
      await response.finished();
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    }
    async function unavailable() {
      assert.equal(await account.getAttribute('title'), 'Account');
      await account.click();
      assert.equal(await update.count(), 0);
      await account.click();
    }
    async function loadAndCheck(path) {
      await visit(path);
      await reload();
      documents.length = 0;
      await page.evaluate(async () => {
        await document.fonts.ready;
        window.headerShifts = [];
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput && entry.sources.some(({ node }) => node?.closest?.('.app > header'))) {
              window.headerShifts.push(entry.value);
            }
          }
        }).observe({ type: 'layout-shift' });
      });
      const positions = () => page.locator('.app > header .bar :is(summary, .primary a, .controls > button):visible')
        .evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
      const before = await positions();
      await check(newer);
      assert.equal(await account.getAttribute('title'), 'Update available');
      assert.deepEqual(await positions(), before);
      assert.deepEqual(await page.evaluate(() => window.headerShifts), []);
      assert.deepEqual(documents, [], 'finding a release must not reload');
    }
    return { page, visit, served, check, account, update, mainLink, documents, unavailable, loadAndCheck };
  }

  await t.test('equal, older and legacy builds keep navigation in the current document', async t => {
    const { visit, page, check, mainLink, unavailable, documents, served } = await tab(t, 'mixed');
    await visit('/');
    for (const version of [pkg.version, older, '1798755203172', newer + '-broken', null]) {
      await check(version);
      await unavailable();
    }
    await mainLink('Progress').click();
    await page.waitForURL('**/progress');
    await check(newer);
    await page.getByTitle('Update available').waitFor();
    served.version = older;
    await Promise.all([page.waitForResponse(versionPath), mainLink('Practice').click()]);
    await page.waitForURL(app.origin + '/');
    assert.deepEqual(documents, ['/']);
  });

  await t.test('a phone rechecks an update before reloading and ignores a withdrawn release', async t => {
    const { loadAndCheck, page, check, account, update, served, documents } = await tab(t, 'manual', true);
    await loadAndCheck('/progress');
    await account.click();
    await update.waitFor();
    served.version = older;
    await Promise.all([page.waitForResponse(versionPath), update.click()]);
    await page.getByTitle('Account', { exact: true }).waitFor();
    assert.deepEqual(documents, []);
    await page.keyboard.press('Escape');
    await check(newer);
    await account.click();
    const before = served.probes;
    await Promise.all([page.waitForEvent('domcontentloaded'), update.click()]);
    assert.ok(served.probes > before, 'explicit update must confirm the release again');
    assert.deepEqual(documents, ['/progress']);
  });

  await t.test('a verified release loads the requested page once, even when the document still serves old JS', async t => {
    const { loadAndCheck, page, check, mainLink, served, documents } = await tab(t, 'automatic');
    await loadAndCheck('/');
    const before = served.probes;
    await Promise.all([page.waitForEvent('domcontentloaded'), mainLink('Progress').click()]);
    assert.ok(served.probes > before, 'a header click must confirm the release again');
    assert.deepEqual(documents, ['/progress']);
    await page.getByText('0 coding problems solved', { exact: true }).waitFor();
    await check(newer);
    await mainLink('Explore').click();
    await page.waitForURL('**/curriculum');
    assert.deepEqual(documents, ['/progress'], 'still on an old server, avoid repeated refreshes');
  });

  await t.test('an unavailable account sync blocks updates and a slow version check lets navigation continue', async t => {
    const { page, visit, check, mainLink, unavailable, documents } = await tab(t, 'recover');
    await page.route('**/api/progress', route => route.fulfill({ status: 503, json: { error: 'unavailable' } }));
    await visit('/progress');
    await page.getByText('Progress is temporarily unavailable.').waitFor();
    await check(newer);
    await unavailable();
    await page.unroute('**/api/progress');
    await check(newer);
    await page.getByTitle('Update available').waitFor();
    const gate = Promise.withResolvers();
    await page.route(versionPath, async route => {
      await gate.promise;
      await route.fallback();
    });
    const response = page.waitForResponse(versionPath);
    try {
      await Promise.all([page.waitForRequest(versionPath), mainLink('Practice').click()]);
      await page.clock.fastForward(2000);
      await page.waitForURL(app.origin + '/');
    } finally { gate.resolve(); }
    await (await response).finished();
    assert.deepEqual(documents, ['/progress']);
  });

  await t.test('a newer hint never interrupts Ask, a paused paper, a written answer or a review', async t => {
    const { visit, page, check, account, unavailable, documents } = await tab(t, 'protected');
    await visit('/');
    await check(newer);
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    await page.getByRole('dialog', { name: 'Ask' }).waitFor();
    assert.equal(await account.getAttribute('title'), 'Account');
    const draft = page.getByRole('textbox', { name: 'Ask a question' });
    await draft.fill('Can you explain this?');
    await page.getByRole('button', { name: 'Close Ask' }).click();
    await unavailable();
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    assert.equal(await draft.inputValue(), 'Can you explain this?');
    await draft.clear();
    await page.getByRole('button', { name: 'Close Ask' }).click();
    await page.getByTitle('Update available').waitFor();
    await page.evaluate(() => {
      localStorage.setItem('bio:paper:active:protected', JSON.stringify({
        id: 'protected', year: 2025, deadline: Date.now() - 1, pausedAt: Date.now() - 5000
      }));
      window.dispatchEvent(new Event('bio-paper-change'));
    });
    await page.getByRole('link', { name: 'Resume paper', exact: true }).first().waitFor();
    await unavailable();
    const paths = ['/text/foundation-run-trace', '/practice/next-ticket/review?attempt=example'];
    for (const path of paths) {
      await visit(path);
      await check(newer);
      await unavailable();
    }
    assert.equal(documents.length, paths.length + 1);
  });

  await t.test('a closed Ask waits for the question to save, then recovers the reply across the update', async t => {
    const { page, visit, check, mainLink, unavailable, documents } = await tab(t, 'ask-save');
    const question = 'When should I track the previous value?';
    const save = app.holdAdmission(question);
    const finish = app.hold(question);
    const open = page.getByRole('button', { name: 'Ask', exact: true });
    const field = page.getByRole('textbox', { name: 'Ask a question' });
    try {
      await visit('/');
      await check(newer);
      await open.click();
      await field.fill(question);
      await Promise.all([
        page.waitForRequest(request => request.url().endsWith('/api/tutor') && request.method() === 'POST'),
        field.press('Enter')
      ]);
      await page.getByRole('button', { name: 'Close Ask' }).click();
      await unavailable();
      save();
      await page.getByTitle('Update available').waitFor();
      await Promise.all([page.waitForEvent('domcontentloaded'), mainLink('Progress').click()]);
      assert.deepEqual(documents, ['/', '/progress']);
      await page.getByText('0 coding problems solved', { exact: true }).waitFor();
      await open.click();
      await page.getByRole('log').getByText(question).waitFor();
      finish();
      await page.getByRole('log').getByText('Reply to: ' + question).waitFor();
      assert.equal(app.posts.filter(row => row.text === question).length, 1);
    } finally {
      save();
      finish();
    }
  });

  await t.test('an unsaved Ask question blocks updates until retry, even without outbox storage', async t => {
    const { page, visit, check, mainLink, unavailable, documents } = await tab(t, 'ask-retry');
    await page.addInitScript(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key.includes(':outbox:')) throw new DOMException('Storage full', 'QuotaExceededError');
        set.call(this, key, value);
      };
    });
    await page.route('**/api/tutor', route => route.request().method() === 'POST'
      ? route.fulfill({ status: 503, json: { message: 'Could not send.' } }) : route.fallback());
    const question = 'Can you explain the last step?';
    const open = page.getByRole('button', { name: 'Ask', exact: true });
    const close = page.getByRole('button', { name: 'Close Ask' });
    const retry = page.getByRole('button', { name: 'Retry', exact: true });
    await visit('/');
    await check(newer);
    await open.click();
    const field = page.getByRole('textbox', { name: 'Ask a question' });
    await field.fill(question);
    await field.press('Enter');
    await retry.waitFor();
    await close.click();
    await unavailable();
    await mainLink('Progress').click();
    await page.waitForURL('**/progress');
    assert.deepEqual(documents, ['/']);
    await page.unroute('**/api/tutor');
    const [view] = await Promise.all([page.waitForResponse('**/api/ask/threads*'), open.click()]);
    await view.finished();
    await page.getByRole('log').getByText(question).waitFor();
    await retry.click();
    await page.getByRole('log').getByText('Reply to: ' + question).waitFor();
    await close.click();
    await page.getByTitle('Update available').waitFor();
  });

  await t.test('a real editor autosave checks for a newer version while keeping the draft on screen', async t => {
    const { page, visit, served, unavailable, documents } = await tab(t, 'autosave');
    await page.route('**/api/python/draft*', route => {
      const request = route.request();
      const draft = request.method() === 'PUT' ? request.postDataJSON() : null;
      return route.fulfill({ json: { draft, assisted: false } });
    });
    await Promise.all([page.waitForResponse('**/api/python/draft?*'), visit('/practice/next-ticket')]);
    const code = 'print(int(input()) + 1)';
    const editor = page.getByRole('textbox', { name: 'Python editor' });
    await editor.fill(code);
    served.version = newer;
    const [put] = await Promise.all([
      page.waitForRequest(request => request.method() === 'PUT' && request.url().endsWith('/api/python/draft')),
      page.waitForResponse(versionPath),
      page.clock.fastForward(95_000)
    ]);
    assert.equal(put.postDataJSON().code, code);
    await page.getByTitle('Draft saved to your account.').waitFor();
    await unavailable();
    assert.equal(await editor.innerText(), code);
    assert.deepEqual(documents, ['/practice/next-ticket']);
  });

  await t.test('a submission awaiting acknowledgement blocks the update until the queue drains', async t => {
    const { page, visit, check, unavailable } = await tab(t, 'pending');
    const gate = Promise.withResolvers();
    await page.addInitScript(() => {
      localStorage.setItem('bio-tutor:account:v2:pending:attempt:receipt', JSON.stringify({
        attemptId: 'receipt', questionId: 'next-ticket', recordedAt: new Date().toISOString(),
        passed: false, totalCases: 7, passedCases: 1
      }));
    });
    await page.route('**/api/progress', async route => {
      if (route.request().method() === 'POST') await gate.promise;
      await route.fallback();
    });
    try {
      const post = page.waitForRequest(request => request.url().endsWith('/api/progress') && request.method() === 'POST');
      await visit('/progress');
      await post;
      await check(newer);
      await unavailable();
    } finally { gate.resolve(); }
    await page.getByTitle('Update available').waitFor();
  });
});
