import assert from 'node:assert/strict';
import test from 'node:test';
import pkg from '../package.json' with { type: 'json' };
import { startAskFixture } from './ask-browser-fixture.mjs';

test('New Year artwork appears and expires at local midnight without moving navigation', { timeout: 90_000 }, async t => {
  const app = await startAskFixture(t);
  for (const width of [320, 1280]) {
    const { context, page, visit } = await app.session('new-year-' + width, { width, height: 860 });
    const pending = Promise.withResolvers();
    try {
      const phone = width === 320;
      await page.emulateMedia({ colorScheme: phone ? 'dark' : 'light', reducedMotion: phone ? 'reduce' : 'no-preference' });
      const local = (year, month, date) => page.evaluate(([y, m, d]) => new Date(y, m, d, 23, 55).getTime(), [year, month, date]);
      await page.clock.install({ time: new Date(await local(2026, 11, 30)) });
      await context.route('**/_app/version.json*', route => route.fulfill({ json: { version: pkg.version } }));
      await context.route('**/api/activity/summary', route => route.fulfill({ json: { days: [] } }));
      await context.route('**/api/papers/sitting', route => route.fulfill({ json: { active: null } }));
      await context.route('**/api/python/draft?*', route => route.fulfill({ json: { draft: null, assisted: false } }));
      await visit('/progress');
      await page.addInitScript(() => localStorage.clear());
      await context.route('**/api/progress', async route => {
        await pending.promise;
        await route.fulfill({ json: { progress: {} } });
      });
      await Promise.all([page.waitForRequest('**/api/progress'), page.reload({ waitUntil: 'domcontentloaded' })]);
      await page.getByText('Loading progress…', { exact: true }).waitFor();
      const ornament = page.locator('.app > header .new-year:visible');
      const positions = () => page.locator('.app > header :is(.wordmark, summary, a, button):visible').evaluateAll(nodes =>
        nodes.map(node => node.getBoundingClientRect().toJSON()));
      await page.evaluate(async () => {
        await document.fonts.ready;
        window.headerShifts = [];
        new PerformanceObserver(list => {
          for (const event of list.getEntries()) {
            if (event.sources.some(item => item.node?.parentElement?.closest('.app > header'))) window.headerShifts.push(event.value);
          }
        }).observe({ type: 'layout-shift' });
      });
      const initial = await positions();
      assert.ok(initial.length > 1);
      assert.equal(await ornament.count(), 0);
      await page.clock.fastForward(301_000);
      await ornament.waitFor();
      assert.equal(await ornament.getAttribute('aria-hidden'), 'true');
      assert.equal(await ornament.evaluate(el => getComputedStyle(el).pointerEvents), 'none');
      if (phone) assert.equal(await ornament.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
      assert.deepEqual(await positions(), initial);
      pending.resolve();
      await page.getByText('0 coding problems solved', { exact: true }).waitFor();
      // Simulate a suspended tab waking near the other end of the holiday.
      await page.clock.setSystemTime(new Date(await local(2027, 0, 3)));
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      assert.equal(await ornament.count(), 1);
      await page.clock.fastForward(301_000);
      await ornament.waitFor({ state: 'detached' });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.deepEqual(await positions(), initial);
      assert.deepEqual(await page.evaluate(() => window.headerShifts), []);
      await page.clock.setSystemTime(new Date(await local(2027, 0, 1)));
      await visit('/practice/next-ticket');
      assert.equal(await page.locator('.app > header .new-year').count(), 0);
    } finally {
      pending.resolve();
      await context.close();
    }
  }
});
