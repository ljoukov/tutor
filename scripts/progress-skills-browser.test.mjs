import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

async function saveResults(page, account, attempts) {
  const saved = await page.evaluate(async ({ account, attempts }) => Promise.all(attempts.map(async (attempt) => {
    const response = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-bio-progress-account': account },
      body: JSON.stringify({ attemptId: crypto.randomUUID(), recordedAt: new Date().toISOString(),
        passed: true, passedCases: 4, totalCases: 4, ...attempt })
    });
    return response.ok;
  })), { account, attempts });
  assert.ok(saved.every(Boolean));
}

function qSummary(page, track, covered, total) {
  return page.getByRole('region', { name: 'Core topics covered' })
    .getByRole('link', { name: new RegExp(`^Q${track} .*, ${covered} of ${total} topics covered$`) });
}

test('Quality Gems show distinct earned and locked milestones without moving the shelf after sync', { timeout: 60_000 }, async (t) => {
  const app = await startAskFixture(t);
  const questionIds = ['two-baskets', 'next-ticket', 'display-reading', 'longest-run', 'packing-trays'];
  const progress = Object.fromEntries(questionIds.map((questionId) => {
    const attemptId = `rating-${questionId}`;
    const attempt = { questionId, attemptId, recordedAt: '2026-12-10T12:00:00Z', passed: true, passedCases: 7, totalCases: 7 };
    return [questionId, { attempts: 1, solved: true, best: attempt, latest: attempt, firstSolved: attempt,
      bestQuality: { gems: 3, attemptId } }];
  }));

  for (const width of [320, 1440]) {
    const { page, context, reload } = await app.session(`quality-milestones-${width}`, { width, height: 960 });
    const sync = Promise.withResolvers();
    let currentProgress = { 'two-baskets': progress['two-baskets'] };
    try {
      await context.route('**/api/progress', async (route) => {
        await sync.promise;
        await route.fulfill({ json: { progress: currentProgress } });
      });
      await page.goto('/progress#quality-gems', { waitUntil: 'domcontentloaded' });
      const shelf = page.getByRole('region', { name: 'Quality Gems', exact: true });
      const milestones = shelf.getByRole('list', { name: 'Quality Gem milestones' });
      await shelf.getByText('Loading Quality Gems…', { exact: true }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      const pendingHeight = (await shelf.boundingBox()).height;
      assert.equal(await milestones.getByText('Locked', { exact: true }).count(), 0);
      sync.resolve();

      await shelf.getByText('3 from 1 solution', { exact: true }).waitFor();
      assert.ok(Math.abs((await shelf.boundingBox()).height - pendingHeight) <= .5, 'rating status does not move the shelf');
      const header = await page.getByRole('banner').boundingBox();
      assert.ok((await shelf.boundingBox()).y >= header.y + header.height, 'the linked shelf is visible below the sticky header');
      assert.equal(await milestones.getByRole('listitem').count(), 9);
      assert.equal(await milestones.getByText('Earned', { exact: true }).count(), 2);
      assert.equal(await milestones.getByText('Locked', { exact: true }).count(), 7);
      await milestones.getByRole('listitem').last().scrollIntoViewIfNeeded();
      await milestones.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
      const stateOf = (title) => milestones.getByRole('listitem').filter({ hasText: title });
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        const artworkStyle = (title) => stateOf(title).locator('img').evaluate((image) => {
          const { filter, opacity } = getComputedStyle(image);
          return { filter, opacity };
        });
        assert.deepEqual(await artworkStyle('Perfect Cut'), { filter: 'none', opacity: '1' });
        assert.deepEqual(await artworkStyle('Gem Collection'), { filter: 'grayscale(1)', opacity: '0.28' });
        assert.ok(await shelf.evaluate((element) => element.scrollWidth <= element.clientWidth));
        if (process.env.BIO_QUALITY_SCREENSHOTS) {
          await shelf.screenshot({ path: join(process.env.BIO_QUALITY_SCREENSHOTS, `${width}-${colorScheme}.png`) });
        }
      }

      currentProgress = progress;
      await reload();
      await shelf.getByText('15 from 5 solutions', { exact: true }).waitFor();
      await stateOf('Star Cut').getByText('Earned', { exact: true }).waitFor();
      await stateOf('Sapphire Shield').getByText('Locked', { exact: true }).waitFor();
      await stateOf('Sunstone Crown').getByText('Earn 200 gems', { exact: true }).waitFor();
    } finally {
      sync.resolve();
      await context.close();
    }
  }
});

