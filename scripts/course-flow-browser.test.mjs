import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { assumeFullscreen } from './ask-browser-fixture.mjs';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const askButton = (page) => page.getByRole('button', { name: 'Ask', exact: true });
const editor = (page) => page.getByRole('textbox', { name: 'Python editor' });
const mark = (page) => page.getByRole('spinbutton', { name: 'Marks for Q1(b)', exact: true });
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const pickPart = (page, q, p) => page.getByRole('button', { name: 'Q' + q + '(' + p + ')', exact: true }).click();
const responseBox = (page, q, p = 'b') => page.getByRole('textbox', { name: 'Q' + q + '(' + p + ')', exact: true });

function difficultyContrast(note) {
  return note.evaluate((element) => {
    const pixel = new OffscreenCanvas(1, 1).getContext('2d');
    function rgba(color) {
      pixel.clearRect(0, 0, 1, 1);
      pixel.fillStyle = color;
      pixel.fillRect(0, 0, 1, 1);
      return [...pixel.getImageData(0, 0, 1, 1).data];
    }
    function luminance(color) {
      const values = color.slice(0, 3).map((channel) => {
        const value = channel / 255;
        return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
      });
      return .2126 * values[0] + .7152 * values[1] + .0722 * values[2];
    }
    const light = luminance(rgba(getComputedStyle(element).color));
    for (let ancestor = element; ancestor; ancestor = ancestor.parentElement) {
      const background = rgba(getComputedStyle(ancestor).backgroundColor);
      if (background[3] === 255) {
        const base = luminance(background);
        return (Math.max(light, base) + .05) / (Math.min(light, base) + .05);
      }
    }
    return 0;
  });
}

async function startPaper(page, year) {
  await page.goto('/');
  const navigation = page.getByRole('navigation', { name:'Main navigation' });
  assert.equal(await navigation.getByRole('link', { name:'Paper practice' }).count(), 0);
  await page.getByRole('navigation', { name: 'Practice destinations' }).getByRole('link', { name: /^Paper practice/ }).click();
  await page.getByRole('heading', { name:'Paper practice', exact:true }).waitFor();
  assert.equal(new URL(page.url()).pathname, '/curriculum/papers');
  const menu = page.getByLabel('BIO navigation');
  const collapsed = await menu.isVisible();
  if (collapsed) await menu.click();
  assert.equal(await navigation.getByRole('link', { name:'Practice' }).getAttribute('aria-current'), 'page');
  if (collapsed) await menu.click();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole('link', { name: 'Start ' + year + ' timed paper' }).click();
  await page.getByRole('button', { name: 'Start paper' }).click();
  await editor(page).waitFor();
  assert.equal(new URL(page.url()).pathname, '/curriculum/papers/sit/' + year);
  assert.match(await page.getByRole('timer').innerText(), /(?:03:00:00|02:59:\d\d)/);
  await askButton(page).waitFor({ state: 'hidden' });
  assert.equal(await page.getByRole('navigation', { name: 'Problem topics' }).count(), 0);
  assert.equal(await page.getByRole('link', { name: /mark scheme/i }).count(), 0);
  assert.equal(await page.getByRole('link', { name: /question paper|official paper/i }).count(), 0);
  return new URL(page.url()).searchParams.get('attempt');
}

