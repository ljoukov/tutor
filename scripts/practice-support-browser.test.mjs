import assert from 'node:assert/strict';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('practice offers a smaller problem only when there is evidence of a struggle', { timeout: 150_000 }, async t => {
  const app = await startAskFixture(t);
  for (const [width, colorScheme] of [[390, 'dark'], [1400, 'light']]) {
    await t.test('a late assisted draft at ' + width + 'px keeps the statement in place', async t => {
      const { page, context, visit } = await app.session('support-' + width, { width, height: 780 });
      const gate = Promise.withResolvers();
      t.after(async () => { gate.resolve(); await context.close(); });
      await page.emulateMedia({ colorScheme });
      const code = 'n = int(input())\nrooms = input()\nadj = [[] for _ in range(n)]';
      await context.route('**/api/python/draft?*', async route => {
        await gate.promise;
        await route.fulfill({ json: { assisted: true, draft: {
          code, history: null, revision: '00000000-0000-4000-8000-000000000001', updatedAt: Date.now()
        } } });
      });
      await visit('/practice/branch-sensors');
      const offer = page.getByRole('link', { name: 'Try a smaller problem · Reporting lines', exact: true });
      const summary = page.getByText('Stepping stones', { exact: true });
      await summary.waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(550);
      const before = await summary.boundingBox();
      assert.equal(await offer.count(), 0);
      await page.evaluate(() => {
        window.shifts = [];
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.shifts.push(entry.value);
        }).observe({ type: 'layout-shift' });
      });
      gate.resolve();
      await offer.waitFor();
      assert.equal(await offer.locator('[data-rating]').innerText(), '1200');
      assert.equal(await offer.getAttribute('href'), '/practice/reporting-lines');
      await page.waitForTimeout(200);
      assert.deepEqual(await summary.boundingBox(), before);
      assert.deepEqual(await page.evaluate(() => window.shifts), []);
      await summary.click();
      await offer.waitFor({ state: 'hidden' });
      assert.equal(await page.getByRole('link', { name: /Reporting lines/ }).count(), 1);
      await summary.click();
      await offer.click();
      await page.getByRole('heading', { name: 'Reporting lines', exact: true }).waitFor();
    });
  }

  await t.test('revisions, improvement, clearing code, Ask and Submit', async t => {
    const { page, context, visit } = await app.session('support-runs');
    t.after(() => context.close());
    await context.route('**/api/settings', route => route.fulfill({ json: { runtime: 'daytona', daytonaAvailable: true } }));
    await context.route('**/api/python/draft*', route => route.fulfill({ json: { draft: null, assisted: false } }));
    await context.route('**/api/python/run', route => {
      const { code, cases } = route.request().postDataJSON();
      const stdout = code.match(/print\((\d+)\)/)?.[1] ?? '';
      const results = cases.map(({ output }) => ({
        status: stdout === output ? 'passed' : 'wrong-answer', stdout, stderr: '', durationMs: 2
      }));
      return route.fulfill({ json: { results } });
    });
    await visit('/practice/longest-run');
    const button = name => page.getByRole('button', { name, exact: true });
    const offer = page.getByRole('link', { name: /Try a smaller problem.*Stones on the Table/ });
    const editor = page.getByRole('textbox', { name: 'Python editor' });
    async function run(output) {
      await editor.fill('print(' + output + ')');
      await button('Run').click();
      await button('Run').waitFor();
      await page.getByText(/\/2 examples passed/).waitFor();
    }
    for (const n of [0, 2, 0, 2]) await run(n);
    assert.equal(await offer.count(), 0, 'identical reruns do not count as revisions');
    await button('Test cases').click();
    await button('Custom').click();
    await editor.fill('print(6)');
    await button('Run').click();
    await page.getByText('Run complete', { exact: true }).waitFor();
    assert.equal(await offer.count(), 0, 'ungraded custom input is not a failure');
    await button('Test cases').click();
    await button('Case 1').click();
    const gate = Promise.withResolvers();
    await page.route('**/api/python/run', async route => { await gate.promise; await route.abort(); }, { times: 1 });
    try {
      await Promise.all([page.waitForRequest('**/api/python/run'), button('Run').click()]);
      await button('Stop').click();
    } finally { gate.resolve(); }
    await page.getByText('Run stopped.', { exact: true }).waitFor();
    assert.equal(await offer.count(), 0, 'stopping a run is not a failure');
    await run(4);
    await offer.waitFor();
    await run(1);
    await offer.waitFor({ state: 'hidden' });
    await run(0);
    await run(2);
    await offer.waitFor();
    await button('Clear code').click();
    await button('Clear').click();
    await offer.waitFor({ state: 'hidden' });
    await run(4);
    assert.equal(await offer.count(), 0);
    await button('Ask').click();
    const composer = page.getByRole('textbox', { name: 'Ask a question' });
    await composer.fill('How do I track a run?');
    await composer.press('Enter');
    await button('Close Ask').click();
    assert.equal(await offer.count(), 0, 'one placeholder line is not a substantive draft');
    await editor.fill('s = input()\nprint(0)');
    await offer.waitFor();
    await button('Submit').click();
    await page.getByRole('link', { name: 'Next problem · Stones on the Table', exact: true }).waitFor();
    assert.equal(await offer.count(), 0);
  });
});