test('a confirmed streak credit preserves the day without changing solves or XP', { timeout: 60_000 }, async (t) => {
  const app = await startAskFixture(t);
  const { page, context, visit, reload, switchAccount } = await app.session('streak-credit-owner', { width: 390, height: 844 });
  const preserved = page.getByRole('link', { name: '0 XP, 1-day streak. View progress', exact: true });
  const calendar = page.getByRole('list', { name: 'This week' });
  const credited = calendar.locator('[title$=", 0 solved, streak credited"]');
  let offline = false;
  let locked = false;
  try {
    await page.clock.setFixedTime(new Date('2026-12-06T12:00:00Z'));
    await context.route('**/api/progress', (route) => {
      if (locked) return route.fulfill({ status: 409, json: { error: 'account_changed' } });
      if (offline) return route.fulfill({ status: 503, json: { error: 'unavailable' } });
      const owner = route.request().headers()['x-bio-progress-account'] === 'streak-credit-owner';
      return route.fulfill({ json: { progress: {}, ...(owner && { streakCredits: ['2026-12-05'] }) } });
    });
    await visit('/progress');
    await preserved.waitFor();
    await credited.waitFor();
    assert.match(await credited.getAttribute('title'), /Saturday,? 5 December/);
    assert.match(await credited.getAttribute('class'), /qualified/);
    await page.getByText('0 coding problems solved', { exact: true }).waitFor();

    offline = true;
    await reload();
    await preserved.waitFor();
    await credited.waitFor();

    locked = true;
    await reload();
    await page.getByRole('link', { name: 'View progress. Stats unavailable', exact: true }).waitFor();
    assert.equal(await credited.count(), 0);

    locked = false;
    offline = false;
    await switchAccount('streak-credit-other');
    await reload();
    await page.getByRole('link', { name: '0 XP, 0-day streak. View progress', exact: true }).waitFor();
    assert.equal(await credited.count(), 0);
  } finally {
    await context.close();
  }
});

