import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('Progress gives each topic a suggested problem and a way to browse more', { timeout: 90_000 }, async (t) => {
  const app = await startAskFixture(t);

  await t.test('desktop shows the three tracks and no solved problems in topic suggestions', async () => {
    const { page, context, visit } = await app.session('skill-progress-desktop', { width: 1440, height: 900 });
    try {
      await page.emulateMedia({ colorScheme: 'dark' });
      await visit('/progress');
      const groups = page.getByLabel('Practice by question type');
      const tracks = groups.getByRole('region', { name: /^Q[123]\b/ });
      assert.equal(await tracks.count(), 3);
      for (const [index, count] of [4, 5, 6].entries()) {
        await tracks.nth(index).getByText(`0 of ${count} topics solved independently`, { exact: true }).waitFor();
      }
      const rows = groups.getByRole('listitem');
      assert.deepEqual(await rows.evaluateAll((items) => items.map((item) => item.querySelectorAll('a[href]').length)),
        Array(15).fill(2));
      const first = groups.getByRole('link', { name: /Next ticket/ });
      assert.equal(await first.getAttribute('href'), '/practice/next-ticket?topic=scan-input&mode=check');
      await first.getByText('Easy', { exact: true }).waitFor();
      assert.equal(await groups.getByRole('listitem').getByText(/^(Easy|Medium|Hard)$/).count(), 15);
      const more = groups.getByRole('link', { name: 'More problems for Read and scan input', exact: true });
      const destination = new URL(await more.getAttribute('href'), app.origin);
      assert.equal(destination.pathname, '/curriculum');
      assert.equal(destination.searchParams.get('view'), 'bank');
      assert.equal(destination.searchParams.get('skill'), 'scan-input');
      assert.equal(destination.searchParams.get('status'), 'unsolved');
      assert.doesNotMatch(await page.locator('main').innerText(), /first check|ready for a check|start check|untried|\b(?:core|stretch)\b/i);
      if (process.env.BIO_PROGRESS_DESKTOP_SCREENSHOT) {
        await page.screenshot({ path: process.env.BIO_PROGRESS_DESKTOP_SCREENSHOT, fullPage: true });
      }

      const solved = ['next-ticket', 'display-reading', 'longest-run'];
      const saved = await page.evaluate(async (questionIds) => Promise.all(questionIds.map(async (questionId) => {
        const response = await fetch('/api/progress', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-bio-progress-account': 'skill-progress-desktop' },
          body: JSON.stringify({ questionId, attemptId: crypto.randomUUID(), recordedAt: new Date().toISOString(),
            passed: true, passedCases: 4, totalCases: 4 })
        });
        return response.ok;
      })), solved);
      assert.deepEqual(saved, [true, true, true]);

      await visit('/progress');
      await first.waitFor({ state: 'hidden' });
      await rows.filter({ has: page.getByRole('heading', { name: 'Read and scan input', exact: true }) })
        .getByText('Practised', { exact: true }).waitFor();
      await more.click();
      await page.waitForURL(destination.href);
      const bank = page.getByRole('region', { name: 'Problem bank' });
      const problems = (scope, id) => scope.locator(`a[href^="/practice/${id}?"]`);
      await bank.getByRole('combobox', { name: 'Status' }).waitFor();
      for (const id of solved) assert.equal(await problems(bank, id).count(), 0);
      await bank.getByRole('combobox', { name: 'Status' }).selectOption('solved');
      await page.waitForURL((url) => url.searchParams.get('status') === 'solved');
      for (const id of solved) await problems(bank, id).getByText('Solved', { exact: true }).waitFor();

      await visit('/curriculum?topic=scan-input');
      const topic = page.getByRole('region', { name: 'Read and scan input' });
      await topic.getByRole('link', { name: /More problems/ }).waitFor();
      for (const id of solved) assert.equal(await problems(topic, id).count(), 0);

      await visit('/practice/stream-fragment?topic=scan-input');
      const back = page.getByRole('navigation', { name: 'Practice problems' })
        .getByRole('link', { name: 'Read and scan input', exact: true });
      assert.equal(await back.getAttribute('href'), '/curriculum?topic=scan-input');
    } finally {
      await context.close();
    }
  });

  await t.test('phone track buttons switch between linked topics', async () => {
    const { page, context, visit, reload } = await app.session('skill-progress-phone', { width: 390, height: 844 });
    try {
      await visit('/progress');
      const groups = page.getByLabel('Practice by question type');
      const visibleTrack = groups.getByRole('region', { name: /^Q[123]\b/ });
      await visibleTrack.getByText('0 of 4 topics solved independently', { exact: true }).waitFor();
      assert.equal(await visibleTrack.count(), 1);
      assert.equal(await visibleTrack.getByRole('link').count(), 8);

      await page.getByRole('button', { name: 'Q3', exact: true }).click();
      await groups.getByRole('heading', { name: /^Q3\b/ }).waitFor();
      assert.equal(await visibleTrack.count(), 1);
      assert.equal(await visibleTrack.getByRole('link').count(), 12);
      assert.equal(await page.getByRole('button', { name: 'Q3', exact: true }).getAttribute('aria-pressed'), 'true');
      await visibleTrack.getByRole('link', { name: 'More problems for Enumeration and symmetry', exact: true }).click();
      await page.waitForURL((url) => url.pathname === '/curriculum' && url.searchParams.get('skill') === 'enumerate');
      const filters = new URL(page.url());
      assert.equal(filters.searchParams.get('status'), 'unsolved');
      assert.equal(filters.searchParams.get('track'), null);
      const library = page.getByRole('region', { name: 'Problem bank' });
      const prerequisite = library.locator('a[href^="/practice/two-stamps?"]');
      await prerequisite.getByText('Two stamps', { exact: true }).waitFor();
      await prerequisite.getByText('Q1', { exact: true }).waitFor();
      await prerequisite.click();
      await page.getByRole('heading', { name: 'Two stamps', exact: true }).waitFor();
      await page.getByRole('link', { name: 'Problem bank', exact: true }).click();
      await page.waitForURL(filters.href);
      await prerequisite.waitFor();

      await visit('/progress');
      await page.getByRole('button', { name: 'Q2', exact: true }).click();
      await page.waitForURL((url) => url.pathname === '/progress' && url.searchParams.get('track') === '2');
      await reload();
      await groups.getByRole('heading', { name: /^Q2\b/ }).waitFor();
      assert.equal(await visibleTrack.count(), 1);
      assert.equal(await visibleTrack.getByRole('link').count(), 10);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Progress fits without sideways scrolling');
      if (process.env.BIO_PROGRESS_SCREENSHOT) {
        await page.screenshot({ path: process.env.BIO_PROGRESS_SCREENSHOT, fullPage: true });
      }

      const queue = visibleTrack.getByRole('link', { name: /The counter queue/ });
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
