import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('an unassisted blank-editor check and a check with help record different evidence', { timeout: 120_000 }, async (t) => {
  const app = await startAskFixture(t);
  const { page, context, visit, reload } = await app.session('adaptive-assessment-browser');

  async function submit(mode, assistance, code, accepted = true) {
    const editor = page.getByRole('textbox', { name: 'Python editor' });
    assert.equal((await editor.innerText()).trim(), '');
    await editor.focus();
    await page.keyboard.insertText(code);
    const saved = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/progress'
      && response.request().method() === 'POST', { timeout: 60_000 });
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    const response = await saved;
    assert.deepEqual(response.request().postDataJSON().assessment, mode ? { mode, assistance } : undefined);
    const { progress } = await response.json();
    assert.equal(progress.solved, accepted);
    assert.equal(Boolean(progress.firstIndependent), accepted && !!mode && assistance === 'none');
  }

  try {
    await visit('/progress');
    const topics = page.getByLabel('Practice by question type');
    await topics.getByRole('link', { name: /Next ticket/ }).click();
    await page.getByText('Quick check', { exact: true }).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('mode'), 'check');
    assert.equal(await page.getByText('Read one integer and print one integer', { exact: true }).count(), 0);
    assert.equal(await page.getByRole('link', { name: /Try a smaller problem/ }).count(), 0);
    await submit('check', 'none', 'print(int(input()) + 1)');
    await visit('/progress');
    await page.getByRole('heading', { name: 'Progress', exact: true }).waitFor();
    const shortImplementation = topics.getByRole('region', { name: /^Q1\b/ });
    const inputTopic = shortImplementation.getByRole('listitem').filter({
      has: page.getByRole('heading', { name: 'Read and scan input', exact: true })
    });
    await inputTopic.getByText('Practised', { exact: true }).waitFor();
    await shortImplementation.getByText('0 of 4 topics solved independently', { exact: true }).waitFor();
    const continuation = inputTopic.getByRole('link', { name: /Longest run/ });
    assert.equal(await continuation.getAttribute('href'), '/practice/longest-run?topic=scan-input');
    await continuation.click();
    await page.getByRole('heading', { name: 'Longest run', exact: true }).waitFor();
    assert.equal(new URL(page.url()).searchParams.has('mode'), false);

    await visit('/practice/vote-cards?mode=check');
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    const ask = page.getByRole('dialog', { name: 'Ask', exact: true });
    await ask.getByRole('textbox', { name: 'Ask a question' }).fill('What should I count in each row?');
    await ask.getByRole('textbox', { name: 'Ask a question' }).press('Enter');
    await page.getByRole('button', { name: 'Close Ask' }).click();
    await page.getByText('Practice attempt', { exact: true }).waitFor();
    await reload();
    await page.getByText('Practice attempt', { exact: true }).waitFor();
    assert.ok(await page.getByRole('link', { name: 'See a worked example' }).getAttribute('href'));
    await submit('check', 'used', 'print(sum(sum(map(int, input().split())) >= 2 for _ in range(int(input()))))');
    const award = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: 'Continue', exact: true }) });
    await award.getByRole('button', { name: 'Continue', exact: true }).click();
    const nextSteps = page.getByRole('dialog', { name: 'Up next' });
    await nextSteps.waitFor();
    assert.doesNotMatch(await nextSteps.innerText(), /smaller problem|worked example/i);
    await nextSteps.getByRole('button', { name: 'Review results' }).click();
    assert.doesNotMatch(await page.getByRole('article').innerText(), /smaller problem|worked example/i);

    await visit('/practice/bank-warmest-room');
    await submit(null, null, 'print("X")', false);
    const suggestion = page.getByRole('link', { name: 'Next problem · Display reading', exact: true });
    await suggestion.waitFor();
    assert.equal(await suggestion.count(), 1);
    assert.ok(await page.getByRole('link', { name: 'Worked example', exact: true }).getAttribute('href'));

    await visit('/practice/bank-first-breach');
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    const composer = ask.getByRole('textbox', { name: 'Ask a question' });
    await composer.fill('Which reading should I compare to the threshold?');
    await composer.press('Enter');
    await visit('/practice/bank-first-breach?mode=check');
    await page.getByText('Practice attempt', { exact: true }).waitFor();

    await visit('/practice/bag-of-letters-route?mode=transfer');
    await page.getByText('Mixed check', { exact: true }).waitFor();
    const description = page.getByRole('article');
    assert.doesNotMatch(await description.innerText(), /breadth.first search|look at a smaller|try a smaller problem/i);
    assert.equal(await page.getByRole('link', { name: 'Next problem', exact: true }).count(), 0);
  } finally {
    await context.close();
  }
});