test('Progress rewards topic coverage and Explore carries the selected topic', { timeout: 90_000 }, async (t) => {
  const app = await startAskFixture(t);

  await t.test('a slow first sync leaves the mobile dashboard and its links in place', async () => {
    const { page, context } = await app.session('skill-progress-loading', { width: 320, height: 720 });
    const sync = Promise.withResolvers();
    try {
      await context.route('**/api/progress', async (route) => {
        await sync.promise;
        await route.fulfill({ json: { progress: {} } });
      });
      await Promise.all([
        page.waitForRequest((request) => new URL(request.url()).pathname === '/api/progress'),
        page.goto('/progress', { waitUntil: 'domcontentloaded' })
      ]);
      const loading = page.getByRole('status').getByText('Loading progress…', { exact: true });
      const topics = page.getByRole('heading', { name: 'By question', exact: true });
      await loading.waitFor();
      await page.getByRole('link', { name: 'Exercise history', exact: true }).waitFor();
      const count = page.getByText('0 coding problems solved', { exact: true });
      assert.equal(await count.count(), 0);
      await topics.waitFor();
      await page.evaluate(() => document.fonts.ready);
      const dashboardPositions = () => page.evaluate(() => {
        const headings = new Set(['Progress', 'Core topics covered', 'Achievements', 'Streaks and XP', 'By question']);
        return Object.fromEntries([...document.querySelectorAll('h1, h2')].filter((heading) => headings.has(heading.textContent.trim()))
          .map((heading) => [heading.textContent.trim(), heading.getBoundingClientRect().top + window.scrollY]));
      });
      const initialPosition = await dashboardPositions();
      sync.resolve();
      await count.waitFor();
      await loading.waitFor({ state: 'hidden' });
      const finalPosition = await dashboardPositions();
      assert.ok(Math.abs(initialPosition['By question'] - finalPosition['By question']) <= 2,
        `Progress should stay in place after loading: ${JSON.stringify({ initialPosition, finalPosition })}`);
    } finally {
      sync.resolve();
      await context.close();
    }
  });

  await t.test('an unavailable first sync does not display a zero score', async () => {
    const { page, context, visit } = await app.session('skill-progress-unavailable', { width: 320, height: 720 });
    try {
      await context.route('**/api/progress', (route) => route.fulfill({ status: 503, json: { error: 'unavailable' } }));
      await visit('/progress');
      await page.getByText('Progress is temporarily unavailable.', { exact: true }).waitFor();
      assert.equal(await page.getByRole('region', { name: 'Core topics covered' }).count(), 0);
    } finally {
      await context.close();
    }
  });

  await t.test('ordinary solves move the map and solo evidence lights a separate milestone', async () => {
    const account = 'skill-progress-desktop';
    const { page, context, visit, reload } = await app.session(account, { width: 1440, height: 960 });
    try {
      await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
      await visit('/progress');
      for (const [index, count] of [4, 5, 6].entries()) {
        await qSummary(page, index + 1, 0, count).waitFor();
      }
      const awards = page.getByRole('region', { name: 'Achievements' });
      await awards.getByRole('button', { name: 'First solve, locked' }).waitFor();

      await saveResults(page, account, [
        { questionId: 'display-reading' },
        { questionId: 'longest-run' },
        { questionId: 'packing-trays' },
        { questionId: 'numbered-dial', passed: false, passedCases: 2 }
      ]);
      await reload();
      await qSummary(page, 1, 2, 4).waitFor();
      await qSummary(page, 2, 0, 5).waitFor();
      await page.getByText('3 coding problems solved', { exact: true }).waitFor();
      await awards.getByRole('button', { name: 'First solve, earned' }).waitFor();
      assert.equal(await awards.getByRole('button', { name: 'Solo solve, locked' }).count(), 1);

      await saveResults(page, account, [{
        questionId: 'next-ticket', assessment: { mode: 'check', assistance: 'none' }
      }]);
      await reload();
      await page.getByText('4 coding problems solved', { exact: true }).waitFor();
      await qSummary(page, 1, 2, 4).waitFor();
      const achieved = awards.getByRole('button', { name: 'Solo solve, earned' });
      await achieved.focus();
      await page.keyboard.press('Enter');
      await awards.getByText('Passed a quick check without help.', { exact: true }).waitFor();
      const track = page.getByRole('region', { name: /^Q1 Short implementation/ });
      const topic = track.getByRole('link', { name: /Read and scan input/ });
      await topic.getByText('Solved solo', { exact: true }).waitFor();
      assert.equal(await page.getByRole('link', { name: 'Paper archive' }).count(), 0);
      if (process.env.BIO_PROGRESS_DESKTOP_SCREENSHOT) {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: process.env.BIO_PROGRESS_DESKTOP_SCREENSHOT });
      }
      await topic.click();
      await page.waitForURL((url) => url.pathname === '/curriculum' && url.searchParams.get('topic') === 'scan-input');
      await page.getByRole('region', { name: 'Read and scan input' }).getByRole('link', { name: /More problems/ }).click();
      await page.waitForURL((url) => url.searchParams.get('skill') === 'scan-input' && url.searchParams.get('status') === 'unsolved');
      const bank = page.getByRole('region', { name: 'Problem bank' });
      await bank.getByRole('combobox', { name: 'Status' }).waitFor();
      for (const id of ['next-ticket', 'display-reading', 'longest-run']) {
        assert.equal(await bank.locator(`a[href^="/practice/${id}?"]`).count(), 0);
      }
      await bank.getByRole('combobox', { name: 'Status' }).selectOption('solved');
      await page.waitForURL((url) => url.searchParams.get('status') === 'solved');
      for (const id of ['next-ticket', 'display-reading', 'longest-run']) {
        await bank.locator(`a[href^="/practice/${id}?"]`).getByText('Solved', { exact: true }).waitFor();
      }
    } finally {
      await context.close();
    }
  });

  await t.test('phone sees all three tracks, opens a topic, and returns to the same bank view', async () => {
    const account = 'skill-progress-phone';
    const { page, context, visit, reload } = await app.session(account, { width: 390, height: 844 });
    try {
      await visit('/progress');
      await saveResults(page, account, [{ questionId: 'packing-trays' }, { questionId: 'display-reading' }]);
      await reload();
      await qSummary(page, 1, 2, 4).waitFor();
      await qSummary(page, 2, 0, 5).waitFor();
      const third = qSummary(page, 3, 0, 6);
      await third.waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (process.env.BIO_PROGRESS_SCREENSHOT) {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: process.env.BIO_PROGRESS_SCREENSHOT, fullPage: true });
      }
      await page.setViewportSize({ width: 320, height: 720 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await third.click();
      await page.waitForURL((url) => url.hash === '#progress-track-3');
      const track = page.getByRole('region', { name: /^Q3 Algorithmic/ });
      const enumeration = track.getByRole('link', { name: /Enumeration and symmetry/ });
      await enumeration.click();
      const topic = page.getByRole('region', { name: 'Enumeration and symmetry' });
      await topic.getByRole('link', { name: /More problems/ }).click();
      await page.waitForURL((url) => url.searchParams.get('skill') === 'enumerate');
      const filters = new URL(page.url());
      assert.equal(filters.searchParams.get('track'), null);
      const bank = page.getByRole('region', { name: 'Problem bank' });
      const prerequisite = bank.locator('a[href^="/practice/two-stamps?"]');
      await prerequisite.getByText('Two stamps', { exact: true }).waitFor();
      await prerequisite.getByText('Q1', { exact: true }).waitFor();
      await prerequisite.click();
      await page.getByRole('heading', { name: 'Two stamps', exact: true }).waitFor();
      await page.getByLabel('BIO navigation', { exact: true }).click();
      await page.getByRole('link', { name: 'Problem bank', exact: true }).click();
      await page.waitForURL(filters.href);
      await prerequisite.waitFor();
      if (process.env.BIO_EXPLORE_SCREENSHOT) {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: process.env.BIO_EXPLORE_SCREENSHOT });
      }

      await visit('/progress');
      await page.getByRole('link', { name: 'Exercise history', exact: true }).click();
      await page.getByRole('heading', { name: 'Exercise history', exact: true }).waitFor();
      const reading = page.getByRole('link', { name: /Display reading.*Easy difficulty.*800/ });
      assert.equal(await reading.getAttribute('href'), '/practice/display-reading');
      assert.equal(await reading.locator('[data-difficulty]').innerText(), 'E');
      assert.equal(await reading.locator('[data-rating]').innerText(), '800');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

      await visit('/progress');
      await page.evaluate(() => {
        localStorage.setItem('bio:paper:active:skill-progress-phone', JSON.stringify({
          id: 'progress-paper', year: 2024, deadline: Date.now() + 60_000
        }));
        window.dispatchEvent(new Event('bio-paper-change'));
      });
      const resume = page.getByRole('link', { name: 'Resume sitting', exact: true });
      await resume.waitFor();
      assert.equal(await resume.getAttribute('href'), '/curriculum/papers/sit/2024?attempt=progress-paper');
      assert.equal(await page.getByRole('region', { name: 'Core topics covered' }).count(), 0);
    } finally {
      await context.close();
    }
  });
});

