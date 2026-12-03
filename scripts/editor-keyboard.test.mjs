import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright-core';

const origin = process.env.BIO_TEST_ORIGIN || 'http://127.0.0.1:5173';

test('Tab indents Python selections, undo restores them, and Escape then Tab leaves the editor', async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
    const lines = ['a = 1', 'b = 2', 'c = 3'];
    await page.addInitScript((source) => localStorage.setItem('bio-tutor:python-draft:longest-run', source), lines.join('\n'));
    await page.goto(new URL('/practice/longest-run', origin).href);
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
    await browser.close();
  }
});
