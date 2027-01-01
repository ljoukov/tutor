import assert from 'node:assert/strict';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('Ask follows the visible test result and distinguishes runs from verdicts', { timeout: 90_000 }, async t => {
  const app = await startAskFixture(t);
  const { page, visit, context } = await app.session('ask-runs');
  t.after(() => context.close());
  await context.route('**/api/settings', route => route.fulfill({ json: { runtime: 'daytona', daytonaAvailable: true } }));
  await context.route('**/api/python/draft*', route => route.fulfill({ json: { draft: null, assisted: false } }));
  await context.route('**/api/python/run', route => {
    const { code, cases } = route.request().postDataJSON();
    const results = cases.map(({ output }) => {
      if (code === 'raise ValueError') return { status: 'error', stdout: '', stderr: 'ValueError', durationMs: 2 };
      const stdout = /^print\((\d)\)$/.exec(code)?.[1] ?? output;
      return { status: stdout === output ? 'passed' : 'wrong-answer', stdout, stderr: '', durationMs: 2 };
    });
    return route.fulfill({ json: { results } });
  });
  await page.addInitScript(() => {
    window.addEventListener('bio:practice-activity', event => {
      if (event.detail.kind === 'run') window.latestRun = event.detail;
    });
  });

  const button = name => page.getByRole('button', { name, exact: true });
  const editor = page.getByRole('textbox', { name: 'Python editor' });
  const consoleArea = page.getByLabel('Test cases and results', { exact: true });
  async function ask(text) {
    await button('Ask').click();
    const field = page.getByRole('textbox', { name: 'Ask a question' });
    await field.fill(text);
    await field.press('Enter');
    await page.getByRole('log').getByText('Reply to: ' + text).waitFor();
    await button('Close Ask').click();
    return app.posts.at(-1);
  }

  await visit('/practice/longest-run');
  await editor.fill('print(0)');
  await button('Run').click();
  await button('Example 2 · Wrong output').click();
  const selected = await ask('Why did this one fail?');
  assert.match(selected.runOutput, /^Example 2: wrong-answer\n0\/2 examples passed\.\nInput:\nABABA\n/);
  assert.doesNotMatch(selected.runOutput, /AABCCC/);
  const revised = 'print(len(input()))';
  await editor.fill(revised);
  const current = await ask('Does this change help?');
  assert.equal(current.code, revised);
  assert.equal(current.runOutput, 'The code has changed since this run.\n' + selected.runOutput);
  app.failOnce('Help me debug this run (Example 2 · Wrong output).');
  await button('Ask about this result').click();
  await button('Retry').waitFor();
  const failedId = app.posts.at(-1).turnId;
  await button('Close Ask').click();
  await button('Ask about this result').click();
  await page.getByRole('log').getByText(/Reply to: Help me debug/).waitFor();
  assert.ok(failedId);
  assert.equal(app.posts.at(-1).turnId, failedId);
  assert.equal(app.posts.at(-1).code, 'print(0)');
  assert.equal(app.posts.at(-1).runOutput, selected.runOutput);
  await button('Close Ask').click();

  await button('Run').click();
  await button('Example 1 · Passed').waitFor();
  assert.match((await ask('What did I check?')).runOutput, /^Example 1: passed\n2\/2 examples passed\./);

  await editor.fill('print(1)');
  await button('Submit').click();
  const cases = consoleArea.getByRole('combobox', { name: 'Test result case' });
  await cases.selectOption('3');
  assert.match((await ask('How about this case?')).runOutput, /^Case 4: wrong-answer\n2\/8 test cases passed\.\nInput:\nAAAAAA\n/);
  await cases.selectOption('1');
  assert.match((await ask('Did this one pass?')).runOutput, /^Case 2: passed\n2\/8 test cases passed\./);

  await editor.fill('print(0)');
  await button('Test cases').click();
  await button('Custom').click();
  await consoleArea.getByLabel('Input', { exact: true }).fill('CCC');
  await button('Run').click();
  const complete = consoleArea.getByText('Run complete', { exact: true });
  await complete.waitFor();
  assert.doesNotMatch(await consoleArea.innerText(), /wrong output|passed/i);
  assert.equal(await page.evaluate(() => window.latestRun.outcome), undefined);
  const custom = await ask('What did my program print?');
  assert.match(custom.runOutput, /^Custom case: unchecked\nInput:\nCCC\nNo expected output supplied\.\nOutput:\n0/);

  await editor.fill('raise ValueError');
  await button('Run').click();
  await consoleArea.getByText('Runtime error', { exact: true }).waitFor();
  assert.match((await ask('What exception occurred?')).runOutput, /^Custom case: error\n[\s\S]*ValueError/);

  await editor.fill('print(0)');
  await button('Test cases').click();
  await consoleArea.getByLabel('Expected output').fill('3');
  await button('Run').click();
  await consoleArea.getByText('Wrong output', { exact: true }).waitFor();
  assert.match((await ask('What about my expectation?')).runOutput, /Expected \(student supplied\):\n3/);

  await page.route('**/api/python/run', route => route.fulfill({ status: 503, json: { message: 'Cloud Python is unavailable.' } }), { times: 1 });
  await button('Run').click();
  await button('Ask about this error').waitFor();
  assert.equal((await ask('What went wrong?')).runOutput, 'Runner error: Cloud Python is unavailable.');
  const gate = Promise.withResolvers();
  await page.route('**/api/python/run', async route => { await gate.promise; await route.abort(); }, { times: 1 });
  try {
    await Promise.all([page.waitForRequest('**/api/python/run'), button('Run').click()]);
    await button('Stop').click();
  } finally { gate.resolve(); }
  await consoleArea.getByText('Run stopped.', { exact: true }).waitFor();
  assert.equal((await ask('Did this run finish?')).runOutput, 'Run stopped.');
});
