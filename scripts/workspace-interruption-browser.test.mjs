import assert from 'node:assert/strict';
import test from 'node:test';
import { resumeStudy, startAskFixture } from './ask-browser-fixture.mjs';

async function leaveFullscreen(page) {
  await page.evaluate(() => document.exitFullscreen());
  await page.getByRole('combobox', { name: 'What interrupted you?', exact: true }).waitFor();
  assert.equal(await page.locator('dialog:modal').count(), 0, 'a native modal must not block the return prompt');
}

test('interrupted work stays in place until the student resumes', { timeout: 90_000 }, async t => {
  const app = await startAskFixture(t, { realFullscreen: true });

  await t.test('a submission finishes once while hidden and its next step survives another interruption', async () => {
    const { page, context, visit } = await app.session('interrupted-code');
    const release = Promise.withResolvers();
    const attempts = [];
    let evaluations = 0;
    try {
      await context.route('**/api/python/draft?*', route => route.fulfill({ json: { draft: null, assisted: false } }));
      await context.route('**/api/settings', route => route.fulfill({ json: { runtime: 'daytona', daytonaAvailable: true } }));
      await context.route('**/api/python/run', async route => {
        evaluations++;
        const { cases } = route.request().postDataJSON();
        await release.promise;
        await route.fulfill({ json: { results: cases.map(({ output }) => ({
          status: 'passed', durationMs: 5, stdout: output, stderr: ''
        })) } });
      });
      await context.route('**/api/progress', route => {
        if (route.request().method() === 'POST') attempts.push(route.request().postDataJSON());
        return route.fallback();
      });
      await context.route('**/api/quality?*', route => route.fulfill({ json: { status: 'rated', gems: 3, earned: 3 } }));
      await visit('/practice/next-ticket');
      await page.getByRole('button', { name: 'Enter full screen', exact: true }).click();
      const editor = page.getByRole('textbox', { name: 'Python editor' });
      await editor.focus();
      const originalEditor = await editor.elementHandle();
      const code = 'print(int(input()) + 1)';
      await page.keyboard.insertText(code);
      const started = page.waitForRequest('**/api/python/run');
      await page.getByRole('button', { name: 'Submit', exact: true }).click();
      await started;
      await leaveFullscreen(page);
      assert.equal(await editor.isVisible(), false);
      const saved = page.waitForResponse(response => response.url().endsWith('/api/progress') && response.request().method() === 'POST');
      release.resolve();
      await saved;
      assert.equal(await page.locator('dialog:modal').count(), 0);
      await page.keyboard.press('ControlOrMeta+Shift+Enter');
      await resumeStudy(page, { fullscreen: false });
      const receipt = page.getByRole('dialog').filter({ hasText: 'Quality Gems' });
      await receipt.getByRole('button', { name: 'Continue', exact: true }).click();
      const next = page.getByRole('dialog', { name: 'Up next' });
      await next.waitFor();
      await leaveFullscreen(page);
      await resumeStudy(page, { fullscreen: false });
      await next.getByRole('button', { name: 'Back to test results' }).click();
      await editor.waitFor();
      assert.equal(await originalEditor.evaluate(node => node.isConnected && node.innerText), code);
      assert.equal(evaluations, 1);
      assert.equal(attempts.length, 1);
      assert.equal(attempts[0].passedCases, attempts[0].totalCases);
    } finally {
      release.resolve();
      await context.close();
    }
  });

  await t.test('the answer and scratchpad survive an Android keyboard resize and fullscreen exit', async () => {
    const { page, context, visit } = await app.session('interrupted-writing', { width: 390, height: 844 });
    try {
      await context.route('**/api/text-completions?*', route => route.fulfill({ json: { completion: null } }));
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (Linux; Android 15)' });
        Object.defineProperty(screen, 'height', { value: 844 });
      });
      await page.emulateMedia({ colorScheme: 'dark' });
      await visit('/text/foundation-run-trace');
      await page.getByRole('button', { name: 'Enter full screen', exact: true }).click();
      await page.getByRole('button', { name: 'Write an answer' }).click();
      const answer = page.getByRole('textbox', { name: 'Your answer', exact: true });
      await answer.fill('The final pair is (3, 3).');
      const tabs = page.getByRole('navigation', { name: 'Question workspace' });
      await tabs.getByRole('button', { name: 'Python' }).click();
      const editor = page.getByRole('textbox', { name: 'Python editor' });
      await editor.focus();
      const originalEditor = await editor.elementHandle();
      await page.keyboard.insertText('print(');
      await page.setViewportSize({ width: 390, height: 502 });
      await page.waitForTimeout(250);
      assert.equal(await originalEditor.evaluate(node => document.activeElement === node), true);
      await page.keyboard.insertText('input())');
      await leaveFullscreen(page);
      assert.equal(await editor.isVisible(), false);
      await page.setViewportSize({ width: 390, height: 844 });
      await resumeStudy(page, { fullscreen: false });
      await editor.waitFor();
      assert.equal(await originalEditor.evaluate(node => node.isConnected && node.innerText), 'print(input())');
      assert.equal(await originalEditor.evaluate(node => document.activeElement === node), true);
      await page.keyboard.press('ControlOrMeta+z');
      if ((await editor.innerText()).trim() === 'print(') await page.keyboard.press('ControlOrMeta+z');
      assert.equal((await editor.innerText()).trim(), '', 'the editor keeps its undo history');
      await tabs.getByRole('button', { name: 'Answer' }).click();
      assert.equal(await answer.inputValue(), 'The final pair is (3, 3).');
    } finally {
      await context.close();
    }
  });
});
