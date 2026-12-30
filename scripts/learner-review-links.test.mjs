import assert from 'node:assert/strict';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('a completed check links its own accepted code from the award, practice and history', { timeout: 90_000 }, async (t) => {
  const app = await startAskFixture(t);
  const account = 'learner-review-links';
  const { context, page, visit } = await app.session(account, { width: 390, height: 844 });
  const grade = Promise.withResolvers();
  const first = { questionId: 'next-ticket', attemptId: 'first', passed: true, passedCases: 5, totalCases: 5,
    recordedAt: '2026-01-01T00:00:00.000Z' };
  let latest = first;
  try {
    await context.route('**/api/progress', route => {
      const post = route.request().method() === 'POST';
      if (post) latest = route.request().postDataJSON();
      const record = { attempts: latest === first ? 1 : 2, solved: true, best: first, firstSolved: first, latest };
      return route.fulfill({ json: { progress: post ? record : { 'next-ticket': record } } });
    });
    await context.route('**/api/quality?*', async route => {
      await grade.promise;
      await route.fulfill({ json: { status: 'rated', gems: 3 } });
    });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
    await visit('/practice/next-ticket?mode=check');
    const link = page.getByRole('link', { name: 'View code review', exact: true });
    assert.equal(await link.count(), 0, 'an earlier solve must not cue an independent check');
    await page.getByRole('button', { name: 'Code', exact: true }).click();
    await page.getByRole('textbox', { name: 'Python editor' }).focus();
    await page.keyboard.insertText('print(int(input()) + 1)');
    const saved = page.waitForResponse(response => new URL(response.url()).pathname === '/api/progress'
      && response.request().method() === 'POST', { timeout: 60_000 });
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await saved;
    await page.getByText('0 new XP').waitFor();
    assert.notEqual(latest.attemptId, first.attemptId);
    const target = '/practice/next-ticket/review?attempt=' + latest.attemptId;
    assert.equal(await link.getAttribute('href'), target);
    const before = await link.boundingBox();
    grade.resolve();
    await page.getByRole('link', { name: /3 \/ 3 Quality Gems.*View Progress/ }).waitFor();
    assert.deepEqual(await link.boundingBox(), before);
    await link.click();
    await page.waitForURL(target);
    await page.getByRole('link', { name: 'Back to problem' }).click();
    assert.equal(await link.getAttribute('href'), target);
    await visit('/progress/history');
    assert.equal(await link.getAttribute('href'), target);
    await page.evaluate(account => {
      localStorage.setItem('bio:paper:active:' + account, JSON.stringify({ id: 'sitting', year: 2024, deadline: Date.now() + 60_000 }));
      window.dispatchEvent(new Event('bio-paper-change'));
    }, account);
    await link.waitFor({ state: 'detached' });
  } finally {
    grade.resolve();
    await context.close();
  }
});
