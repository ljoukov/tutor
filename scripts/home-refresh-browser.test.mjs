import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { startAskFixture } from './ask-browser-fixture.mjs';

function box(page, name) {
  return page.getByRole('link', { name, exact: true }).boundingBox();
}

async function shifts(page) {
  return page.evaluate(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return window.homeLayoutShifts;
  });
}

function stable(before, after, axis, label, observed) {
  assert.ok(Math.abs(before[axis] - after[axis]) <= 1,
    `${label} moved from ${before[axis]} to ${after[axis]}. Layout shifts: ${JSON.stringify(observed)}`);
}

async function recordLayoutShifts(page) {
  await page.addInitScript(() => {
    window.homeLayoutShifts = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries().filter((event) => !event.hadRecentInput)) {
        window.homeLayoutShifts.push({
          value: entry.value,
          sources: entry.sources.map((source) => source.node?.nodeName + '.' + (source.node?.className ?? ''))
        });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
}

async function textContrast(locator) {
  return locator.evaluate((element) => {
    const canvas = new OffscreenCanvas(1, 1).getContext('2d');
    function pixels(css) {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = css;
      canvas.fillRect(0, 0, 1, 1);
      return [...canvas.getImageData(0, 0, 1, 1).data];
    }
    function luminance(color) {
      const [r, g, b] = color.slice(0, 3).map((channel) => {
        const srgb = channel / 255;
        return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    const foreground = luminance(pixels(getComputedStyle(element).color));
    for (let node = element; node; node = node.parentElement) {
      const background = pixels(getComputedStyle(node).backgroundColor);
      if (background[3] !== 255) continue;
      const surface = luminance(background);
      return (Math.max(surface, foreground) + 0.05) / (Math.min(surface, foreground) + 0.05);
    }
    return 0;
  });
}

test('Home stays in place during a signed-in refresh', { timeout: 90_000 }, async (t) => {
  const app = await startAskFixture(t);
  const { addAttempt } = await app.loadModule('/src/lib/progress/model.ts');
  const { chooseNextExercise } = await app.loadModule('/src/lib/curriculum/next-exercise.ts');
  const now = new Date().toISOString();
  const attempt = (questionId) => ({
    questionId, attemptId: randomUUID(), recordedAt: now, passed: true, passedCases: 4, totalCases: 4
  });
  const first = { ...attempt('next-ticket'), assessment: { mode: 'check', assistance: 'none' } };
  const progress = { 'next-ticket': addAttempt(undefined, first) };
  const recommendation = { questionId: 'score-after-each-round', basedOnAttemptId: first.attemptId, reason: 'Practise a running total.' };

  await t.test('a slow, long recommendation leaves the phone navigation in place', async () => {
    const { page, context } = await app.session('refresh-mobile', { width: 320, height: 844 });
    const releaseProgress = Promise.withResolvers();
    const releaseRecommendation = Promise.withResolvers();
    try {
      assert.equal(chooseNextExercise(progress, recommendation).question.id, recommendation.questionId);
      await recordLayoutShifts(page);
      await context.route('**/api/progress', async (route) => {
        await releaseProgress.promise;
        await route.fulfill({ json: { progress } });
      });
      await context.route('**/api/recommendations', async (route) => {
        await releaseRecommendation.promise;
        await route.fulfill({ json: { recommendation, pending: false } });
      });
      await page.goto('/', { waitUntil: 'commit' });
      await page.getByRole('status', { name: 'Finding your next problem' }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      const before = await box(page, 'Browse topics');
      releaseProgress.resolve();
      await page.getByRole('link', { name: 'Continue practice' }).waitFor();
      const during = await box(page, 'Browse topics');
      releaseRecommendation.resolve();
      await page.getByRole('heading', { name: /Running Sum of 1d Array/ }).waitFor();
      const reason = await page.locator('#next-reason').boundingBox();
      const action = await page.getByText('Continue practice', { exact: true }).boundingBox();
      assert.ok(action.y >= reason.y + reason.height, 'the action follows the short reason');
      const after = await box(page, 'Browse topics');
      const observed = await shifts(page);
      stable(before, during, 'y', 'Browse topics during progress loading', observed);
      stable(before, after, 'y', 'Browse topics after recommendation', observed);
      assert.ok(observed.reduce((sum, shift) => sum + shift.value, 0) < 0.01, JSON.stringify(observed));
    } finally {
      releaseProgress.resolve();
      releaseRecommendation.resolve();
      await context.close();
    }
  });

  await t.test('a long stepping stone fits the primary and alternative slots on reload', async () => {
    const failure = (id) => addAttempt(undefined, { ...attempt(id), recordedAt: new Date(Date.parse(now) - 1000).toISOString(),
      passed: false, passedCases: 0 });
    const beforeStep = { 'adjacent-colours': failure('adjacent-colours') };
    const afterStep = { 'longest-run': failure('longest-run'), 'stone-removals': addAttempt(undefined, attempt('stone-removals')) };
    for (const [width, data, slot] of [[320, beforeStep, '.continue'], [390, afterStep, '.more-choices'], [1280, beforeStep, '.continue']]) {
      const account = 'long-step-' + width;
      const { page, context, visit } = await app.session(account, { width, height: 900 });
      const release = Promise.withResolvers();
      try {
        await visit('/');
        await page.getByRole('link', { name: 'Start practice', exact: true }).waitFor();
        await page.evaluate((id) => localStorage.removeItem(`bio-tutor:account:v2:${id}:progress`), account);
        await recordLayoutShifts(page);
        await context.route('**/api/progress', async (route) => {
          await release.promise;
          await route.fulfill({ json: { progress: data } });
        });
        await page.reload({ waitUntil: 'commit' });
        await page.getByRole('status', { name: 'Finding your next problem' }).waitFor();
        await page.evaluate(() => document.fonts.ready);
        const before = await box(page, 'Browse topics');
        release.resolve();
        await page.locator('.continue[href]').waitFor();
        const observed = await shifts(page);
        stable(before, await box(page, 'Browse topics'), 'y', 'Browse topics at ' + width + 'px', observed);
        if (slot === '.more-choices') await page.getByText('Other problems', { exact: true }).click();
        await page.locator(slot).getByText(/Check If Digits Are Equal in String After Operations I/).first().waitFor();
        assert.ok(observed.reduce((sum, shift) => sum + shift.value, 0) < 0.01, JSON.stringify(observed));
      } finally {
        release.resolve();
        await context.close();
      }
    }
  });

  for (const width of [390, 1280]) {
    await t.test(`ranked practice choices retain their slots at ${width}px`, async () => {
      const account = `refresh-choices-${width}`;
      const { page, context, visit } = await app.session(account, { width, height: 900 });
      const releaseProgress = Promise.withResolvers();
      const releaseRecommendation = Promise.withResolvers();
      const prior = attempt('repayment-rounding');
      const loaded = { [prior.questionId]: addAttempt(undefined, prior) };
      const ranked = {
        questionId: 'open-neighbours', picks: ['open-neighbours', 'partner-bracket', 'two-step-dial'],
        basedOnAttemptId: prior.attemptId, reason: 'Read a fresh grid.'
      };
      let held = false;
      try {
        await context.route('**/api/progress', async (route) => {
          if (held) await releaseProgress.promise;
          await route.fulfill({ json: { progress: held ? loaded : {} } });
        });
        await context.route('**/api/recommendations', async (route) => {
          if (held) await releaseRecommendation.promise;
          await route.fulfill({ json: { recommendation: held ? ranked : null, pending: false } });
        });
        await visit('/');
        await page.getByRole('link', { name: 'Start practice', exact: true }).waitFor();
        await page.evaluate((id) => localStorage.removeItem(`bio-tutor:account:v2:${id}:progress`), account);
        await recordLayoutShifts(page);
        held = true;
        await page.reload({ waitUntil: 'commit' });
        await page.getByRole('status', { name: 'Finding your next problem' }).waitFor();
        await page.evaluate(() => document.fonts.ready);
        const alternatives = page.locator('[aria-label="More practice choices"]');
        const links = alternatives.getByRole('link');
        const main = page.getByRole('link', { name: 'Continue practice', exact: true });
        const mainCard = page.locator('.continue');
        const ask = page.getByRole('button', { name: 'Ask', exact: true });
        const readPositions = async () => ({
          destinations: await box(page, 'Browse topics'), ask: await ask.boundingBox(), recommendation: await mainCard.boundingBox()
        });
        const pending = await readPositions();
        assert.equal(await links.count(), 0, 'unresolved choice slots are not interactive');
        releaseProgress.resolve();
        await page.locator('.continue[href="/practice/counter-queue?mode=check"]').waitFor();
        const fallback = await readPositions();
        releaseRecommendation.resolve();
        await page.locator('.continue[href="/practice/open-neighbours?mode=check"]').waitFor();
        const finished = await readPositions();
        assert.equal(await main.getAttribute('href'), '/practice/open-neighbours?mode=check');
        assert.equal(await mainCard.getByText('Grid updates and regions', { exact: true }).count(), 0);
        assert.doesNotMatch(await mainCard.textContent(), /fresh grid/i);
        assert.match(await mainCard.textContent(), /warm-up/);
        assert.equal(await mainCard.locator('[data-difficulty="Easy"]').textContent(), 'Easy');
        assert.equal(await mainCard.locator('[data-rating]').innerText(), '900');
        assert.equal(await links.count(), 0, 'a single action is offered by default');
        await page.getByText('Other problems', { exact: true }).click();
        await links.nth(1).waitFor();
        assert.equal(await links.count(), 2);
        for (const [index, id] of ['partner-bracket', 'two-step-dial'].entries()) {
          const card = links.nth(index);
          assert.equal(await card.getAttribute('href'), `/practice/${id}?mode=check`);
          assert.doesNotMatch(await card.textContent(), /dial|parsing|cycle/i);
          assert.equal(await card.locator('[data-difficulty="Easy"]').textContent(), 'Easy');
        }
        assert.equal(await alternatives.getByRole('link', { name: /\bEasy\b/ }).count(), 2);
        const [firstRow, secondRow] = [await links.first().boundingBox(), await links.last().boundingBox()];
        assert.ok(firstRow.y >= finished.recommendation.y + finished.recommendation.height - 1);
        assert.ok(secondRow.y >= firstRow.y + firstRow.height - 1);
        assert.equal(firstRow.x, finished.recommendation.x);
        assert.equal(secondRow.x, firstRow.x);
        assert.equal(firstRow.width, finished.recommendation.width);
        assert.equal(secondRow.width, firstRow.width);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        const observed = await shifts(page);
        for (const stage of [fallback, finished]) {
          stable(pending.destinations, stage.destinations, 'y', 'Practice destinations', observed);
          stable(pending.ask, stage.ask, 'x', 'Header Ask control', observed);
          stable(pending.ask, stage.ask, 'y', 'Header Ask control', observed);
          stable(pending.recommendation, stage.recommendation, 'height', 'Primary recommendation', observed);
        }
        assert.ok(observed.reduce((sum, shift) => sum + shift.value, 0) < 0.01, JSON.stringify(observed));
        for (const colorScheme of ['light', 'dark']) {
          await page.emulateMedia({ colorScheme });
          for (const difficulty of [mainCard.locator('[data-difficulty="Easy"]'), ...await links.locator('[data-difficulty="Easy"]').all()]) {
            assert.ok(await textContrast(difficulty) >= 4.5, `difficulty contrast in ${colorScheme} mode`);
          }
          for (const rating of [mainCard.locator('[data-rating]'), ...await links.locator('[data-rating]').all()]) {
            assert.ok(await textContrast(rating) >= 4.5, `rating contrast in ${colorScheme} mode`);
          }
          assert.ok(await textContrast(mainCard.locator('#next-reason')) >= 4.5);
        }
      } finally {
        releaseProgress.resolve();
        releaseRecommendation.resolve();
        await context.close();
      }
    });
  }

  await t.test('an uncued check yields to a recent draft without losing the edit mode', async () => {
    const account = 'resume-draft';
    const { page, context, visit } = await app.session(account, { width: 390, height: 844 });
    try {
      const earlier = { ...attempt('repayment-rounding'), recordedAt: new Date(Date.now() - 180000).toISOString() };
      const progress = { [earlier.questionId]: addAttempt(undefined, earlier) };
      await context.route('**/api/progress', route => route.fulfill({ json: { progress } }));
      await context.route('**/api/recommendations', route => route.fulfill({ json: { pending: false, recommendation: null } }));
      await visit('/');
      const check = page.getByRole('link', { name: 'Start mixed check', exact: true });
      await check.waitFor();
      assert.equal(await check.getAttribute('href'), '/practice/counter-queue?mode=check');
      assert.doesNotMatch(await check.textContent(), /queue|circular/i);
      await page.evaluate(id => localStorage.setItem('bio:recent-draft:' + id,
        JSON.stringify({ questionId: 'gaps-between-readings', assessment: 'check', updatedAt: Date.now() })), account);
      await page.reload();
      const draft = page.getByRole('link', { name: 'Resume draft', exact: true });
      await draft.waitFor();
      assert.equal(await draft.getAttribute('href'), '/practice/gaps-between-readings?mode=check');
      assert.equal(await check.count(), 0);
    } finally {
      await context.close();
    }
  });

  await t.test('restoring Ask and the streak leaves the desktop content and header in place', async () => {
    const account = 'refresh-desktop';
    const { page, context, visit } = await app.session(account, { width: 1440, height: 900 });
    const releaseProgress = Promise.withResolvers();
    try {
      const loaded = { ...progress, 'longest-run': addAttempt(undefined, attempt('longest-run')) };
      const { questions } = await app.loadModule('/src/lib/curriculum/index.ts');
      const { localDay } = await app.loadModule('/src/lib/progress/activity.ts');
      const today = Date.parse(localDay(new Date(now)) + 'T12:00:00Z');
      const twelveDays = Object.fromEntries(questions.slice(0, 24).map(({ id }, index) => {
        const recordedAt = new Date(today - Math.floor(index / 2) * 86_400_000).toISOString();
        return [id, addAttempt(undefined, { ...attempt(id), recordedAt, utcOffsetMinutes: 0 })];
      }));
      const progressLink = page.getByRole('link', { name: /^(View progress\. Stats loading|.*day streak\. View progress)$/ });
      let hold = false;
      await context.route('**/api/progress', async (route) => {
        if (hold) await releaseProgress.promise;
        await route.fulfill({ json: { progress: hold ? twelveDays : loaded } });
      });
      await visit('/');
      await progressLink.getByText('1 day', { exact: true }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      const closed = await box(page, 'Browse topics');
      await page.getByRole('button', { name: 'Ask', exact: true }).click();
      await page.getByRole('dialog', { name: 'Ask', exact: true }).waitFor();
      await page.waitForFunction((key) => sessionStorage.getItem(key) === '1', 'bio:ask:open:' + account);
      await page.evaluate((key) => localStorage.removeItem(key), 'bio-tutor:account:v2:' + account + ':progress');
      await recordLayoutShifts(page);
      hold = true;
      await page.reload({ waitUntil: 'commit' });
      await page.getByRole('dialog', { name: 'Ask', exact: true }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      const nav = page.getByRole('navigation', { name: 'Main navigation', exact: true });
      const before = await nav.getByRole('link', { name: 'Practice', exact: true }).boundingBox();
      const ask = page.getByRole('button', { name: 'Ask', exact: true });
      const askBefore = await ask.boundingBox();
      assert.equal(await progressLink.getAttribute('aria-label'), 'View progress. Stats loading');
      const progressBefore = await progressLink.boundingBox();
      releaseProgress.resolve();
      const plural = progressLink.getByText('12 days', { exact: true });
      await plural.waitFor();
      assert.equal(await plural.evaluate((element) => element.childElementCount), 0);
      const progressAfter = await progressLink.boundingBox();
      const after = await nav.getByRole('link', { name: 'Practice', exact: true }).boundingBox();
      const askAfter = await ask.boundingBox();
      const restored = await box(page, 'Browse topics');
      const observed = await shifts(page);
      stable(closed, restored, 'x', 'Home with Ask restored', observed);
      stable(before, after, 'x', 'Primary navigation', observed);
      stable(askBefore, askAfter, 'x', 'Ask control', observed);
      stable(progressBefore, progressAfter, 'x', 'Progress link', observed);
      stable(progressBefore, progressAfter, 'width', 'Progress link width', observed);
    } finally {
      releaseProgress.resolve();
      await context.close();
    }
  });

  await t.test('an unverified zero stays hidden, and an offline refresh can fall back to confirmed progress', async () => {
    const { page, context, reload } = await app.session('refresh-progress-snapshot', { width: 1440, height: 900 });
    const gated = Promise.withResolvers();
    const stats = page.getByRole('link', { name: /day streak\. View progress$/ });
    const placeholder = page.getByRole('link', { name: 'View progress. Stats loading', exact: true });
    const unavailable = page.getByRole('link', { name: 'View progress. Stats unavailable', exact: true });
    let mode = 'unavailable';
    try {
      await context.route('**/api/progress', async (route) => {
        if (mode === 'unavailable') {
          await route.fulfill({ status: 503, json: { error: 'offline' } });
          return;
        }
        if (mode === 'held') await gated.promise;
        await route.fulfill({ json: { progress: mode === 'empty' ? {} : progress } });
      });
      const response = await page.goto('/', { waitUntil: 'commit' });
      assert.doesNotMatch(await response.text(), /0 XP, 0-day streak/);
      await page.getByRole('link', { name: 'Start practice', exact: true }).waitFor();
      await unavailable.waitFor();
      assert.equal(await unavailable.getByText('—', { exact: true }).filter({ visible: true }).count(), 2);
      assert.equal(await stats.count(), 0, 'a failed first request does not display zero');

      mode = 'empty';
      await reload();
      await page.getByRole('link', { name: '0 XP, 0-day streak. View progress', exact: true }).waitFor();

      mode = 'held';
      await Promise.all([
        page.waitForRequest((request) => new URL(request.url()).pathname === '/api/progress'),
        page.reload({ waitUntil: 'commit' })
      ]);
      await placeholder.waitFor();
      assert.equal(await stats.count(), 0, 'a previously cached zero does not flash before refresh finishes');
      gated.resolve();
      const nonzero = page.getByRole('link', { name: '1 XP, 1-day streak. View progress', exact: true });
      await nonzero.waitFor();

      mode = 'unavailable';
      await reload();
      await nonzero.waitFor();
    } finally {
      gated.resolve();
      await context.close();
    }
  });

  await t.test('loading the web fonts leaves the header controls and Home navigation in place', async () => {
    const { page, context } = await app.session('refresh-fonts', { width: 1440, height: 900 });
    const releaseFonts = Promise.withResolvers();
    const isHomeFont = (url) => /(?:instrument-sans|newsreader)-latin-wght-normal\.woff2$/.test(url.pathname);
    try {
      const chrome = await context.newCDPSession(page);
      const events = [];
      chrome.on('PerformanceTimeline.timelineEventAdded', ({ event }) => events.push(event));
      await chrome.send('PerformanceTimeline.enable', { eventTypes: ['layout-shift'] });
      await context.route(isHomeFont, async (route) => {
        await releaseFonts.promise;
        await route.continue();
      });
      await Promise.all([
        page.waitForRequest((request) => isHomeFont(new URL(request.url()))),
        page.goto('/', { waitUntil: 'commit' })
      ]);
      await page.getByRole('link', { name: 'Start practice' }).waitFor();
      const ask = page.getByRole('button', { name: 'Ask', exact: true });
      const before = await box(page, 'Browse topics');
      const askBefore = await ask.boundingBox();
      releaseFonts.resolve();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      stable(before, await box(page, 'Browse topics'), 'y', 'Home navigation after fonts', events);
      stable(askBefore, await ask.boundingBox(), 'x', 'Ask after fonts', events);
    } finally {
      releaseFonts.resolve();
      await context.close();
    }
  });
});
