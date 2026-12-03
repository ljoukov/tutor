import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('Progress links each topic to a problem on desktop and through a track picker on phones', { timeout: 90_000 }, async (t) => {
  const app = await startAskFixture(t);

  await t.test('desktop shows 15 linked topics in three tracks', async () => {
    const { page, context, visit } = await app.session('skill-progress-desktop', { width: 1440, height: 900 });
    try {
      await page.emulateMedia({ colorScheme: 'dark' });
      await visit('/progress');
      const groups = page.getByLabel('Practice by question type');
      const tracks = groups.getByRole('region', { name: /^Q[123]\b/ });
      assert.equal(await tracks.count(), 3);
      const rows = groups.getByRole('listitem');
      assert.deepEqual(await rows.evaluateAll((items) => items.map((item) => item.querySelectorAll('a[href]').length)),
        Array(15).fill(1));
      for (const [index, count] of [4, 5, 6].entries()) {
        await tracks.nth(index).getByText(`0 of ${count} topics practised`, { exact: true }).waitFor();
      }
      const first = groups.getByRole('link', { name: /Read and scan input.*Next ticket/ });
      assert.equal(await first.getAttribute('href'), '/practice/next-ticket?topic=scan-input&mode=check');
      await first.getByText('Easy', { exact: true }).waitFor();
      assert.equal(await groups.getByRole('listitem').getByText(/^(Easy|Medium|Hard)$/).count(), 15);
      assert.equal(await page.getByRole('link', { name: 'Open problem', exact: true }).count(), 1);
      assert.doesNotMatch(await page.locator('main').innerText(), /first check|ready for a check|start check|untried|\b(?:core|stretch)\b/i);
      if (process.env.BIO_PROGRESS_DESKTOP_SCREENSHOT) {
        await page.screenshot({ path: process.env.BIO_PROGRESS_DESKTOP_SCREENSHOT, fullPage: true });
      }
    } finally {
      await context.close();
    }
  });

  await t.test('phone track buttons switch between linked topics', async () => {
    const { page, context, visit } = await app.session('skill-progress-phone', { width: 390, height: 844 });
    try {
      await visit('/progress');
      const groups = page.getByLabel('Practice by question type');
      const visibleTrack = groups.getByRole('region', { name: /^Q[123]\b/ });
      assert.equal(await visibleTrack.count(), 1);
      assert.equal(await visibleTrack.getByRole('link').count(), 4);

      await page.getByRole('button', { name: 'Q3', exact: true }).click();
      await groups.getByRole('heading', { name: /^Q3\b/ }).waitFor();
      assert.equal(await visibleTrack.count(), 1);
      assert.equal(await visibleTrack.getByRole('link').count(), 6);
      assert.equal(await page.getByRole('button', { name: 'Q3', exact: true }).getAttribute('aria-pressed'), 'true');

      await page.getByRole('button', { name: 'Q2', exact: true }).click();
      await groups.getByRole('heading', { name: /^Q2\b/ }).waitFor();
      assert.equal(await visibleTrack.count(), 1);
      assert.equal(await visibleTrack.getByRole('link').count(), 5);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Progress fits without sideways scrolling');
      if (process.env.BIO_PROGRESS_SCREENSHOT) {
        await page.screenshot({ path: process.env.BIO_PROGRESS_SCREENSHOT, fullPage: true });
      }

      const queue = visibleTrack.getByRole('link', { name: /Queues and circular state.*The counter queue/ });
      assert.equal(await queue.getAttribute('href'), '/practice/counter-queue?topic=ordered-state&mode=check');
      await queue.getByText(/^(Easy|Medium|Hard)$/).waitFor();
      await queue.click();
      await page.getByRole('heading', { name: 'The counter queue', exact: true }).waitFor();
      assert.equal(new URL(page.url()).searchParams.get('mode'), 'check');

      await visit('/progress');
      assert.equal(await page.getByRole('link', { name: 'Paper archive' }).getAttribute('href'), '/curriculum/papers');
      await page.getByRole('link', { name: 'Exercise history', exact: true }).click();
      await page.getByRole('heading', { name: 'Exercise history', exact: true }).waitFor();
      assert.ok(page.url().endsWith('/progress/history'));

      await visit('/progress');
      await page.evaluate(() => {
        localStorage.setItem('bio:paper:active:skill-progress-phone', JSON.stringify({
          id: 'progress-paper', year: 2024, deadline: Date.now() + 60_000
        }));
        window.dispatchEvent(new Event('bio-paper-change'));
      });
      const resume = page.getByRole('link', { name: 'Resume sitting', exact: true });
      await resume.waitFor();
      assert.equal(await resume.getAttribute('href'), '/curriculum/papers/sit/2024?attempt=progress-paper');
      assert.equal(await groups.count(), 0);
    } finally {
      await context.close();
    }
  });
});
