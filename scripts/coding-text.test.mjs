import assert from 'node:assert/strict';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('an accepted coding submission offers its related text problem alongside the next coding exercise', { timeout: 180_000 }, async (t) => {
  const app = await startAskFixture(t);
  const { page, visit, context } = await app.session('coding-follow-up');
  try {
    await visit('/practice/longest-run?topic=scan-input');
    const description = page.getByRole('region', { name: 'Related text problems' });
    const relatedHref = await description.getByRole('link').first().getAttribute('href');
    assert.match(relatedHref, /^\/text\//);
    const target = new URL(relatedHref, app.origin);
    assert.equal(target.searchParams.get('from'), 'practice');
    assert.equal(target.searchParams.get('exercise'), 'longest-run');
    assert.equal(target.searchParams.get('topic'), 'scan-input');

    const editor = page.getByRole('textbox', { name: 'Python editor' });
    const results = page.getByRole('region', { name: 'Test cases and results' });
    const extra = results.locator('a[href^="/text/"]');
    await editor.fill('from itertools import groupby\nprint(max(len(list(group)) for _, group in groupby(input())))');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await results.getByText('Passed', { exact: true }).waitFor({ timeout: 60_000 });
    assert.equal(await extra.count(), 0);

    const [saved] = await Promise.all([
      page.waitForResponse(response => new URL(response.url()).pathname === '/api/progress' && response.request().method() === 'POST', { timeout: 60_000 }),
      page.getByRole('button', { name: 'Submit', exact: true }).click()
    ]);
    const { progress } = await saved.json();
    assert.equal(progress.latest.attemptId, saved.request().postDataJSON().attemptId);
    assert.equal(progress.solved, true);
    await results.getByText('Accepted', { exact: true }).waitFor({ timeout: 60_000 });
    assert.equal(await extra.count(), 1);
    assert.equal(await extra.getAttribute('href'), relatedHref);
    assert.equal(await results.getByRole('link', { name: /Next problem/ }).count(), 1);
    await page.keyboard.press('Escape');
    await extra.click();
    await page.waitForURL(target.href);
    const back = page.locator('a[href="/practice/longest-run?topic=scan-input"]').first();
    await back.click();
    await page.waitForFunction(() => document.querySelector('.cm-content')?.textContent.includes('groupby(input())'));

    await editor.fill('print(0)');
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await results.getByText('Wrong output', { exact: true }).waitFor({ timeout: 60_000 });
    assert.equal(await extra.count(), 0);
  } finally {
    await context.close();
  }
});
