import assert from 'node:assert/strict';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('Python editor', { timeout: 180_000 }, async (t) => {
  const app = await startAskFixture(t);
  await t.test('new exercises open blank and an existing Python draft survives until explicitly cleared', async () => {
    const { page, visit, context } = await app.session('keyboard', { width: 1200, height: 800 });
    try {
      const loadExercise = (id) => visit(`/practice/${id}`);
      const editor = page.getByRole('textbox', { name: 'Python editor' });
      const contents = () => editor.locator('.cm-line').allTextContents();
      const run = page.getByRole('button', { name: 'Run', exact: true });
      const submit = page.getByRole('button', { name: 'Submit', exact: true });
      const clear = page.getByRole('button', { name: 'Clear code', exact: true });

      await loadExercise('longest-run');
      await editor.waitFor();
      assert.deepEqual(await contents(), ['']);
      assert.equal(await run.isDisabled(), true);
      assert.equal(await submit.isDisabled(), true);
      assert.equal(await clear.isDisabled(), true);

      await editor.focus();
      await page.keyboard.insertText('text = input().strip()');
      assert.equal(await run.isEnabled(), true);
      assert.equal(await submit.isEnabled(), true);

      await loadExercise('deck-translator');
      await editor.waitFor();
      assert.deepEqual(await contents(), ['']);
      await loadExercise('longest-run');
      await editor.getByText('input', { exact: true }).waitFor();
      assert.deepEqual(await contents(), ['text = input().strip()']);
      await clear.click();
      await page.getByRole('button', { name: 'Cancel', exact: true }).click();
      assert.deepEqual(await contents(), ['text = input().strip()']);
      await clear.click();
      await page.getByRole('button', { name: 'Clear', exact: true }).click();
      assert.deepEqual(await contents(), ['']);
      await page.reload();
      await editor.waitFor();
      assert.deepEqual(await contents(), ['']);
      assert.equal(await submit.isDisabled(), true);
    } finally {
      await context.close();
    }
  });

  await t.test('typing and Ctrl+Space do not offer code completions', async () => {
    const { page, visit, context } = await app.session('no-completion');
    try {
      await page.clock.install();
      await visit('/practice/longest-run');
      const editor = page.getByRole('textbox', { name: 'Python editor' });
      const suggestions = page.locator('.cm-tooltip-autocomplete');
      await editor.focus();
      await page.keyboard.type('pri');
      await page.clock.runFor(500);
      assert.equal(await suggestions.count(), 0, 'Typing opens completion suggestions');

      await page.keyboard.press('Control+Space');
      await page.clock.runFor(500);
      assert.equal(await suggestions.count(), 0, 'Ctrl+Space opens completion suggestions');
      await page.keyboard.press('Enter');
      assert.deepEqual(await editor.locator('.cm-line').allTextContents(), ['pri', '']);
    } finally {
      await context.close();
    }
  });

  await t.test('Shift+Arrow selection stays visible on the active line in either theme', async () => {
    const { page, visit, context } = await app.session('selection-colors', { width: 1200, height: 800 });
    try {
      const editor = page.getByRole('textbox', { name: 'Python editor' });
      const selection = page.locator('.cm-selectionBackground');
      await visit('/practice/longest-run');
      await editor.focus();
      await page.keyboard.insertText('value =     42');
      await page.evaluate(() => document.fonts.ready);
      const activeColors = [];
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        await page.keyboard.press('End');
        await page.keyboard.press('ArrowLeft');
        await page.keyboard.press('ArrowLeft');
        await page.keyboard.press('Shift+ArrowLeft');
        await page.keyboard.press('Shift+ArrowLeft');
        const [rect, line] = await Promise.all([selection.boundingBox(), editor.locator('.cm-activeLine').boundingBox()]);
        assert.ok(rect && line && rect.y >= line.y && rect.y + rect.height <= line.y + line.height + 1);
        // Sample the same blank pixel on the active line before and after collapsing the selection.
        const clip = { x: Math.floor(rect.x + rect.width / 2), y: Math.floor(rect.y + rect.height / 2), width: 1, height: 1 };
        const pixel = async () => page.evaluate(async (bytes) => {
          const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: 'image/png' }));
          const canvas = new OffscreenCanvas(1, 1).getContext('2d');
          canvas.drawImage(bitmap, 0, 0);
          return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
        }, [...await page.screenshot({ clip, scale: 'css' })]);
        const selected = await pixel();
        await page.keyboard.press('ArrowRight');
        await selection.waitFor({ state: 'hidden' });
        const unselected = await pixel();
        activeColors.push(unselected);
        const distance = Math.max(...selected.map((channel, index) => Math.abs(channel - unselected[index])));
        assert.ok(distance >= 22, `${colorScheme} selection should visibly differ from the active line (color distance ${distance})`);
      }
      assert.notDeepEqual(...activeColors, 'The editor should be checked in two distinct themes');
    } finally {
      await context.close();
    }
  });

  await t.test('Tab indents Python selections, undo restores them, and Escape then Tab leaves the editor', async () => {
    const { page, visit, context } = await app.session('keyboard', { width: 1200, height: 800 });
    try {
      const lines = ['a = 1', 'b = 2', 'c = 3'];
      await page.addInitScript((source) => localStorage.setItem('bio-tutor:account:v2:keyboard:draft:longest-run', source), lines.join('\n'));
      await visit('/practice/longest-run');
      const editor = page.getByRole('textbox', { name: 'Python editor' });
      const contents = () => editor.locator('.cm-line').allTextContents();
      const focused = () => editor.evaluate((element) => document.activeElement === element);
      await editor.focus();
      assert.deepEqual(await contents(), lines);
      const helpId = await editor.getAttribute('aria-describedby');
      assert.match(await page.locator(`[id="${helpId}"]`).innerText(), /Esc then Tab to leave/);

      await page.keyboard.press('Tab');
      assert.equal(await focused(), true);
      assert.deepEqual(await contents(), ['    a = 1', ...lines.slice(1)]);
      await page.keyboard.press('Shift+Tab');
      assert.deepEqual(await contents(), lines);

      await page.keyboard.press('Home');
      await page.keyboard.press('Shift+ArrowRight');
      await page.keyboard.press('Tab');
      assert.deepEqual(await contents(), ['    a = 1', ...lines.slice(1)]);
      await page.keyboard.press('Shift+Tab');
      assert.deepEqual(await contents(), lines);

      await page.keyboard.press('Home');
      await page.keyboard.press('Shift+ArrowDown');
      await page.keyboard.press('Shift+ArrowDown');
      await page.keyboard.press('Tab');
      const block = ['    a = 1', '    b = 2', 'c = 3'];
      assert.deepEqual(await contents(), block);
      await page.keyboard.press('Shift+Tab');
      assert.equal(await focused(), true);
      assert.deepEqual(await contents(), lines);
      await page.keyboard.press('ControlOrMeta+z');
      assert.deepEqual(await contents(), block);

      await page.keyboard.press('Escape');
      await page.keyboard.press('Tab');
      assert.equal(await focused(), false);
      assert.ok(await page.evaluate(() => document.activeElement !== document.body));
      assert.deepEqual(await contents(), block);
    } finally {
      await context.close();
    }
  });
});
