import assert from 'node:assert/strict';
import test from 'node:test';
import { join } from 'node:path';
import { assumeFullscreen, clickClientLink, resumeStudy, startAskFixture } from './ask-browser-fixture.mjs';

async function fixedViewport(page, state) {
  const layout = await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    return { visible: document.documentElement.clientHeight, total: document.documentElement.scrollHeight, scroll: window.scrollY };
  });
  assert.ok(layout.total <= layout.visible + 1, `${state} has document overflow: ${JSON.stringify(layout)}`);
  assert.equal(layout.scroll, 0, `${state} scrolled the document`);
}

async function scrollPane(pane) {
  const scroll = await pane.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
    return element.scrollTop;
  });
  assert.ok(scroll > 0, 'content scrolls within its own pane');
}

async function contrast(control) {
  return await control.evaluate((element) => {
    const pixel = new OffscreenCanvas(1, 1).getContext('2d');
    function rgba(color) {
      pixel.clearRect(0, 0, 1, 1);
      pixel.fillStyle = color;
      pixel.fillRect(0, 0, 1, 1);
      return [...pixel.getImageData(0, 0, 1, 1).data];
    }
    function luminance(color) {
      const [red, green, blue] = color.slice(0, 3).map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    }
    const foreground = luminance(rgba(getComputedStyle(element).color));
    for (let ancestor = element; ancestor; ancestor = ancestor.parentElement) {
      const background = rgba(getComputedStyle(ancestor).backgroundColor);
      if (background[3] !== 255) continue;
      const surface = luminance(background);
      return (Math.max(surface, foreground) + 0.05) / (Math.min(surface, foreground) + 0.05);
    }
    return 0;
  });
}

async function checkBadge(link, difficulty, score) {
  const tier = link.locator('[data-difficulty]');
  const rating = link.locator('[data-rating]');
  assert.equal(await tier.getAttribute('data-difficulty'), difficulty);
  assert.equal(await tier.textContent(), difficulty[0]);
  assert.equal(await rating.innerText(), String(score));
  assert.ok(await contrast(tier) >= 4.5);
  assert.ok(await contrast(rating) >= 4.5);
  assert.ok(await link.evaluate((node) => node.scrollWidth <= node.clientWidth));
}

test('practice descriptions expose optional stepping stones without cueing checks', { timeout: 120_000 }, async (t) => {
  const app = await startAskFixture(t);
  for (const [width, colorScheme] of [[390, 'dark'], [1400, 'light']]) {
    await t.test(`${width}px ${colorScheme}`, async () => {
      const { context, page, visit } = await app.session(`stepping-stones-${width}`, { width, height: 620 });
      try {
        await page.emulateMedia({ colorScheme });
        const summary = page.getByText('Stepping stones', { exact: true });
        await visit('/practice/hex-edge-rounds?mode=transfer');
        await page.getByText('Mixed practice', { exact: true }).waitFor();
        assert.equal(await summary.count(), 0, 'an independent check omits prerequisite cues');
        await visit('/practice/hex-edge-rounds');
        await summary.waitFor();
        assert.ok(await contrast(summary) >= 4.5);
        const link = page.getByRole('link', { name: 'Hex gate latches', exact: true });
        assert.equal(await link.count(), 0, 'links are available on disclosure');
        if (width > 600) {
          await summary.focus();
          await summary.press('Enter');
        } else {
          await summary.click();
        }
        await link.waitFor();
        assert.equal(await link.getAttribute('href'), '/practice/bank-hex-gate-latches');
        await checkBadge(link, 'Easy', 1000);
        const reason = link.locator('..').locator('p');
        assert.match(await reason.innerText(), /edge/u);
        assert.ok(await contrast(link) >= 4.5);
        assert.ok(await contrast(reason) >= 4.5);
        await fixedViewport(page, 'expanded stepping stones');
        await link.click();
        await page.getByRole('heading', { name: 'Hex gate latches', exact: true }).waitFor();
        await summary.click();
        await page.getByRole('link', { name: 'Shared hex edges', exact: true }).click();
        await page.getByRole('heading', { name: 'Shared hex edges', exact: true }).waitFor();
        await visit('/practice/hex-edge-rounds?mode=transfer');
        await page.getByText('Practice attempt', { exact: true }).waitFor();
        assert.equal(await summary.count(), 0, 'reopening after studying the steps preserves the check draft');
        await visit('/practice/longest-run');
        const followUp = page.getByRole('region', { name: 'Related text problems' })
          .locator('a[href^="/text/foundation-run-trace"]');
        await checkBadge(followUp, 'Easy', 800);
        await fixedViewport(page, 'rated follow-up');
      } finally {
        await context.close();
      }
    });
  }
});

