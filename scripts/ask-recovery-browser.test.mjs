import assert from 'node:assert/strict';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('Ask recovers stalled connections and suspended windows', { timeout: 90_000 }, async t => {
  const app = await startAskFixture(t);
  async function session(t, account) {
    const { page, context, visit } = await app.session(account, { width: 820, height: 1024 });
    t.after(() => context.close());
    await visit('/');
    await page.clock.install();
    const button = name => page.getByRole('button', { name, exact: true });
    const field = page.getByRole('textbox', { name: 'Ask a question' });
    return { page, button, field, log: page.getByRole('log') };
  }

  // Leave intercepted reads unanswered to simulate a dead connection without an EOF.
  for (const [name, path] of [['status', '**/api/tutor'], ['history', '**/api/ask/threads*']]) {
    await t.test(`a hanging ${name} read offers Try again`, async t => {
      const { page, button, field } = await session(t, 'slow-' + name);
      const timeout = page.waitForRequest(req => req.url().endsWith('/api/diagnostics')
        && req.postDataJSON().stage === 'ask.readTimeout');
      await page.route(path, () => {}, { times: 1 });
      await Promise.all([page.waitForRequest(path), button('Ask').click()]);
      await page.clock.fastForward(16_000);
      const report = (await timeout).postDataJSON();
      assert.deepEqual(Object.keys(report).sort(), ['elapsedMs', 'stage']);
      assert.ok(report.elapsedMs >= 15_000);
      await button('Try again').click();
      await field.fill('Can we start?');
      await button('Send').click();
      await page.getByText('Reply to: Can we start?').waitFor();
    });
  }

  await t.test('reopening the panel or restoring a sleeping window cancels a stalled connection', async t => {
    const { page, button, field } = await session(t, 'sleeping-window');
    const path = '**/api/ask/threads*';
    await page.route(path, () => {}, { times: 2 });
    await Promise.all([page.waitForRequest(path), button('Ask').click()]);
    await button('Close Ask').click();
    await Promise.all([page.waitForRequest(path), button('Ask').click()]);
    await page.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    await field.waitFor();
    assert.ok(await button('Try again').isHidden());
  });

  await t.test('coming online recovers a saved reply when the stream never opened', async t => {
    const { page, button, field, log } = await session(t, 'online-stream');
    const path = '**/api/tutor/stream?*';
    const text = 'What does input return?';
    await page.route(path, () => {}, { times: 1 });
    await button('Ask').click();
    await field.fill(text);
    await Promise.all([page.waitForRequest(path), field.press('Enter')]);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await log.getByText('Reply to: ' + text).waitFor();
    assert.equal(app.posts.filter(post => post.text === text).length, 1);
  });

  await t.test('waking resumes at the last complete frame without resending the question', async t => {
    const { page, button, field, log } = await session(t, 'sleeping-stream');
    const text = 'Why do we double this value?';
    const finish = app.hold(text);
    t.after(finish);
    app.scriptAnswer(text, { initial: [{ type: 'answer', delta: 'Count the pairs.' }], reply: 'Count the pairs. What repeats?' });
    await button('Ask').click();
    await field.fill(text);
    await field.press('Enter');
    await log.getByText('Count the pairs.', { exact: true }).waitFor();
    await field.fill('And with an odd count?');
    const resumed = page.waitForRequest('**/api/tutor/stream?*');
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    assert.equal(new URL((await resumed).url()).searchParams.get('startIndex'), '1');
    finish();
    await log.getByText('Count the pairs. What repeats?', { exact: true }).waitFor();
    assert.equal(await field.inputValue(), 'And with an odd count?');
    assert.equal(app.posts.filter(post => post.text === text).length, 1);
  });

  await t.test('an idle reply reconnects, bounds retries, and can resume manually', async t => {
    const { page, button, field, log } = await session(t, 'idle-stream');
    const text = 'What should I try on a tiny input?';
    const finish = app.hold(text);
    t.after(finish);
    await button('Ask').click();
    await field.fill(text);
    await field.press('Enter');
    await log.getByText('Thinking…', { exact: true }).waitFor();
    const turn = app.posts.find(post => post.text === text);
    const offsets = () => app.requests.filter(request => request.turnId === turn.turnId).map(request => request.startIndex);
    const retry = button('Retry');
    for (let i = 0; i < 24 && !await retry.isVisible(); i++) {
      await page.clock.fastForward(31_000);
    }
    await retry.waitFor();
    const reads = offsets();
    assert.ok(reads.length > 1 && reads.length <= 9, JSON.stringify(reads));
    assert.ok(reads.slice(1).every(index => index === 1));
    await page.clock.fastForward(60_000);
    assert.deepEqual(offsets(), reads, 'automatic retries stopped');
    finish();
    await retry.click();
    await log.getByText('Reply to: ' + text).waitFor();
    assert.equal(app.posts.filter(post => post.text === text).length, 1);
  });
});
