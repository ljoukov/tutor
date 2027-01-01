import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

// Seven real Python submissions across fresh browser loads, including a failed check and a corrected retry.
test('an unassisted blank-editor check and a check with help record different evidence', { timeout: 210_000 }, async (t) => {
  const app = await startAskFixture(t);
  const { page, context, visit, reload } = await app.session('adaptive-assessment-browser');

  async function submit(mode, assistance, code, accepted = true, retry = false) {
    const editor = page.getByRole('textbox', { name: 'Python editor' });
    if (!retry) assert.equal((await editor.innerText()).trim(), '');
    await editor.focus();
    if (retry) await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.insertText(code);
    const saved = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/progress'
      && response.request().method() === 'POST', { timeout: 60_000 });
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    const response = await saved;
    assert.deepEqual(response.request().postDataJSON().assessment, mode ? { mode, assistance } : undefined);
    const { progress } = await response.json();
    assert.equal(progress.solved, accepted);
    assert.equal(Boolean(progress.firstIndependent), accepted && !!mode && assistance === 'none');
    return progress.latest;
  }

  try {
    await visit('/');
    await page.getByRole('link', { name: 'Start practice', exact: true }).click();
    await page.getByText('Warm-up', { exact: true }).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('mode'), 'check');
    assert.equal(await page.getByText('Read one integer and print one integer', { exact: true }).count(), 0);
    assert.equal(await page.getByRole('link', { name: /Try a (smaller|related) problem/ }).count(), 0);
    await submit('check', 'none', 'print(int(input()) + 1)');
    const stepReceipt = page.getByRole('dialog').filter({ hasText: 'Stepping stone solved' });
    await stepReceipt.locator('a[href^="/curriculum?topic="]').waitFor();
    // A title, an explanation of the rating, or a guide would reveal the method.
    await visit('/practice/packing-trays?mode=check');
    const first = await submit('check', 'none', 'print(-1)', false);
    assert.equal(await page.getByRole('link', { name: 'Read the topic guide' }).count(), 0);
    const corrected = await submit('check', 'none', 'n, k = map(int, input().split())\nprint((n+k-1)//k)', true, true);
    assert.ok(first.checkSession && first.checkSession === corrected.checkSession);
    await visit('/practice/vote-cards?mode=check');
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    const ask = page.getByRole('dialog', { name: 'Ask', exact: true });
    await ask.getByRole('textbox', { name: 'Ask a question' }).fill('What should I count in each row?');
    await ask.getByRole('textbox', { name: 'Ask a question' }).press('Enter');
    await page.getByRole('button', { name: 'Close Ask' }).click();
    await page.getByText('Practice attempt', { exact: true }).waitFor();
    await reload();
    await page.getByText('Practice attempt', { exact: true }).waitFor();
    const related = page.getByRole('link', { name: /Try a related problem.*Two baskets/i });
    assert.equal(await related.getAttribute('href'), '/practice/two-baskets');
    assert.equal(await related.locator('[data-rating]').innerText(), '800');
    assert.ok(await page.getByRole('link', { name: 'Read the topic guide', exact: true }).getAttribute('href'));
    await submit('check', 'used', 'print(sum(sum(map(int, input().split())) >= 2 for _ in range(int(input()))))');
    const award = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: 'Continue', exact: true }) });
    await award.getByText('Practised', { exact: true }).waitFor();
    await award.getByRole('button', { name: 'Continue', exact: true }).click();
    const nextSteps = page.getByRole('dialog', { name: 'Up next' });
    await nextSteps.waitFor();
    assert.doesNotMatch(await nextSteps.innerText(), /(?:smaller|related) problem|topic guide/i);
    await nextSteps.getByRole('button', { name: 'Back to test results' }).click();
    assert.doesNotMatch(await page.getByRole('article').innerText(), /(?:smaller|related) problem|topic guide/i);

    await visit('/practice/bank-warmest-room');
    await submit(null, null, 'print("X")', false);
    const suggestion = page.getByRole('link', { name: 'Next problem · Display reading', exact: true });
    await suggestion.waitFor();
    assert.equal(await suggestion.count(), 1);
    assert.match(await suggestion.innerText(), /Try a related problem/);
    assert.ok(await page.getByRole('link', { name: 'Read the topic guide', exact: true }).getAttribute('href'));

    await visit('/practice/longest-run');
    await submit(null, null, 'print(0)', false);
    const step = page.getByRole('link', { name: 'Next problem · Stones on the Table', exact: true });
    assert.match(await step.getAttribute('href'), /^\/practice\/stone-removals\?topic=\d\.\d\d$/);
    assert.match(await step.innerText(), /Try a smaller problem/);
    assert.equal(await page.getByRole('link', { name: 'Read the topic guide', exact: true }).getAttribute('href'),
      '/curriculum?topic=1.07#worked-example');
    await step.click();
    await page.getByRole('heading', { name: 'Stones on the Table', exact: true }).waitFor();
    await submit(null, null, 'input()\ns = input()\nprint(sum(a == b for a, b in zip(s, s[1:])))');
    await award.getByRole('button', { name: 'Continue', exact: true }).click();
    const resume = nextSteps.getByRole('link', { name: 'Resume draft · Longest run', exact: true });
    assert.match(await resume.getAttribute('href'), /^\/practice\/longest-run\?topic=\d\.\d\d$/);
    await resume.click();
    await page.waitForURL('**/practice/longest-run?topic=*');
    const restored = page.getByRole('textbox', { name: 'Python editor' });
    await restored.filter({ hasText: 'print(0)' }).waitFor();
    assert.equal((await restored.innerText()).trim(), 'print(0)');

    await visit('/practice/bank-first-breach');
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    const composer = ask.getByRole('textbox', { name: 'Ask a question' });
    await composer.fill('Which reading should I compare to the threshold?');
    await composer.press('Enter');
    await visit('/practice/bank-first-breach?mode=check');
    await page.getByText('Practice attempt', { exact: true }).waitFor();

    await visit('/practice/bank-shift-audit?topic=1.01&mode=check');
    await page.getByText('Practice attempt', { exact: true }).waitFor();
    await visit('/practice/bank-warmest-room?mode=check');
    await page.getByText('Practice attempt', { exact: true }).waitFor();

    await visit('/practice/bag-of-letters-route?mode=transfer');
    await page.getByText('Mixed check', { exact: true }).waitFor();
    const description = page.getByRole('article');
    assert.doesNotMatch(await description.innerText(), /breadth.first search|look at a smaller|try a (smaller|related) problem/i);
    assert.equal(await page.getByRole('link', { name: 'Next problem', exact: true }).count(), 0);
  } finally {
    await context.close();
  }
});