test('the coding workspace keeps the document fixed and supports browser fullscreen', { timeout: 120_000 }, async (t) => {
  const app = await startAskFixture(t, { realFullscreen: true });
  for (const [device, viewport] of [['desktop', { width: 1400, height: 570 }], ['phone', { width: 390, height: 520 }]]) {
    await t.test(`${device} keeps scrolling inside the workspace panes`, async () => {
      const { context, page, visit, reload } = await app.session(`workspace-layout-${device}`, viewport, 'Andrew');
      const paperGate = Promise.withResolvers();
      try {
        await context.route('**/api/papers/sitting', async (route) => {
          await paperGate.promise;
          await route.fulfill({ json: { active: null } });
        });
        await page.emulateMedia({ colorScheme: device === 'desktop' ? 'light' : 'dark' });
        await page.addInitScript(() => {
          window.toolbarShifts = [];
          new PerformanceObserver((list) => window.toolbarShifts.push(...list.getEntries()
            .filter((entry) => !entry.hadRecentInput && entry.sources.some(({ node }) => node instanceof Element && node.closest('.app > header')))
            .map((entry) => entry.startTime))).observe({ type: 'layout-shift', buffered: true });
        });
        await visit('/practice/longest-run');
        const open = page.getByRole('button', { name: 'Enter full screen', exact: true });
        await open.click();
        await page.waitForFunction(() => document.fullscreenElement === document.documentElement);
        assert.equal(await page.getByText(/Good (morning|afternoon|evening), Andrew\./).count(), 0);
        assert.equal(await page.getByRole('navigation', { name: 'Practice problems', includeHidden: true }).count(), 0);
        assert.equal(await page.locator('.app > header').getByRole('link', {
          name: /^(Runs and subsequences|Previous problem|Next problem)$/, includeHidden: true
        }).count(), 0);
        await fixedViewport(page, 'initial render without a delayed greeting strip');

        const run = page.getByRole('button', { name: 'Run', exact: true });
        await page.evaluate(() => document.fonts.ready);
        const controlsBefore = await run.boundingBox();
        const beforeLoad = await page.evaluate(() => performance.now());
        paperGate.resolve();
        const ask = page.getByRole('button', { name: 'Ask', exact: true });
        await ask.waitFor();
        assert.deepEqual(await run.boundingBox(), controlsBefore, 'paper status does not move toolbar controls');
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        assert.deepEqual(await page.evaluate((start) => window.toolbarShifts.filter((time) => time >= start), beforeLoad), []);

        await page.getByLabel('BIO navigation', { exact: true }).click();
        await page.getByRole('button', { name: 'Practice reminders', exact: true }).click();
        await page.getByRole('dialog', { name: 'Practice reminders', exact: true })
          .getByRole('button', { name: 'Take a break', exact: true }).click();
        const checkin = page.getByRole('complementary', { name: 'Practice check-in' });
        await checkin.getByText('On a break', { exact: true }).waitFor();
        const statement = page.locator('article[data-protected-statement]');
        assert.equal(await statement.isVisible(), false);
        assert.equal(await run.isVisible(), false);
        assert.equal(await ask.isVisible(), false);
        await fixedViewport(page, 'manual break');
        await checkin.getByRole('button', { name: 'Resume practice', exact: true }).click();
        await checkin.waitFor({ state: 'hidden' });
        await run.waitFor();
        await ask.waitFor();
        await fixedViewport(page, 'after dismissing the break');

        await scrollPane(statement);
        await fixedViewport(page, 'scrolled statement');
        if (device === 'phone') {
          await page.getByRole('group', { name: 'Workspace view' }).getByRole('button', { name: 'Code', exact: true }).click();
        }
        const editor = page.getByRole('textbox', { name: 'Python editor' });
        await editor.focus();
        await page.keyboard.insertText(Array.from({ length: 42 }, (_, index) => `# Line ${index + 1}`).join('\n'));
        await scrollPane(page.locator('.cm-scroller'));
        await fixedViewport(page, 'long draft');
        const submit = page.getByRole('button', { name: 'Submit', exact: true });
        for (const colorScheme of ['light', 'dark']) {
          await page.emulateMedia({ colorScheme });
          assert.ok(await contrast(run) >= 4.5, `Run is readable on ${device} in ${colorScheme} mode`);
          assert.ok(await contrast(submit) >= 4.5, `Submit is readable on ${device} in ${colorScheme} mode`);
        }

        await ask.click();
        const panel = page.getByRole('dialog', { name: 'Ask', exact: true });
        await panel.waitFor();
        assert.equal(await panel.evaluate((element) => element.matches(':modal')), device === 'phone');
        await fixedViewport(page, 'open Ask');
        await panel.getByRole('button', { name: 'Close Ask', exact: true }).click();
        await panel.waitFor({ state: 'hidden' });
        await reload();
        await open.waitFor();
        await fixedViewport(page, 'reloaded workspace gate');
        await open.click();
        await run.waitFor();
        await fixedViewport(page, 'reloaded workspace');

        if (device === 'phone') {
          const enter = page.getByRole('button', { name: 'Enter fullscreen', exact: true });
          await page.waitForFunction(() => Boolean(document.fullscreenElement));
          await fixedViewport(page, 'narrow fullscreen');
          await page.evaluate(() => document.exitFullscreen());
          await enter.waitFor();
          assert.equal(await run.isVisible(), false);
          assert.ok(await contrast(enter) >= 3, 'the dark toolbar fullscreen icon has readable contrast');
          await clickClientLink(page, '/progress');
          await page.waitForURL('**/progress');
          await enter.click();
          await page.waitForFunction(() => document.fullscreenElement === document.documentElement);
        } else {
          await page.setViewportSize({ ...viewport, height: 166 });
          await page.getByLabel('BIO navigation', { exact: true }).click();
          await scrollPane(page.locator('.site-menu .dropdown'));
          await fixedViewport(page, 'scrolled navigation menu in a short window');
        }
      } finally {
        paperGate.resolve();
        await context.close();
      }
    });
  }

  await t.test('fullscreen includes the workspace and stays active across the app', async () => {
    const { context, page, visit } = await app.session('workspace-fullscreen', { width: 1440, height: 850 });
    try {
      await context.route('**/api/papers/sitting', (route) => route.fulfill({ json: { active: null } }));
      await visit('/practice/longest-run');
      const enter = page.getByRole('button', { name: 'Enter fullscreen', exact: true });
      const exit = page.getByRole('button', { name: 'Exit fullscreen', exact: true });
      const fullscreen = () => page.evaluate(() => document.fullscreenElement === document.documentElement);
      const run = page.getByRole('button', { name: 'Run', exact: true });
      await page.getByRole('heading', { name: 'Full screen required' }).waitFor();
      assert.equal(await run.isVisible(), false);

      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        assert.ok(await contrast(enter) >= 3, `fullscreen icon has sufficient contrast in ${colorScheme} mode`);
      }
      await enter.click();
      await exit.waitFor();
      assert.ok(await fullscreen());
      assert.ok(await page.evaluate(() => document.fullscreenElement?.contains(document.querySelector('main'))));
      await run.waitFor();
      assert.ok(await page.getByRole('button', { name: 'Ask', exact: true }).isVisible());
      await fixedViewport(page, 'fullscreen');

      await page.evaluate(() => document.exitFullscreen());
      await enter.waitFor();
      assert.equal(await fullscreen(), false, 'external browser fullscreen changes update the control');
      await run.waitFor({ state: 'hidden' });
      await resumeStudy(page, { fullscreen: false });
      await exit.waitFor();
      await run.waitFor();
      await clickClientLink(page, '/practice/look-and-say');
      await page.waitForURL('**/practice/look-and-say');
      assert.ok(await fullscreen(), 'practice navigation retains fullscreen');

      await exit.click();
      await enter.waitFor();
      assert.equal(await fullscreen(), false);
      await resumeStudy(page, { fullscreen: false });
      await exit.waitFor();
      await page.getByLabel('BIO navigation', { exact: true }).click();
      await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Explore', exact: true }).click();
      await page.waitForURL('**/curriculum');
      await page.getByRole('heading', { name: 'Explore', exact: true }).waitFor();
      assert.ok(await fullscreen(), 'leaving the workspace retains fullscreen');
      await page.setViewportSize({ width: 1440, height: 520 });
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForFunction(() => window.scrollY > 0);

      await exit.waitFor();
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        assert.ok(await contrast(exit) >= 3, `fullscreen toolbar icon has sufficient contrast in ${colorScheme} mode`);
      }
      await exit.press('Enter');
      await page.waitForFunction(() => !document.fullscreenElement);
      assert.ok(await enter.evaluate((button) => document.activeElement === button));
      await enter.press('Enter');
      await page.waitForFunction(() => document.fullscreenElement === document.documentElement);
      await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Progress', exact: true }).click();
      await page.waitForURL('**/progress');
      assert.ok(await fullscreen(), 'regular app navigation retains fullscreen');
    } finally { await context.close(); }
  });

  await t.test('the shared bar keeps its height, control order, and positions across delayed reloads', async () => {
    for (const width of [320, 1440]) {
      const { page, visit, context } = await app.session('shared-bar-' + width, { width, height: 780 });
      let gate;
      try {
        await assumeFullscreen(context);
        await page.emulateMedia({ colorScheme: width < 600 ? 'dark' : 'light', reducedMotion: 'reduce' });
        await page.addInitScript(() => {
          window.barShifts = [];
          new PerformanceObserver((list) => window.barShifts.push(...list.getEntries().filter((entry) =>
            !entry.hadRecentInput && entry.sources.some(({ node }) => node instanceof Element && node.closest('.app > header')))))
            .observe({ type: 'layout-shift', buffered: true });
        });
        await context.route('**/api/progress', async (route) => {
          if (gate) await gate.promise;
          await route.fulfill({ json: { progress: {} } });
        });
        const bar = page.locator('.app > header');
        const progress = bar.getByRole('link', { name: /View progress/ });
        const fullscreen = bar.getByRole('button', { name: /^(Enter|Exit) fullscreen$/ });
        const ask = bar.locator('.ask');
        const profile = bar.getByLabel(`Account for shared-bar-${width}`);
        const timer = bar.getByLabel('Time on this problem');
        const boxes = () => Promise.all([bar, progress, fullscreen, ask, profile].map((control) => control.boundingBox()));
        for (const href of ['/', '/curriculum', '/progress', '/curriculum/papers', '/text/foundation-run-trace', '/practice/two-baskets']) {
          await visit(href);
          assert.equal((await bar.boundingBox()).height, 48, href);
          assert.equal(await timer.count(), href.startsWith('/practice/') ? 1 : 0, href);
          const controls = [...(href.startsWith('/practice/') ? [timer] : []), progress, fullscreen, ask, profile];
          let end = 0;
          for (const control of controls) {
            const box = await control.boundingBox();
            assert.ok(box && box.x >= end - .5 && box.x + box.width <= width + .5, `${href} at ${width}px: ${JSON.stringify(box)}`);
            end = box.x + box.width;
          }
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), href);
          if (process.env.BIO_HEADER_REVIEW) {
            await bar.screenshot({ path: join(process.env.BIO_HEADER_REVIEW, `${width}-${href.replaceAll('/', '-') || 'home'}.png`) });
          }
        }
        for (const href of ['/practice/two-baskets', '/progress']) {
          await visit(href);
          await page.evaluate(() => {
            for (const key of Object.keys(localStorage)) if (key.endsWith(':progress')) localStorage.removeItem(key);
          });
          gate = Promise.withResolvers();
          await page.reload({ waitUntil: 'commit' });
          await bar.waitFor();
          await page.evaluate(() => document.fonts.ready);
          const before = await boxes();
          await page.evaluate(() => { window.barShifts.length = 0; });
          gate.resolve();
          await progress.getByText('0', { exact: true }).first().waitFor();
          await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
          assert.deepEqual(await boxes(), before, `${href} at ${width}px retains its header positions`);
          assert.equal(await page.evaluate(() => window.barShifts.length), 0, `${href} at ${width}px`);
          gate = undefined;
        }
      } finally {
        gate?.resolve();
        await context.close();
      }
    }
  });

  await t.test('the focused caret stays distinct beside matched brackets in both themes', async () => {
    const { context, page, visit } = await app.session('caret-contrast');
    try {
      await assumeFullscreen(context);
      await visit('/practice/two-baskets');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const editor = page.getByRole('textbox', { name: 'Python editor' });
      await editor.fill('a, b = input().split()');
      await editor.press('End');
      const cursor = page.locator('.cm-cursor-primary');
      const bracket = page.locator('.cm-matchingBracket').last();
      await bracket.waitFor();
      // CodeMirror paints its selection layer after measuring the newly decorated line.
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        assert.ok(await contrast(cursor) >= 4.5, colorScheme);
        assert.equal(await cursor.evaluate((element) => getComputedStyle(element).borderLeftWidth), '2px');
        assert.equal(await cursor.evaluate((element) => getComputedStyle(element.parentElement).animationName), 'none');
        const style = await bracket.evaluate((element) => ({
          outline: getComputedStyle(element).outlineStyle, decoration: getComputedStyle(element).textDecorationLine
        }));
        assert.deepEqual(style, { outline: 'none', decoration: 'underline' });
        const [caret, match] = await Promise.all([cursor.boundingBox(), bracket.boundingBox()]);
        assert.ok(caret.height >= match.height, 'the caret spans the matched glyph');
        assert.ok(Math.abs(caret.x + caret.width / 2 - match.x - match.width) < 2, 'the caret sits at the end of the line');
      }
    } finally { await context.close(); }
  });
});