test('Practice time shows daily and lifetime totals without moving the Progress layout', { timeout: 60_000 }, async (t) => {
  const app = await startAskFixture(t);
  const { dayAfter, localDay } = await app.loadModule('/src/lib/progress/activity.ts');
  const today = localDay(new Date());
  const previous = dayAfter(today, -8);
  const saved = [
    { date: today, activeSeconds: 1800 },
    { date: dayAfter(today, -1), activeSeconds: 0 },
    { date: previous, activeSeconds: 4500 }
  ];

  for (const width of [320, 1280]) {
    const account = `time-${width}`;
    const { page, context, visit, reload, switchAccount } = await app.session(account, { width, height: 920 });
    const release = Promise.withResolvers();
    let offline = false;
    try {
      await page.addInitScript(() => {
        window.practiceTimeShifts = [];
        new PerformanceObserver((list) => {
          for (const item of list.getEntries()) if (!item.hadRecentInput) window.practiceTimeShifts.push(item.value);
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await context.route('**/api/activity/summary', async (route) => {
        await release.promise;
        const current = route.request().headers()['x-bio-progress-account'];
        if (current !== account) return route.fulfill({ json: { days: [] } });
        return offline ? route.fulfill({ status: 503, json: { error: 'unavailable' } }) :
          route.fulfill({ json: { days: saved } });
      });
      await visit('/progress');
      const panel = page.getByRole('region', { name: 'Practice time', exact: true });
      const topics = page.getByRole('heading', { name: 'By question', exact: true });
      const navigation = page.locator('.app > header .bar');
      await panel.getByText('Loading active time…', { exact: true }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      await panel.scrollIntoViewIfNeeded();
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() =>
        requestAnimationFrame(() => { window.practiceTimeShifts = []; resolve(); }))));
      const positions = async () => ({
        nav: await navigation.boundingBox(), panel: await panel.boundingBox(), topics: await topics.boundingBox()
      });
      const pending = await positions();
      release.resolve();
      const dayRow = (date) => panel.locator('.days div').filter({ has: page.locator(`time[datetime="${date}"]`) });
      await panel.getByText('1h 45m', { exact: true }).waitFor();
      assert.equal(await dayRow(today).getByText('30 min', { exact: true }).count(), 1);
      assert.equal(await dayRow(dayAfter(today, -1)).getByText('0 min', { exact: true }).count(), 1);
      assert.equal(await dayRow(dayAfter(today, -2)).getByText('No activity record', { exact: true }).count(), 1);
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const loaded = await positions();
      for (const name of ['nav', 'panel', 'topics']) {
        assert.ok(Math.abs(pending[name].y - loaded[name].y) <= 1, `activity moved ${name} at ${width}px`);
      }
      assert.ok(await page.evaluate(() => window.practiceTimeShifts.reduce((sum, shift) => sum + shift, 0)) < .01);

      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        assert.ok(await panel.evaluate((element) => element.scrollWidth <= element.clientWidth));
        if (process.env.BIO_TIME_SCREENSHOTS) {
          await panel.screenshot({ path: join(process.env.BIO_TIME_SCREENSHOTS, `${width}-${colorScheme}.png`) });
        }
      }
      await panel.getByRole('button', { name: 'Earlier week' }).click();
      await dayRow(previous).getByText('1h 15m', { exact: true }).waitFor();
      assert.ok(await panel.getByRole('button', { name: 'Earlier week' }).isDisabled());
      await panel.getByRole('button', { name: 'Later week' }).click();
      await dayRow(today).getByText('30 min', { exact: true }).waitFor();

      offline = true;
      await reload();
      await panel.getByText('Showing your last synced time.', { exact: true }).waitFor();
      assert.ok(await panel.getByText('1h 45m', { exact: true }).isVisible());
      await switchAccount(`other-time-${width}`);
      await reload();
      await panel.getByText('No active time recorded yet.', { exact: true }).waitFor();
      assert.equal(await panel.getByText('1h 45m', { exact: true }).count(), 0);
    } finally {
      release.resolve();
      await context.close();
    }
  }
});