test('a stepping stone taken before submitting leads back to the saved practice draft', { timeout: 120_000 }, async (t) => {
  const app = await startAskFixture(t);
  const { page, context, visit } = await app.session('step-without-failure');
  try {
    const editor = page.getByRole('textbox', { name: 'Python editor' });
    await visit('/practice/longest-run');
    await editor.focus();
    await page.keyboard.insertText('best = 0');
    await page.getByText('Stepping stones', { exact: true }).click();
    await page.getByRole('link', { name: 'Stones on the Table', exact: true }).click();
    await page.getByRole('heading', { name: 'Stones on the Table', exact: true }).waitFor();
    await editor.focus();
    await page.keyboard.insertText('input()\ns = input()\nprint(sum(a == b for a, b in zip(s, s[1:])))');
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Continue', exact: true }).click({ timeout: 60_000 });
    const resume = page.getByRole('link', { name: 'Resume draft · Longest run', exact: true });
    assert.equal(await resume.getAttribute('href'), '/practice/longest-run?topic=1.02');

    await visit('/');
    await page.getByRole('link', { name: 'Resume draft', exact: true }).click();
    await page.waitForURL('**/practice/longest-run?topic=*');
    await editor.filter({ hasText: 'best = 0' }).waitFor();
    assert.equal((await editor.innerText()).trim(), 'best = 0');
  } finally {
    await context.close();
  }
});
