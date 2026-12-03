import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('text workspaces preserve private answers and scratch runs across navigation and screen sizes', { timeout: 160_000 }, async (t) => {
  const fixture = await startAskFixture(t);
  const id = 'foundation-run-trace';
  const url = '/text/' + id + '?from=curriculum&topic=scan-input';
  const directory = process.env.BIO_SCREENSHOT_DIR;
  if (directory) await mkdir(directory, { recursive: true });
  for (const [width, colorScheme] of [[320, 'light'], [390, 'dark'], [1366, 'light'], [1366, 'dark']]) {
    await t.test(width + 'px ' + colorScheme, async () => {
      const account = 'writer-' + width + colorScheme;
      const { context, page, visit, reload, switchAccount } = await fixture.session(account, { width, height: 850 });
      try {
        await page.emulateMedia({ colorScheme });
        await visit(url);
        const shot = (name) => directory && page.screenshot({ path:join(directory, 'text-' + width + '-' + colorScheme + '-' + name + '.png') });
        const mobile = width < 720;
        const tabs = page.getByRole('navigation', { name: mobile ? 'Question workspace' : 'Answer workspace', exact: true });
        const clock = page.getByLabel('Time on this problem', {exact:true});
        await clock.waitFor();
        assert.equal(await page.getByRole('heading', {name:'Trace the current and best run'}).isVisible(), true);
        assert.equal(await page.getByRole('heading', {name:'Marking notes'}).count(), 0);
        assert.equal(await page.getByRole('button', {name:'Ask',exact:true}).isVisible(), true);
        assert.equal(await page.locator('.text-back').getAttribute('href'), '/curriculum?topic=scan-input');
        const title = await page.locator('article h1').evaluate((h) => parseFloat(getComputedStyle(h).fontSize));
        assert.ok(title >= 22 && title <= 28);
        const header = await page.locator('header.workspace').boundingBox();
        assert.ok(header.height >= 44 && header.height <= 50);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await shot('question');
        if (mobile) await page.getByRole('button', {name:'Write an answer'}).click();
        const answer = page.getByRole('textbox', {name:'Your answer',exact:true});
        await answer.fill('The last group has three Cs, so the final pair is (3, 3).');
        await page.getByRole('button', {name:'Check answer'}).click();
        await page.getByRole('heading', {name:'Marking notes'}).waitFor();
        assert.match(await page.locator('.marking p').innerText(), /current, best/);
        await shot('answer');
        await tabs.getByRole('button', {name:mobile ? 'Python' : 'Python scratchpad',exact:true}).click();
        const editor = page.getByRole('textbox', {name:'Python editor'});
        await editor.waitFor();
        assert.deepEqual(await editor.locator('.cm-line').allTextContents(), ['']);
        await editor.fill('print(2 * int(input()))');
        await page.getByLabel('Standard input').fill('7');
        await page.getByRole('button', {name:'Run',exact:true}).click();
        await page.getByText('14', {exact:true}).waitFor({timeout:45_000});
        assert.equal(await page.getByRole('button', {name:'Ask about this run'}).isVisible(), true);
        await shot('scratch');
        await reload();
        if (mobile) await tabs.getByRole('button', {name:'Answer',exact:true}).click();
        assert.match(await answer.inputValue(), /three Cs/);
        await tabs.getByRole('button', {name:mobile ? 'Python' : 'Python scratchpad',exact:true}).click();
        assert.equal(await editor.innerText(), 'print(2 * int(input()))');
        assert.equal(await page.getByLabel('Standard input').inputValue(), '7');
        await switchAccount('other-' + account);
        await reload();
        if (mobile) await tabs.getByRole('button', {name:'Answer',exact:true}).click();
        assert.equal(await answer.inputValue(), '');
        await tabs.getByRole('button', {name:mobile ? 'Python' : 'Python scratchpad',exact:true}).click();
        assert.equal((await editor.innerText()).trim(), '');
        assert.equal(await page.getByLabel('Standard input').inputValue(), '');
        await visit('/progress');
        assert.equal(await clock.count(), 0);
      } finally { await context.close(); }
    });
  }
});
