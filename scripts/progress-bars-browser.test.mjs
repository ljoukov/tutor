import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

// Two stepping stones, several solves in the same topic and some across topics.
const progress = Object.fromEntries([
  'display-reading', 'longest-run', 'gaps-between-readings', 'vote-cards', 'look-and-say',
  'repayment-rounding', 'prime-gap-pairs', 'mirror-split-count', 'counter-queue', 'quarter-turn-log',
  'parity-switches', 'two-step-dial', 'night-bus', 'nearest-marked-station', 'museum-placards'
].map(questionId => {
  // The last solve extends the streak without changing the earlier badge receipts.
  const recordedAt = questionId === 'museum-placards' ? '2026-12-02T01:00:00Z' : '2026-12-01T10:00:00Z';
  const attempt = { questionId, attemptId: 'bars-' + questionId, recordedAt, utcOffsetMinutes: 0,
    passed: true, passedCases: 4, totalCases: 4 };
  return [questionId, { attempts: 1, solved: true, best: attempt, latest: attempt, firstSolved: attempt }];
}));

test('Question bars show topics practised and keep the controls in place through sync', { timeout: 90_000 }, async t => {
  const app = await startAskFixture(t);
  for (const width of [320, 390, 1280]) {
    const { page, context, visit } = await app.session(`bars-${width}`, { width, height: 960 });
    const sync = Promise.withResolvers();
    try {
      const reducedMotion = width === 390 ? 'reduce' : 'no-preference';
      await page.clock.setFixedTime(new Date(2026, 11, 2, 18));
      await page.emulateMedia({ reducedMotion });
      await context.route('**/api/activity/summary', route => route.fulfill({ json: { days: [] } }));
      await visit('/progress');
      const choices = page.getByRole('group', { name: 'Choose a question' });
      const streaks = page.getByRole('region', { name: 'Streaks and XP' });
      const flame = streaks.locator('.daily svg');
      const flickering = () => flame.evaluate(svg => svg.getAnimations({ subtree: true }).length > 0);
      await page.getByText('0 coding problems solved', { exact: true }).waitFor();
      assert.equal(await flickering(), false, 'no streak yet');
      assert.equal(await choices.locator('.filled').count(), 0);
      // Reload without the empty account snapshot so that progress stays pending.
      await page.addInitScript(() => localStorage.clear());
      await context.route('**/api/progress', async route => {
        await sync.promise;
        await route.fulfill({ json: { progress } });
      });
      await Promise.all([
        page.waitForRequest('**/api/progress'),
        page.reload({ waitUntil: 'domcontentloaded' })
      ]);
      await page.getByText('Loading progress…', { exact: true }).waitFor();
      assert.equal(await choices.getAttribute('aria-busy'), 'true');
      assert.equal(await choices.getByRole('button').count(), 3);
      await page.evaluate(async () => {
        await document.fonts.ready;
        window.barShifts = [];
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.barShifts.push(entry.value);
        }).observe({ type: 'layout-shift' });
      });
      const positions = () => page.locator('.app > header .bar, .history, .overview .check, .choices button, #progress-track-1 summary')
        .evaluateAll(nodes => nodes.map(node => {
          const { x, y, width, height } = node.getBoundingClientRect();
          return [x, y, width, height].map(Math.round);
        }));
      const pending = await positions();
      const flameBounds = await flame.boundingBox();
      assert.equal(await flickering(), false, 'streak is still loading');
      sync.resolve();
      await page.getByText(`${Object.keys(progress).length} coding problems solved`, { exact: true }).waitFor();
      assert.equal(await choices.getAttribute('aria-busy'), 'false');
      const animated = await choices.locator('.filled').first().evaluate(node => getComputedStyle(node).animationName !== 'none');
      assert.equal(animated, reducedMotion === 'no-preference');
      assert.equal(await streaks.locator('.daily dd').innerText(), '2');
      assert.equal(await flickering(), reducedMotion === 'no-preference');
      await choices.evaluate(node => Promise.all(node.getAnimations({ subtree: true }).map(a => a.finished)));
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.deepEqual(await positions(), pending, `controls moved at ${width}px`);
      assert.deepEqual(await flame.boundingBox(), flameBounds, `flame moved at ${width}px`);
      assert.ok(await page.evaluate(() => window.barShifts.reduce((a, b) => a + b, 0)) < .01, `layout shift at ${width}px`);

      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.ok(await choices.getByRole('button').evaluateAll(nodes => nodes.every(node => node.scrollWidth <= node.clientWidth)));
        if (process.env.BIO_BARS_SCREENSHOTS) {
          await page.screenshot({ path: join(process.env.BIO_BARS_SCREENSHOTS, `progress-${width}-${colorScheme}.png`) });
        }
      }
      for (const [question, covered, total] of [[1, 7, 12], [2, 4, 13], [3, 3, 12]]) {
        const button = choices.getByRole('button', { name: 'Q' + question, exact: true });
        const label = `${covered} of ${total} topics practised`;
        assert.ok((await button.innerText()).replace(/\s+/g, ' ').includes(label));
        assert.ok((await page.locator('#' + await button.getAttribute('aria-describedby')).textContent()).includes(label));
        assert.equal(await button.locator('.rail > span').count(), total);
        assert.equal(await button.locator('.filled').count(), covered);
        await button.click();
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
        await page.locator('#progress-track-' + question).getByText(label, { exact: true }).waitFor();
      }
      await page.getByRole('button', { name: 'Badges', exact: true }).click();
      const badges = page.getByRole('region', { name: 'Solve badges' });
      await badges.getByRole('button', { name: 'Problems solved', exact: true }).click();
      await badges.getByRole('button', { name: 'Next level' }).click();
      await badges.getByText('15 / 25', { exact: true }).waitFor();
      const receipts = new Set();
      for (const goal of [12, 10, 5, 2]) {
        await badges.getByRole('button', { name: 'Previous level' }).click();
        await badges.getByRole('heading', { name: goal + ' solves', exact: true }).waitFor();
        assert.equal(await badges.locator('time').innerText(), '1 Dec 2026');
        assert.equal(await badges.locator('[data-rating]').count(), 1);
        receipts.add(await badges.locator('a[href^="/practice/"]').getAttribute('href'));
      }
      assert.equal(receipts.size, 4);
      assert.ok(await badges.getByRole('button', { name: 'Previous level' }).isDisabled());
      for (const label of ['Debugging', 'Rated 1100+', 'Practice days', 'All three questions']) {
        const button = badges.getByRole('button', { name: label, exact: true });
        await button.click();
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      await visit('/progress?badge=debug#solve-badges');
      await badges.getByRole('heading', { name: 'First fix' }).waitFor();
      assert.equal(await badges.getByRole('button', { name: 'Debugging' }).getAttribute('aria-pressed'), 'true');
      await badges.getByRole('button', { name: 'Practice days' }).click();
      await badges.getByRole('heading', { name: '2 practice days' }).waitFor();
      await visit('/progress?badge=solves&tier=2#solve-badges');
      await badges.getByRole('heading', { name: '5 solves', exact: true }).waitFor();
      await visit('/progress?trophy=q1-2#trophies');
      const trophies = page.getByRole('region', { name: 'Achievements' });
      await trophies.getByRole('heading', { name: 'Q1 explorer II' }).waitFor();
      const animation = trophies.locator('canvas');
      if (reducedMotion === 'reduce') assert.equal(await animation.evaluate(node => getComputedStyle(node).opacity), '0');
      else await trophies.locator('span[data-playing] canvas').waitFor();
      await trophies.getByRole('button', { name: 'Next level' }).click();
      await trophies.getByText('7 / 10', { exact: true }).waitFor();
      await trophies.getByRole('button', { name: 'Previous level' }).click();
      await trophies.getByText('Level 2 of 3', { exact: true }).waitFor();
    } finally {
      sync.resolve();
      await context.close();
    }
  }
});
