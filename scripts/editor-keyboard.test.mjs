import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

const draftApi = /\/api\/python\/draft(?:\?|$)/u;
const codeLines = (page) => page.getByRole('textbox', { name: 'Python editor' }).locator('.cm-line');

async function mockDrafts(context, drafts, { beforeRead, beforeWrite, writes = [] } = {}) {
  await context.route(draftApi, async (route) => {
    const request = route.request();
    const account = request.headers()['x-draft-account'];
    if (request.method() === 'GET') {
      await beforeRead?.();
      return route.fulfill({ json: { draft: drafts.get(account) ?? null, assisted: false } });
    }
    assert.equal(request.method(), 'PUT');
    const input = request.postDataJSON();
    assert.equal(input.questionId, 'longest-run');
    assert.equal(input.assessment, null);
    writes.push(input);
    if (await beforeWrite?.()) return route.fulfill({ status: 503, json: { error: 'draft_unavailable' } });
    const current = drafts.get(account);
    if ((current?.revision ?? null) !== input.baseRevision) {
      return route.fulfill({ status: 409, json: { draft: current ?? null, assisted: false } });
    }
    const draft = { code: input.code, history: input.history, revision: input.revision, updatedAt: Date.now() };
    drafts.set(account, draft);
    return route.fulfill({ json: { draft, assisted: input.assisted } });
  });
}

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
      await editor.focus();
      await page.keyboard.press('ControlOrMeta+z');
      assert.deepEqual(await contents(), ['text = input().strip()'], 'undo history survives a refresh with the draft');
    } finally {
      await context.close();
    }
  });

  await t.test('saves changes asynchronously, retries an interrupted save and restores undo on a second device', async () => {
    const drafts = new Map();
    const writes = [];
    const account = 'cross-device-draft';
    const first = await app.session(account);
    const next = await app.session(account);
    const other = await app.session('unrelated-draft-account');
    let failSave = true;
    try {
      await mockDrafts(first.context, drafts, { writes, beforeWrite: () => { const failed = failSave; failSave = false; return failed; } });
      await mockDrafts(next.context, drafts);
      await mockDrafts(other.context, drafts);
      await first.page.clock.install();
      await Promise.all([first.visit('/practice/longest-run'), first.page.waitForResponse(draftApi)]);
      await first.page.getByRole('textbox', { name: 'Python editor' }).focus();
      await first.page.keyboard.insertText('counter = 1');
      await first.page.clock.runFor(750);
      await first.page.keyboard.insertText('\nprint(counter)');
      await first.page.clock.runFor(3_000);
      assert.equal(writes.length, 0, 'typing must not write to the cloud immediately');
      await Promise.all([
        first.page.waitForResponse((response) => draftApi.test(response.url()) && response.status() === 503),
        first.page.clock.fastForward(20_000)
      ]);
      await first.page.getByText('Cloud draft unavailable. You can keep editing on this device.', { exact: true }).waitFor();
      assert.deepEqual(await codeLines(first.page).allTextContents(), ['counter = 1', 'print(counter)']);
      await Promise.all([
        first.page.waitForResponse((response) => draftApi.test(response.url()) && response.status() === 200),
        first.page.evaluate(() => window.dispatchEvent(new Event('online')))
      ]);
      await first.page.getByText('Draft saved to your account.', { exact: true }).waitFor();
      assert.equal(writes[0].revision, writes[1].revision, 'retry uses the same mutation identifier');
      assert.equal(drafts.get(account).history.done.length, 2);
      await first.page.clock.fastForward(45_000);
      assert.equal(writes.length, 2, 'unchanged drafts must not write again');

      await next.visit('/practice/longest-run');
      await next.page.getByText('Draft saved to your account.', { exact: true }).waitFor();
      assert.deepEqual(await codeLines(next.page).allTextContents(), ['counter = 1', 'print(counter)']);
      await next.page.getByRole('textbox', { name: 'Python editor' }).focus();
      await next.page.keyboard.press('ControlOrMeta+z');
      assert.deepEqual(await codeLines(next.page).allTextContents(), ['counter = 1']);
      await next.page.keyboard.press('ControlOrMeta+z');
      assert.deepEqual(await codeLines(next.page).allTextContents(), ['']);
      await next.page.keyboard.press('ControlOrMeta+Shift+z');
      assert.deepEqual(await codeLines(next.page).allTextContents(), ['counter = 1']);

      await Promise.all([other.visit('/practice/longest-run'), other.page.waitForResponse(draftApi)]);
      assert.deepEqual(await codeLines(other.page).allTextContents(), ['']);
    } finally {
      await Promise.all([first.context.close(), next.context.close(), other.context.close()]);
    }
  });

  await t.test('keeps an edit made before the cloud loads and leaves controls in place at both widths', async () => {
    for (const width of [390, 1280]) {
      const account = `delayed-draft-${width}`;
      const drafts = new Map([[account, { code: 'print("cloud")', history: null, revision: randomUUID(), updatedAt: Date.now() }]]);
      const gate = Promise.withResolvers();
      const { page, visit, context } = await app.session(account, { width, height: 850 });
      try {
        await mockDrafts(context, drafts, { beforeRead: () => gate.promise });
        await page.emulateMedia({ colorScheme: width === 390 ? 'dark' : 'light' });
        await page.addInitScript(() => {
          window.draftShifts = [];
          new PerformanceObserver((list) => window.draftShifts.push(...list.getEntries().filter((entry) => !entry.hadRecentInput)))
            .observe({ type: 'layout-shift', buffered: true });
        });
        await visit('/practice/longest-run');
        if (width === 390) await page.getByRole('button', { name: 'Code', exact: true }).click();
        const editor = page.getByRole('textbox', { name: 'Python editor' });
        await editor.focus();
        await page.keyboard.insertText('print("local")');
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        });
        const run = page.getByRole('button', { name: 'Run', exact: true });
        const clear = page.getByRole('button', { name: 'Clear code', exact: true });
        const controls = await Promise.all([run.boundingBox(), clear.boundingBox()]);
        const beforeLoad = await page.evaluate(() => performance.now());
        gate.resolve();
        const conflict = page.getByRole('group', { name: 'Draft conflict' });
        await conflict.waitFor();
        assert.deepEqual(await codeLines(page).allTextContents(), ['print("local")']);
        assert.deepEqual(await Promise.all([run.boundingBox(), clear.boundingBox()]), controls);
        const controlShifts = await page.evaluate((start) => window.draftShifts
          .filter((entry) => entry.startTime >= start)
          .flatMap((entry) => entry.sources.map(({ node }) => node instanceof HTMLElement && node.closest('header')))
          .filter(Boolean).map((node) => node.className), beforeLoad);
        assert.deepEqual(controlShifts, [], `cloud response moved controls at ${width}px`);
        const contrast = await conflict.evaluate((element) => {
          const { color, backgroundColor } = getComputedStyle(element);
          const luminance = (value) => {
            const canvas = new OffscreenCanvas(1, 1).getContext('2d');
            canvas.fillStyle = value;
            canvas.fillRect(0, 0, 1, 1);
            const [red, green, blue] = Array.from(canvas.getImageData(0, 0, 1, 1).data, (component) => {
              const channel = component / 255;
              return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
            });
            return red * 0.2126 + green * 0.7152 + blue * 0.0722;
          };
          const levels = [luminance(color), luminance(backgroundColor)];
          return (Math.max(...levels) + 0.05) / (Math.min(...levels) + 0.05);
        });
        assert.ok(contrast >= 4.5, 'conflict text must meet normal-text contrast');
        if (width === 390) {
          await conflict.getByRole('button', { name: 'Load cloud draft' }).click();
          assert.deepEqual(await codeLines(page).allTextContents(), ['print("cloud")']);
        } else {
          await conflict.getByRole('button', { name: 'Keep this draft' }).click();
          await page.getByText('Draft saved to your account.', { exact: true }).waitFor();
          assert.equal(drafts.get(account).code, 'print("local")');
        }
      } finally {
        gate.resolve();
        await context.close();
      }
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
