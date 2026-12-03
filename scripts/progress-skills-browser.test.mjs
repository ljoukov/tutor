import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('Progress shows stable skills and links to history on a narrow screen', { timeout: 90_000 }, async (t) => {
  const app = await startAskFixture(t);
  const { page, context, visit } = await app.session('skill-progress-test', { width: 390, height: 844 });
  try {
    await visit('/progress');
    await page.getByRole('heading', { name: 'Progress', exact: true }).waitFor();
    const groups = page.getByLabel('Skills by question type');
    assert.equal(await groups.getByRole('heading').count(), 3);
    assert.equal(await groups.getByRole('listitem').count(), 15);
    assert.equal(await groups.getByText('First check', { exact: true }).count(), 15);
    assert.doesNotMatch(await groups.innerText(), /\d+ of \d+ solved|Untried/);
    assert.equal(await page.getByText('Next up', { exact: true }).count(), 1);
    assert.equal(await page.getByRole('link', { name: 'Paper archive' }).getAttribute('href'), '/curriculum/papers');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Progress fits without sideways scrolling');
    if (process.env.BIO_PROGRESS_SCREENSHOT) await page.screenshot({ path: process.env.BIO_PROGRESS_SCREENSHOT, fullPage: true });
    await page.getByRole('link', { name: 'Exercise history', exact: true }).click();
    await page.getByRole('heading', { name: 'Exercise history', exact: true }).waitFor();
    assert.ok(page.url().endsWith('/progress/history'));
  } finally {
    await context.close();
  }
});
