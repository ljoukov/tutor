import assert from 'node:assert/strict';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('expanding the editor preserves the workspace and reveals results on Run and Submit', { timeout: 90_000 }, async t => {
  const app = await startAskFixture(t, { realFullscreen: true });
  for (const [width, colorScheme] of [[1280, 'light'], [820, 'dark']]) {
    await t.test(`${width}px ${colorScheme}`, async t => {
      const viewport = { width, height: 840 };
      const { page, context, visit } = await app.session(`expand-editor-${width}`, viewport);
      t.after(() => context.close());
      await page.emulateMedia({ colorScheme });
      await context.route('**/api/settings', route => route.fulfill({ json: { runtime: 'daytona', daytonaAvailable: true } }));
      await context.route('**/api/python/draft*', route => route.fulfill({ json: { draft: null, assisted: false } }));
      const runs = [];
      await context.route('**/api/python/run', route => {
        const { code, cases } = route.request().postDataJSON();
        runs.push(code);
        const results = cases.map(() => ({ status: 'wrong-answer', stdout: '0', stderr: '', durationMs: 2 }));
        return route.fulfill({ json: { results } });
      });

      const button = name => page.getByRole('button', { name, exact: true });
      const editor = page.getByRole('textbox', { name: 'Python editor' });
      const code = page.locator('.code-pane');
      const tests = page.getByLabel('Test cases and results', { exact: true });
      const problem = page.locator('article[data-protected-statement]');
      const splitters = page.locator('.workbench').getByRole('separator');
      const fullscreen = () => page.evaluate(() => document.fullscreenElement === document.documentElement);
      await visit('/practice/longest-run');
      await button('Enter full screen').click();
      await page.waitForFunction(() => document.fullscreenElement === document.documentElement);
      await editor.fill('print(0)');
      await page.getByRole('separator', { name: 'Problem width' }).press('ArrowLeft');
      await page.getByRole('separator', { name: 'Code height' }).press('ArrowUp');
      const original = await code.boundingBox();
      async function checkRestored() {
        assert.ok(await problem.isVisible());
        assert.ok(await tests.isVisible());
        assert.equal(await splitters.count(), 2);
        assert.deepEqual(await code.boundingBox(), original);
        assert.ok(await fullscreen());
      }

      await button('Clear code').locator('..').getByRole('button', { name: 'Expand editor' }).click();
      assert.ok(await editor.evaluate(node => node === document.activeElement));
      assert.ok(await fullscreen());
      assert.ok(await problem.isHidden());
      assert.ok(await tests.isHidden());
      assert.equal(await splitters.count(), 0);
      assert.deepEqual(await code.boundingBox(), await page.locator('.workbench').boundingBox());
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.insertText('print(1)');
      await button('Restore panels').click();
      await checkRestored();
      assert.equal(await editor.innerText(), 'print(1)');
      await page.keyboard.press('ControlOrMeta+z');
      assert.equal(await editor.innerText(), 'print(0)', 'undo survives both layout changes');

      if (width === 820) {
        await button('Expand editor').click();
        await page.setViewportSize({ width: 680, height: 840 });
        await button('Restore panels').click();
        assert.equal(await button('Code').getAttribute('aria-pressed'), 'true');
        assert.ok(await button('Expand editor').isHidden());
        assert.ok(await button('Restore panels').isHidden());
        assert.equal(await editor.innerText(), 'print(0)');
        await page.setViewportSize(viewport);
        await checkRestored();
      }

      for (const action of ['Run', 'Submit']) {
        await button('Test cases').click();
        await button('Expand editor').click();
        if (action === 'Run') await button('Run').click();
        else await page.keyboard.press('ControlOrMeta+Shift+Enter');
        await tests.getByText(action === 'Run' ? /0\/\d+ examples passed/ : /0\/\d+ cases passed/).waitFor();
        assert.equal(await button('Test result').getAttribute('aria-pressed'), 'true');
        await checkRestored();
      }
      assert.deepEqual(runs, ['print(0)', 'print(0)']);
    });
  }
});