async function handIn(page) {
  await page.getByRole('button', { name: 'Hand in', exact: true }).click();
  await page.getByRole('button', { name: 'Keep working' }).click();
  assert.equal(await page.getByRole('timer').isVisible(), true);
  await page.getByRole('button', { name: 'Hand in', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm hand-in' }).click();
  await page.getByRole('heading', { name: 'Mark your paper' }).waitFor();
  assert.equal(await page.getByRole('timer').count(), 0);
  await page.getByRole('link', { name: 'Question paper', exact: true }).waitFor();
  await page.getByRole('link', { name: 'Official mark scheme' }).waitFor();
}

test('BIO course and timed-paper journeys', { timeout: 240_000 }, async (t) => {
  if (emulator) assert.match(emulator, /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  const secret = randomUUID();
  Object.assign(process.env, {
    FIREBASE_AUTH_API_KEY: 'browser-test', AUTH_SESSION_SECRET: secret,
    GCP_PROJECT_ID: emulator ? 'demo-bio-threads' : '', FIRESTORE_DATABASE_ID: 'tutor',
    FIRESTORE_SERVICE_ACCOUNT_JSON: '', GCP_WORKLOAD_IDENTITY_POOL_ID: '',
    LLM_AUTH_API_KEY: 'test-only', LLM_AUTH_URL: 'http://127.0.0.1:1'
  });
  const cacheDir = await mkdtemp(join(tmpdir(), 'bio-paper-vite-'));
  const server = await createServer({ mode: 'test', cacheDir, logLevel: 'error', server: {
    host: '127.0.0.1', port: 0, fs: { allow: [process.cwd(), await realpath('node_modules'), cacheDir] }
  } });
  t.after(async () => { await server.close(); await rm(cacheDir, { recursive: true, force: true }); });
  await server.listen();
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  const { setLearner } = await server.ssrLoadModule('/src/lib/server/auth/session.ts');
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());

  async function addAccount(context, id) {
    await assumeFullscreen(context);
    let cookie;
    setLearner({ set: (name, value) => { cookie = { name, value, url: origin }; } },
      new URL(origin), secret, { id, name: 'BIO test', email: id + '@example.test' });
    return context.addCookies([cookie]);
  }

  await t.test('a newcomer can find the first exercise, worked examples and local platform problems on a phone', async () => {
    const context = await browser.newContext({ baseURL: origin, ...phone });
    try {
      await addAccount(context, 'course-' + randomUUID());
      await context.route('**/api/progress', (route) => route.fulfill({ json: { progress: {} } }));
      const page = await context.newPage();
      await page.goto('/');
      await page.getByRole('link', { name: 'Start practice' }).click();
      await page.waitForURL((url) => url.pathname === '/practice/next-ticket');
      await page.getByRole('heading', { name: 'Next ticket', level: 1 }).waitFor();
      assert.equal(new URL(page.url()).searchParams.get('mode'), 'check');
      await page.goto('/');
      // The destination links are painted server-side before SvelteKit takes over navigation.
      await page.getByRole('link', { name: 'Start practice', exact: true }).waitFor();
      const destinations = page.getByRole('navigation', { name: 'Practice destinations' });
      await destinations.getByRole('link', { name: 'Problem bank', exact: true }).waitFor();
      await destinations.getByRole('link', { name: /^Paper practice/ }).waitFor();
      await destinations.getByRole('link', { name: 'Browse topics', exact: true }).click();
      await page.getByText('Techniques practised in each topic', { exact: true }).waitFor();
      for (const question of ['Q1', 'Q2', 'Q3']) {
        await page.getByRole('heading', { name: new RegExp(`^${question}\\b`) }).waitFor();
      }
      assert.equal(await page.getByRole('main').getByRole('link', { name: 'Paper practice', exact: true }).count(), 0);
      assert.equal(await page.getByRole('region', { name: 'Problem bank' }).count(), 0);
      for (const [number, count] of [[1, 12], [2, 13], [3, 12]]) {
        assert.equal(await page.locator('#topics-q' + number).getByRole('link').count(), count);
      }
      await page.locator('#topics-q1').getByRole('link', { name: /^Scanning, counting and sets/ }).click();
      await page.waitForURL((url) => url.searchParams.get('topic') === '1.01');
      const lesson = page.getByRole('region', { name: 'Scanning, counting and sets' });
      await lesson.getByRole('status').filter({ hasText: '0 of 6 practised' }).waitFor();
      await lesson.locator('summary').filter({ hasText: /^Worked example/ }).click();
      const guide = lesson.getByRole('article');
      await guide.getByRole('heading', { name: 'Worked example' }).waitFor();
      assert.ok(await guide.getByRole('figure').getByRole('listitem').count() >= 2);
      const answer = guide.locator('details');
      assert.equal(await answer.getAttribute('open'), null);
      await guide.getByText('See the answer', { exact: true }).click();
      assert.notEqual(await answer.getAttribute('open'), null);
      const methods = lesson.locator('details[id^=technique-]');
      assert.equal(await methods.count(), 6);
      await methods.first().locator('summary').first().click();
      await page.waitForURL(url => url.hash === '#technique-1.01a');
      const technique = methods.first();
      await technique.getByRole('heading', { name: 'Stepping stones' }).waitFor();
      await technique.getByRole('heading', { name: 'Practise in Python' }).waitFor();
      assert.equal(await technique.getByRole('link', { name: 'Team', exact: true }).getAttribute('href'),
        '/practice/vote-cards?topic=1.01', 'opening a cued problem does not offer an independent check');
      assert.ok(await technique.locator('a[href^="/practice/two-baskets?"]').isVisible());
      await lesson.getByRole('link', { name: 'Problem bank', exact: true }).click();
      await page.waitForURL((url) => url.searchParams.get('view') === 'bank' && url.searchParams.get('skill') === '1.01');
      assert.equal(await lesson.count(), 0);
      const library = page.getByRole('region', { name: 'Problem bank' });
      assert.equal(await library.getByRole('button', { name: 'Coding problems', exact: true }).getAttribute('aria-pressed'), 'true');
      await library.getByRole('searchbox').fill('231A');
      const local = library.locator('a[href^="/practice/vote-cards?"]');
      await local.getByText('Team', { exact: true }).waitFor();
      assert.equal(await library.getByRole('link', { name: /Source for Team/ }).getAttribute('href'), 'https://codeforces.com/problemset/problem/231/A');
      await local.click();
      await page.getByRole('heading', { name: 'Team', exact: true }).waitFor();
      assert.match(page.url(), /\/practice\/vote-cards/);
      const topics = page.getByRole('navigation', { name: 'Problem topics' });
      const topicLink = topics.getByRole('link', { name: 'Scanning, counting and sets', exact: true });
      await topicLink.waitFor();
      assert.equal(await topicLink.getAttribute('href'), '/curriculum?topic=1.01');
      await page.getByLabel('BIO navigation', { exact: true }).click();
      await page.getByRole('link', { name: 'Problem bank', exact: true }).click();
      await page.waitForURL((url) => url.searchParams.get('q') === '231A' && url.searchParams.get('skill') === '1.01');
      await local.waitFor();
    } finally { await context.close(); }
  });

  await t.test('topic guide and navigation are stable while progress loads', async () => {
    const { addAttempt } = await server.ssrLoadModule('/src/lib/progress/model.ts');
    const { findQuestion } = await server.ssrLoadModule('/src/lib/curriculum/index.ts');
    const { submissionCases } = await server.ssrLoadModule('/src/lib/python/submission-cases.ts');
    const count = submissionCases(findQuestion('counter-queue')).length;
    const solved = addAttempt(undefined, {
      questionId: 'counter-queue', attemptId: randomUUID(), recordedAt: new Date().toISOString(),
      passed: true, passedCases: count, totalCases: count, assessment: { mode: 'check', assistance: 'none' }
    });
    for (const options of [phone, { viewport: { width: 1440, height: 980 }, colorScheme: 'dark' }]) {
      const context = await browser.newContext({ baseURL: origin, ...options });
      const progress = Promise.withResolvers();
      const requested = Promise.withResolvers();
      try {
        await addAccount(context, 'topic-' + randomUUID());
        await context.route('**/api/progress', async (route) => {
          requested.resolve();
          await progress.promise;
          await route.fulfill({ json: { progress: { 'counter-queue': solved } } });
        });
        const page = await context.newPage();
        await page.addInitScript(() => {
          window.topicLayoutShifts = [];
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries().filter((event) => !event.hadRecentInput)) {
              window.topicLayoutShifts.push(...entry.sources.map((source) => source.node?.closest?.('.lesson > header, .walkthrough, .views, .technique > summary')?.className));
            }
          }).observe({ type: 'layout-shift', buffered: true });
        });
        const topicUrl = '/curriculum?topic=2.02';
        await page.goto(topicUrl, { waitUntil: 'domcontentloaded' });
        const lesson = page.getByRole('region', { name: 'Queues, piles and shrinking circles' });
        const method = lesson.locator('[id="technique-2.02a"] > summary');
        await method.waitFor();
        await lesson.getByRole('status').filter({ hasText:'Loading progress…' }).waitFor();
        await requested.promise;
        assert.equal(await page.getByText(/Good (morning|afternoon|evening), BIO\./).count(), 0);
        await page.evaluate(() => document.fonts.ready);
        const top = page.getByRole('navigation', { name: 'Explore views' });
        const example = lesson.locator('summary').filter({ hasText: /^Worked example/ });
        const before = await Promise.all([top.boundingBox(), example.boundingBox(), method.boundingBox()]);
        const scrollBefore = await page.evaluate(() => scrollY);
        await page.evaluate(() => { window.topicLayoutShifts.length = 0; });
        const checked = method.getByText('On my own', { exact: true });
        assert.equal(await checked.count(), 0);
        assert.equal(await lesson.getByText('0 of 5 practised', { exact: true }).count(), 0);
        progress.resolve();
        await checked.waitFor();
        await lesson.getByText('1 of 5 practised', { exact: true }).waitFor();
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const after = await Promise.all([top.boundingBox(), example.boundingBox(), method.boundingBox()]);
        const scrollAfter = await page.evaluate(() => scrollY);
        for (const [index, box] of after.entries()) {
          assert.ok(Math.abs(box.y - before[index].y) <= 1,
            `controls stay fixed when results arrive: ${before[index].y} → ${box.y}, scroll ${scrollBefore} → ${scrollAfter}`);
        }
        assert.deepEqual(await page.evaluate(() => window.topicLayoutShifts.filter((value) => value != null)), []);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await page.goto('/practice/counter-queue');
        const link = page.getByRole('navigation', { name: 'Problem topics' }).getByRole('link', { name: 'Queues, piles and shrinking circles' });
        await link.waitFor();
        assert.ok(await difficultyContrast(link) >= 4.5, 'topic link contrast');
        await link.click();
        await page.waitForURL((url) => url.pathname === '/curriculum' && url.searchParams.get('topic') === '2.02');
        await context.route('**/api/progress', (route) => route.fulfill({ status: 503, json: { error: 'unavailable' } }));
        await page.goto(topicUrl);
        await checked.waitFor();
        await page.evaluate(() => localStorage.clear());
        await page.reload();
        await lesson.getByRole('status').filter({ hasText: 'Progress unavailable' }).waitFor();
        assert.equal(await checked.count(), 0);
        assert.equal(await lesson.getByText('0 of 5 practised', { exact: true }).count(), 0);
        await lesson.getByRole('link', { name: 'Problem bank', exact: true }).waitFor();
      } finally {
        progress.resolve();
        await context.close();
      }
    }
  });

  await t.test('problem statements keep rules, contracts and worked examples readable on phone and desktop', async () => {
    const mobile = await browser.newContext({ baseURL: origin, ...phone });
    const desktop = await browser.newContext({ baseURL: origin, viewport: { width: 1440, height: 980 }, colorScheme: 'dark' });
    try {
      await Promise.all([mobile, desktop].map((context) => addAccount(context, 'statement-' + randomUUID())));
      const page = await mobile.newPage();
      await page.goto('/practice/score-after-each-round');
      const statement = page.getByRole('article', { name: 'Running Sum of 1d Array' });
      await statement.getByRole('heading', { name: 'Input', level: 2 }).waitFor();
      assert.deepEqual(
        await statement.getByRole('heading', { level: 2 }).allTextContents(),
        ['Input', 'Output', 'Constraints', 'Runtime limits', 'Example 1', 'Example 2', 'Sources']
      );
      await statement.getByText('2 seconds per test case · 512 MB memory · Python standard library only', { exact: true }).waitFor();
      assert.equal(await statement.getByRole('listitem').filter({ hasText: 'Line 2 contains exactly' }).count(), 1);
      assert.equal(await statement.getByText(/adding 0 leaves/).count(), 1);
      assert.deepEqual(await statement.getByRole('region', { name: 'Example cases' }).locator('pre').allTextContents(),
        ['4\n5 -7 0 9', '5 -2 -2 7', '4\n1 2 3 4', '1 3 6 10']);
      const sumNote = statement.locator('header .difficulty-note');
      assert.deepEqual(await sumNote.allTextContents(), ['Each round has one value to add and one total to report.']);
      assert.ok(await sumNote.isVisible());
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        assert.ok(await difficultyContrast(sumNote) >= 4.5, 'narrow problem note contrast in ' + colorScheme);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

      const widePage = await desktop.newPage();
      await widePage.goto('/practice/tile-address');
      const grid = widePage.getByRole('article', { name: 'Tile address' });
      await grid.getByRole('heading', { name: 'Constraints', exact: true }).waitFor();
      await grid.getByRole('heading', { name: 'Runtime limits', exact: true }).waitFor();
      await grid.getByText('2 seconds per test case · 512 MB memory · Python standard library only', { exact: true }).waitFor();
      assert.match(await grid.locator('pre').first().textContent(), /A\s+B\s+C[\s\S]*G\s+H\s+I/);
      assert.ok(await grid.locator('math').count());
      assert.ok(await widePage.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

      await widePage.goto('/text/reason-flood-fill-bridge');
      const textPrompt = widePage.getByRole('article');
      await textPrompt.getByRole('heading', { name: 'Joining four regions' }).waitFor();
      assert.ok(await textPrompt.locator('#text-prompt').textContent());
      const writtenNote = textPrompt.locator('header .difficulty-note');
      assert.ok(await writtenNote.isVisible());
      assert.doesNotMatch(await writtenNote.textContent(), /^\s*(?:Difficulty|This (?:is|problem is) marked)/i);
      assert.ok(await difficultyContrast(writtenNote) >= 4.5);

      await widePage.goto('/practice/bank-bookends');
      const bookends = widePage.getByRole('article', { name: 'Bookends' });
      await bookends.getByRole('heading', { name: 'Bookends', exact: true }).waitFor();
      const bookendsNote = bookends.locator('header .difficulty-note');
      assert.deepEqual(await bookendsNote.allTextContents(), ['The answer uses only the two ends of one row.']);
      assert.ok(await bookendsNote.isVisible());
      for (const colorScheme of ['light', 'dark']) {
        await widePage.emulateMedia({ colorScheme });
        assert.ok(await difficultyContrast(bookendsNote) >= 4.5, 'wide problem note contrast in ' + colorScheme);
      }

      await widePage.goto('/practice/next-ticket?mode=check');
      const check = widePage.getByRole('article', { name: 'Next ticket' });
      const examples = check.getByRole('region', { name: 'Example cases' });
      await examples.waitFor();
      assert.equal(await examples.locator('.trace').count(), 0);
      assert.equal(await check.getByRole('navigation', { name: 'Problem topics' }).count(), 0);
    } finally {
      await Promise.all([desktop.close(), mobile.close()]);
    }
  });

  await t.test('signed-in answers, selected part and marks survive refresh on a phone', {
    skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a loopback Firestore emulator.'
  }, async () => {
    const context = await browser.newContext({ baseURL: origin, ...phone });
    try {
      await addAccount(context, 'paper-phone-' + randomUUID());
      const page = await context.newPage();
      const home = await context.newPage();
      await home.goto('/');
      await askButton(home).waitFor();
      const id = await startPaper(page, 2026);
      assert.ok(id);
      await home.getByRole('link', { name: 'Resume paper', exact: true }).waitFor();
      for (let q = 1; q <= 3; q++) {
        await pickPart(page, q, 'a');
        await page.getByRole('region', { name: 'Question ' + q + ' Python program' }).waitFor();
        const program = editor(page);
        await program.waitFor();
        assert.deepEqual(await program.locator('.cm-line').allTextContents(), ['']);
        await program.fill('print(' + q + ' * int(input()))');
        await page.getByLabel('Standard input').fill('7');
        await pickPart(page, q, 'b');
        await responseBox(page, q).fill('answer for question ' + q);
      }
      await pickPart(page, 3, 'a');
      await page.getByRole('button', { name: 'Run', exact: true }).click();
      const output = page.getByRole('region', { name: 'Question 3 Python program' });
      await output.getByText('Output', { exact: true }).or(output.getByText(/could not start/i)).waitFor({ timeout: 45_000 });
      assert.equal(await output.getByText('21', { exact: true }).count(), 1, await output.innerText());
      await pickPart(page, 3, 'b');
      await responseBox(page, 3).waitFor();
      await page.reload();
      await responseBox(page, 3).waitFor();
      assert.equal(new URL(page.url()).searchParams.get('attempt'), id);
      assert.equal(new URL(page.url()).searchParams.get('question'), '3');
      assert.equal(new URL(page.url()).searchParams.get('part'), 'b');
      assert.equal(await responseBox(page, 3).inputValue(), 'answer for question 3');
      await pickPart(page, 3, 'a');
      assert.equal(await page.getByLabel('Standard input').inputValue(), '7');
      for (let q = 1; q <= 3; q++) {
        await pickPart(page, q, 'a');
        await page.getByRole('region', { name: 'Question ' + q + ' Python program' }).waitFor();
        await editor(page).waitFor();
        assert.equal(await editor(page).innerText(), 'print(' + q + ' * int(input()))');
        await pickPart(page, q, 'b');
        assert.equal(await responseBox(page, q).inputValue(), 'answer for question ' + q);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal(await page.getByRole('button', {name:'Check answer', exact:true}).count(), 0);
      let graded = false;
      const feedback = {verdict:'partial', feedback:'Which step supports your conclusion?'};
      await context.route('**/api/papers/feedback*', async route => {
        if (route.request().method() === 'POST') {
          assert.deepEqual(route.request().postDataJSON(), {id, part:'q3b'});
          graded = true;
        }
        await route.fulfill({json:{grade:graded ? feedback : null}});
      });
      await handIn(page);
      await askButton(home).waitFor();
      await page.getByRole('button', {name:'Check answer',exact:true}).click();
      await page.getByText(feedback.feedback,{exact:true}).waitFor();
      assert.equal(await mark(page).inputValue(), '');
      await mark(page).fill('2');
      await mark(page).press('Tab');
      await page.getByText('2 / 100', { exact: true }).waitFor();
      await page.reload();
      await mark(page).waitFor();
      assert.equal(await mark(page).inputValue(), '2');
      await page.getByText('Partly correct',{exact:true}).waitFor();
      await page.getByRole('group', { name: 'Submitted answer for question 3(b)' }).getByText('answer for question 3').waitFor();
      await page.getByRole('button', { name: 'Start another sitting' }).click();
      await editor(page).waitFor();
      assert.notEqual(new URL(page.url()).searchParams.get('attempt'), id);
      assert.deepEqual(await editor(page).locator('.cm-line').allTextContents(), ['']);
      assert.equal(new URL(page.url()).searchParams.get('part'), null);
    } finally { await context.close(); }
  });

  await t.test('written parts have independent runnable scratchpads and only answers are submitted', {
    skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a loopback Firestore emulator.'
  }, async () => {
    const account = 'paper-scratch-' + randomUUID();
    const context = await browser.newContext({ baseURL: origin, viewport: { width: 1366, height: 900 } });
    try {
      await addAccount(context, account);
      const page = await context.newPage();
      const id = await startPaper(page, 2025);
      const submitted = 'print("Official program")';
      const scratchCode = 'print(int(input()) * 3)';
      await editor(page).fill(submitted);
      await pickPart(page, 1, 'b');
      const answer = responseBox(page, 1);
      const scratch = page.getByRole('region', { name: 'Python scratchpad', exact: true });
      await answer.fill('My reasoning');
      const rules = page.locator('details').filter({ has: page.getByText('Question rules', { exact:true }) });
      await rules.locator('summary').click();
      await rules.getByText(/palindrome/i).first().waitFor();
      await rules.locator('summary').click();
      await editor(scratch).waitFor();
      const writing = page.getByRole('region', { name: 'Q1(b)', exact:true });
      const [left, right, answerArea, editorArea] = await Promise.all([writing.boundingBox(), scratch.boundingBox(), answer.boundingBox(), editor(scratch).boundingBox()]);
      const height = page.viewportSize().height;
      assert.ok(left.height > height * .55 && right.height > height * .55, 'both desktop panes use the available height');
      assert.ok(answerArea.height > height * .3 && editorArea.height > height * .3, 'both inputs leave space for a multiline solution');
      assert.ok(left.x + left.width <= right.x, 'side-by-side desktop workspace');
      assert.deepEqual(await editor(scratch).locator('.cm-line').allTextContents(), ['']);
      await editor(scratch).fill(scratchCode);
      await scratch.getByLabel('Standard input').fill('7');
      await scratch.getByRole('button', { name: 'Run' }).click();
      await scratch.getByText('21', { exact: true }).waitFor({ timeout:45_000 });
      assert.equal(await page.getByRole('button', {name:/^Ask/}).count(), 0);
      await pickPart(page, 1, 'c');
      await editor(scratch).waitFor();
      assert.deepEqual(await editor(scratch).locator('.cm-line').allTextContents(), ['']);
      assert.equal(await scratch.getByLabel('Standard input').inputValue(), '');
      await pickPart(page, 1, 'b');
      await answer.waitFor();
      await page.setViewportSize(phone.viewport);
      await page.reload();
      await answer.waitFor();
      assert.equal(await answer.inputValue(), 'My reasoning');
      const heading = await page.getByRole('heading', {name:'2025 paper'}).evaluate((node) => ({
        size:parseFloat(getComputedStyle(node).fontSize), width:node.offsetWidth, scroll:node.scrollWidth
      }));
      assert.ok(heading.size >= 22 && heading.size <= 30 && heading.scroll <= heading.width);
      assert.equal(await scratch.isVisible(), false);
      await page.getByRole('button', { name: 'Python scratchpad', exact:true }).click();
      await editor(scratch).waitFor();
      assert.equal(await answer.isVisible(), false);
      assert.equal(await editor(scratch).innerText(), scratchCode);
      assert.equal(await scratch.getByLabel('Standard input').inputValue(), '7');
      const overflow = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: innerWidth,
        outside: [...document.querySelectorAll('body *')].filter((node) => node.getBoundingClientRect().right > innerWidth + 1)
          .slice(0, 12).map((node) => node.tagName + '.' + node.className) }));
      assert.ok(overflow.width <= overflow.viewport, JSON.stringify(overflow));
      await pickPart(page, 1, 'a');
      await editor(page).waitFor();
      assert.equal(await editor(page).innerText(), submitted);
      await handIn(page);
      const result = await context.request.get('/api/papers/sitting?year=2025&id=' + id, {
        headers: { 'x-paper-account': account }
      });
      assert.equal(result.status(),200);
      assert.deepEqual((await result.json()).sitting.answers, { q1:submitted, q1b:'My reasoning' });
    } finally { await context.close(); }
  });

  await t.test('signed-in paper lock, hand-in and deadline use real Firestore across browser sessions', {
    skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a loopback Firestore emulator.'
  }, async () => {
    const account = 'paper-' + randomUUID();
    const context = await browser.newContext({ baseURL: origin });
    const otherDevice = await browser.newContext({ baseURL: origin });
    try {
      await Promise.all([addAccount(context, account), addAccount(otherDevice, account)]);
      const page = await context.newPage();
      const stale = await otherDevice.newPage();
      await stale.goto('/');
      await askButton(stale).waitFor();
      const attemptId = await startPaper(page, 2025);
      assert.ok(attemptId);
      const api = (action, extras = {}, id = attemptId) => context.request.post('/api/papers/sitting', {
        headers: { origin, 'x-paper-account': account }, data: { action, id, year: 2025, ...extras }
      });
      const askHeaders = { origin, 'x-ask-account': account };
      const threadId = randomUUID();
      async function assertAskLocked(request) {
        const thread = { action: 'new', scope: 'general', threadId };
        const pending = { page: 'practice', text: 'What next?', action: 'ask', scope: 'general', threadId, turnId: randomUUID() };
        const responses = await Promise.all([
          request.get('/api/tutor', { headers: askHeaders }),
          request.post('/api/tutor', { headers: askHeaders, data: pending }),
          request.get('/api/ask/threads?scope=general', { headers: askHeaders }),
          request.post('/api/ask/threads', { headers: askHeaders, data: thread })
        ]);
        assert.deepEqual(responses.map((res) => res.status()), [423,423,423,423]);
      }
      await assertAskLocked(stale.request);
      await stale.bringToFront();
      await stale.evaluate(() => window.dispatchEvent(new Event('focus')));
      await stale.getByRole('link', { name: 'Resume paper', exact: true }).waitFor();
      const fresh = await otherDevice.newPage();
      await fresh.goto('/');
      await fresh.getByRole('link', { name: 'Resume paper', exact: true }).waitFor();
      await assertAskLocked(fresh.request);
      assert.equal((await api('mark', { marks: { q1: 1 } })).status(), 409);
      const savedResponse = page.waitForResponse((res) => res.request().method() === 'POST' &&
        res.url().includes('/api/papers/sitting') && res.request().postDataJSON().action === 'save');
      await pickPart(page, 1, 'b');
      await responseBox(page, 1).fill('My answer');
      assert.equal((await savedResponse).status(), 200);
      await fresh.getByRole('link', { name: 'Resume paper', exact: true }).click();
      await pickPart(fresh, 1, 'b');
      assert.equal(await responseBox(fresh, 1).inputValue(), 'My answer');
      await handIn(page);
      const lateEdit = await api('save', { answers: { q1b: 'Late answer' } });
      assert.equal((await lateEdit.json()).sitting.answers.q1b, 'My answer');
      assert.equal((await stale.request.get('/api/ask/threads?scope=general', { headers: askHeaders })).status(), 200);
      await mark(page).fill('1');
      const markSaved = page.waitForResponse((res) => res.request().method() === 'POST' &&
        res.url().includes('/api/papers/sitting') && res.request().postDataJSON().action === 'mark');
      await mark(page).press('Tab');
      await markSaved;
      await fresh.reload();
      await mark(fresh).waitFor();
      assert.equal(await mark(fresh).inputValue(), '1');
      const nextId = randomUUID();
      assert.equal((await api('start', {}, nextId)).status(), 200);
      const { learnerDocument, getFirestore } = await server.ssrLoadModule('/src/lib/server/firestore.ts');
      const db = getFirestore();
      const record = learnerDocument(db, account);
      const deadline = Date.now() - 10_000;
      const batch = db.batch();
      batch.update(record.collection('paperSittings').doc(nextId), { startedAt: deadline - 3 * 3600_000, deadline });
      batch.update(record.collection('paperStatus').doc('active'), { deadline });
      await batch.commit();
      const timedOut = await api('save', { answers: { q1b: 'Too late' } }, nextId);
      const { sitting } = await timedOut.json();
      assert.equal(sitting.finishedAt, deadline);
      assert.equal(sitting.answers.q1b, undefined);
      await page.goto('/curriculum/papers/sit/2025?attempt=' + nextId);
      await page.getByText('Time is up', { exact: true }).waitFor();
      assert.equal(await editor(page).count(), 0);
    } finally { await Promise.all([context.close(), otherDevice.close()]); }
  });
  await t.test('a slow paper reopen keeps the header stable and offers retry', {
    skip: !emulator && 'Run against the local Firestore emulator to create a timed paper.'
  }, async () => {
    const account = 'paper-open-' + randomUUID();
    const year = 2024;
    const attempt = randomUUID();
    const context = await browser.newContext({ baseURL: origin, ...phone });
    const release = Promise.withResolvers();
    try {
      await addAccount(context, account);
      const started = await context.request.post('/api/papers/sitting', {
        headers: { origin, 'x-paper-account': account }, data: { action: 'start', id: attempt, year }
      });
      assert.equal(started.status(), 200);
      const page = await context.newPage();
      let attempts = 0;
      await page.route('**/api/papers/sitting?*', async (route) => {
        const url = new URL(route.request().url());
        if (url.searchParams.get('id') === attempt && ++attempts === 1) {
          await release.promise;
          await route.fulfill({ status: 503, json: { message: 'Could not open this paper. Try again.' } });
        } else {
          await route.continue();
        }
      });
      await page.goto('/curriculum/papers/sit/' + year + '?attempt=' + attempt, { waitUntil: 'domcontentloaded' });
      await page.getByText('Opening paper…', { exact: true }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      const title = page.getByRole('heading', { name: year + ' paper', exact: true });
      const pendingTitle = await title.boundingBox();
      assert.ok(pendingTitle);
      assert.equal(await page.getByRole('link', { name: 'Question paper', exact: true }).count(), 0);
      assert.equal(await page.getByRole('timer').count(), 0);
      assert.equal(await page.getByRole('button', { name: 'Start paper', exact: true }).count(), 0);
      assert.equal(await editor(page).count(), 0);
      assert.equal(await page.getByRole('link', { name: 'Official mark scheme', exact: true }).count(), 0);

      release.resolve();
      await page.getByText('Could not open this paper. Try again.', { exact: true }).waitFor();
      assert.deepEqual(await title.boundingBox(), pendingTitle);
      await page.getByRole('button', { name: 'Retry', exact: true }).click();
      await editor(page).waitFor();
      await page.getByRole('timer').waitFor();
      const readyTitle = await title.boundingBox();
      assert.ok(readyTitle);
      assert.ok(Math.abs(readyTitle.y - pendingTitle.y) <= 1, 'the heading keeps its vertical position');
      assert.ok(Math.abs(readyTitle.x - pendingTitle.x) <= 1, 'the heading keeps its horizontal position');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    } finally {
      release.resolve();
      await context.close();
    }
  });
});
