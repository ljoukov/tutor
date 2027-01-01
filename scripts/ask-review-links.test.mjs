import assert from 'node:assert/strict';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('Ask distinguishes a draft from the accepted solution, including in older conversations', { timeout: 90_000 }, async t => {
  const app = await startAskFixture(t);
  const accepted = { questionId: 'next-ticket', attemptId: 'saved', passed: true, passedCases: 7, totalCases: 7,
    recordedAt: '2026-12-19T12:00:00Z' };
  const failed = { ...accepted, attemptId: 'failed', passed: false, passedCases: 2, recordedAt: '2026-12-20T12:00:00Z' };
  const record = { solved: true, attempts: 2, latest: failed, firstSolved: accepted, best: accepted };
  const prompt = 'How can I improve my solution quality?';
  // Older saved turns have the quality action but no qualityReview field.
  app.scriptAnswer(prompt, { reply: 'The name ticket makes the update clear.' });
  const freeText = 'Can you review my code?';
  app.scriptAnswer(freeText, { qualityReview: true, reply: 'A single expression is enough.' });
  for (const width of [320, 1280]) await t.test(String(width), async t => {
    const { page, context, visit, reload } = await app.session('ask-reviews-' + width, { width, height: 842 });
    t.after(() => context.close());
    await context.route('**/api/progress', route => route.fulfill({ json: { progress: { 'next-ticket': record } } }));
    await context.route('**/api/python/draft?*', route => route.fulfill({ json: { draft: null, assisted: false } }));
    await page.emulateMedia({ colorScheme: width === 320 ? 'dark' : 'light', reducedMotion: 'reduce' });
    await visit('/practice/next-ticket');
    if (width === 320) await page.getByRole('button', { name: 'Code', exact: true }).click();
    await page.getByRole('textbox', { name: 'Python editor' }).focus();
    await page.keyboard.insertText('ticket = int(input())\nprint(ticket + 2)');
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Ask', exact: true });
    const log = panel.getByRole('log');
    const link = log.getByRole('link', { name: 'View full code review', exact: true });
    const quick = panel.getByRole('button', { name: 'Quick review', exact: true });
    await quick.click();
    const target = '/practice/next-ticket/review?attempt=saved';
    assert.equal(await link.getAttribute('href'), target);
    await log.getByText('For your accepted solution', { exact: true }).waitFor();
    await reload();
    await link.waitFor();
    assert.equal(await quick.count(), 1);
    const field = panel.getByRole('textbox', { name: 'Ask a question' });
    await field.fill(freeText);
    await field.press('Enter');
    assert.equal(await link.nth(1).getAttribute('href'), target);
    assert.equal(await log.getByText('For your accepted solution', { exact: true }).count(), 2);
    assert.ok(await log.evaluate(node => node.scrollWidth <= node.clientWidth));
    await link.nth(1).click();
    await page.waitForURL(target);
    await page.getByRole('link', { name: 'Back to problem' }).waitFor();
    assert.equal(await panel.isVisible(), false);
  });
});
