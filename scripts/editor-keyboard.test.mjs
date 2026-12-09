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

  await t.test('only the originating Python editor can paste its encrypted copy or cut', async () => {
    const { page, visit, context } = await app.session('editor-clipboard');
    try {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: app.origin });
      await visit('/practice/longest-run');
      const editor = page.getByRole('textbox', { name: 'Python editor' });
      const contents = () => editor.locator('.cm-line').allTextContents();
      const readClipboard = () => page.evaluate(() => navigator.clipboard.readText());
      const writeClipboard = (text) => page.evaluate((text) => navigator.clipboard.writeText(text), text);
      const code = 'value = "crème 🐍"';
      await editor.focus();
      await page.keyboard.insertText(code);

      await page.keyboard.press('ControlOrMeta+a');
      await writeClipboard('print("external")');
      await page.keyboard.press('ControlOrMeta+v');
      assert.deepEqual(await contents(), [code], 'external paste must leave the selected code intact');
      await page.getByText('Paste code copied from this editor.', { exact: true }).waitFor();

      await page.keyboard.press('ControlOrMeta+c');
      const copied = await readClipboard();
      assert.match(copied, /^BIO-CODE-1:/);
      assert.ok(!copied.includes(code));
      await page.keyboard.press('ControlOrMeta+c');
      assert.notEqual(await readClipboard(), copied, 'repeating a copy must use fresh encryption');
      const drag = await editor.evaluate((element) => {
        const outbound = new DataTransfer();
        const drag = new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: outbound });
        element.dispatchEvent(drag);
        const inbound = new DataTransfer();
        inbound.setData('text/plain', 'print("dragged from outside")');
        const drop = new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: inbound });
        element.dispatchEvent(drop);
        return { blockedDrag: drag.defaultPrevented, blockedDrop: drop.defaultPrevented, outgoing: outbound.getData('text/plain') };
      });
      assert.deepEqual(drag, { blockedDrag: true, blockedDrop: true, outgoing: '' });
      assert.deepEqual(await contents(), [code]);

      await page.evaluate(() => {
        const target = document.createElement('textarea');
        target.setAttribute('aria-label', 'Outside clipboard target');
        document.body.append(target);
      });
      const outside = page.getByRole('textbox', { name: 'Outside clipboard target' });
      await outside.focus();
      await page.keyboard.press('ControlOrMeta+v');
      assert.match(await outside.inputValue(), /^BIO-CODE-1:/, 'another field receives only ciphertext');

      await editor.focus();
      await page.keyboard.press('End');
      await page.keyboard.press('Enter');
      await page.keyboard.press('ControlOrMeta+v');
      assert.deepEqual(await contents(), [code, code]);

      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.press('ControlOrMeta+x');
      assert.deepEqual(await contents(), ['']);
      const cut = await readClipboard();
      assert.match(cut, /^BIO-CODE-1:/);
      const changeAt = cut.length - 6;
      await writeClipboard(cut.slice(0, changeAt) + (cut[changeAt] === 'A' ? 'B' : 'A') + cut.slice(changeAt + 1));
      await page.keyboard.press('ControlOrMeta+v');
      assert.deepEqual(await contents(), [''], 'a modified token must be rejected');
      await writeClipboard(cut);
      await page.keyboard.press('ControlOrMeta+v');
      assert.deepEqual(await contents(), [code, code]);

      await page.keyboard.press('Home');
      await page.keyboard.press('ControlOrMeta+c');
      await page.keyboard.press('ControlOrMeta+v');
      assert.deepEqual(await contents(), [code, code, code], 'copy with a caret preserves linewise paste');
      await page.keyboard.press('ControlOrMeta+z');
      assert.deepEqual(await contents(), [code, code], 'an internal paste can be undone');

      await visit('/practice/deck-translator');
      await editor.focus();
      await page.keyboard.press('ControlOrMeta+v');
      assert.deepEqual(await contents(), [''], 'a different editor cannot decrypt the token');
    } finally {
      await context.close();
    }
  });

  await t.test('coding and written problems block selection, copy and dragging', async () => {
    const { page, visit, context } = await app.session('problem-clipboard');
    try {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: app.origin });
      const copyAndRead = async () => {
        await page.keyboard.press('ControlOrMeta+c');
        return page.evaluate(() => navigator.clipboard.readText());
      };
      const tryToSelect = async (heading) => {
        await heading.scrollIntoViewIfNeeded();
        const { left, right, top, height } = await heading.evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          return range.getBoundingClientRect().toJSON();
        });
        assert.ok(height > 0 && right - left > 16, 'the heading text must be rendered before trying to select it');
        const y = top + height / 2;
        await page.mouse.dblclick(left + 8, y);
        assert.equal(await page.evaluate(() => window.getSelection().toString()), '', 'a double click cannot select statement text');
        await page.mouse.move(left + 2, y);
        await page.mouse.down();
        await page.mouse.move(right - 2, y, { steps: 8 });
        await page.mouse.up();
        assert.equal(await page.evaluate(() => window.getSelection().toString()), '', 'a mouse drag cannot select statement text');
      };

      await visit('/practice/longest-run');
      const heading = page.getByRole('heading', { name: 'Longest run', exact: true });
      await tryToSelect(heading);
      assert.ok(!(await copyAndRead()).includes('Longest run'));
      assert.deepEqual(await heading.evaluate((element) => {
        const transfer = new DataTransfer();
        const event = new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: transfer });
        element.dispatchEvent(event);
        return { blocked: event.defaultPrevented, plaintext: transfer.getData('text/plain') };
      }), { blocked: true, plaintext: '' });
      assert.equal(await heading.evaluate((element) => {
        const selection = window.getSelection();
        const range = document.createRange();
        range.setStartBefore(element.closest('article'));
        range.setEndAfter(element);
        selection.removeAllRanges();
        selection.addRange(range);
        const event = new ClipboardEvent('copy', { bubbles: true, cancelable: true, clipboardData: new DataTransfer() });
        document.body.dispatchEvent(event);
        return event.defaultPrevented;
      }), true, 'selection cannot export a statement even if it begins outside it');

      await visit('/text/foundation-run-trace');
      const question = page.getByRole('region', { name: 'Question', exact: true });
      const writtenHeading = question.getByRole('heading', { level: 1 });
      const title = await writtenHeading.innerText();
      assert.ok(title);
      await tryToSelect(writtenHeading);
      assert.ok(!(await copyAndRead()).includes(title));

      const answer = page.getByRole('textbox', { name: 'Your answer' });
      const normalText = 'My own written response';
      await answer.fill(normalText);
      await page.keyboard.press('ControlOrMeta+a');
      assert.equal(await copyAndRead(), normalText);
      await answer.fill('');
      await answer.focus();
      await page.keyboard.press('ControlOrMeta+v');
      assert.equal(await answer.inputValue(), normalText);
    } finally {
      await context.close();
    }
  });
});
