import assert from 'node:assert/strict';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('an accepted coding submission opens next steps after the award', { timeout: 180_000 }, async (t) => {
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
    const award = page.getByRole('dialog', { name: 'Problem solved!' });
    const next = page.getByRole('dialog', { name: 'Up next' });
    const repeat = page.getByRole('dialog', { name: 'Submission accepted' });
    const reopen = results.getByRole('button', { name: 'Submission details' });
    const ask = page.getByRole('dialog', { name: 'Ask', exact: true });
    const followUp = next.locator('a[href^="/text/"]');
    const solution = 'from itertools import groupby\nprint(max(len(list(group)) for _, group in groupby(input())))';
    await page.emulateMedia({ reducedMotion: 'reduce' });
    let hold = true;
    const release = Promise.withResolvers();
    await context.route('**/api/progress', async (route) => {
      if (hold && route.request().method() === 'POST') await release.promise;
      await route.fallback();
    });
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    await ask.getByRole('button', { name: 'Where should I start?' }).waitFor();
    await editor.fill(solution);
    await ask.getByRole('button', { name: 'What should I check in my code?' }).waitFor();
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await results.getByText('Passed', { exact: true }).waitFor({ timeout: 60_000 });
    await ask.getByRole('button', { name: 'What else should I test?' }).waitFor();
    assert.equal(await award.count(), 0);
    assert.equal(await next.count(), 0);

    const saving = page.waitForResponse(response => new URL(response.url()).pathname === '/api/progress' && response.request().method() === 'POST', { timeout: 60_000 });
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await repeat.getByText('Checking XP…', { exact: true }).waitFor({ timeout: 60_000 });
    const before = await repeat.getByRole('button', { name: 'Continue' }).boundingBox();
    hold = false;
    release.resolve();
    const saved = await saving;
    const { progress } = await saved.json();
    assert.equal(progress.latest.attemptId, saved.request().postDataJSON().attemptId);
    assert.equal(progress.solved, true);
    await award.waitFor({ timeout: 60_000 });
    assert.deepEqual(await award.getByRole('button', { name: 'Continue' }).boundingBox(), before);
    assert.equal(await award.getByText('+1 XP', { exact: true }).count(), 1);
    const heading = award.getByRole('heading', { level: 2 });
    assert.equal(await heading.evaluate((element) => document.activeElement === element), true);
    await award.getByRole('button', { name: 'Continue', exact: true }).click();
    await next.waitFor();
    assert.equal(await followUp.getAttribute('href'), relatedHref);
    assert.equal(await next.locator('a[href^="/practice/"]').count(), 1);
    await page.keyboard.press('Escape');
    await next.waitFor({ state: 'hidden' });
    await results.getByText('Accepted', { exact: true }).waitFor();
    await ask.getByRole('button', { name: 'Review code quality', exact: true }).waitFor();
    assert.equal(await ask.getByRole('button', { name: 'Where should I start?' }).count(), 0);
    assert.equal(await results.getByRole('link').count(), 0);
    await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Submission details');
    await reopen.click();
    await award.getByRole('button', { name: 'Continue' }).click();
    await followUp.click();
    await page.waitForURL(target.href);
    const back = page.locator('a[href="/practice/longest-run?topic=scan-input"]').first();
    await back.click();
    await page.waitForFunction(() => document.querySelector('.cm-content')?.textContent.includes('groupby(input())'));

    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await repeat.waitFor({ timeout: 60_000 });
    assert.equal(await award.count(), 0);
    await repeat.getByText('0 new XP', { exact: true }).waitFor();
    assert.match(await repeat.innerText(), /You already earned XP/);
    await repeat.getByRole('button', { name: 'Continue' }).click();
    await next.getByRole('button', { name: 'Back to test results' }).click();
    await next.waitFor({ state: 'hidden' });

    await editor.fill('import time\ntime.sleep(0.06)\n' + solution);
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await editor.fill(solution + '\n# edited while running');
    await reopen.waitFor({ timeout: 60_000 });
    assert.equal(await next.count(), 0);
    assert.match(await results.innerText(), /Code changed since this run/);
    await reopen.click();
    await repeat.getByRole('button', { name: 'Continue' }).click();
    await next.waitFor();
    await next.getByRole('button', { name: 'Back to test results' }).click();

    await editor.fill('print(0)');
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await results.getByText('Wrong output', { exact: true }).waitFor({ timeout: 60_000 });
    assert.equal(await award.count(), 0);
    assert.equal(await next.count(), 0);
    assert.equal(await reopen.count(), 0);
  } finally {
    await context.close();
  }
});
