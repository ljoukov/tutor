import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { clickClientLink, resumeStudy, startAskFixture } from './ask-browser-fixture.mjs';

const first = '/practice/next-ticket';
const timer = (page) => page.getByLabel('Time on this problem', { exact: true });
const row = (page, label) => page.locator('dt').filter({ hasText: new RegExp('^' + label + '$') }).locator('xpath=following-sibling::dd');
const ready = (page) => timer(page).filter({ hasText: /\d:\d\d/ }).waitFor();

async function seconds(page) {
  await ready(page);
  return (await timer(page).innerText()).trim().split(':').reduce((total, part) => total * 60 + Number(part), 0);
}

async function openDetails(page) {
  await ready(page);
  if (!(await row(page, 'Active time').isVisible())) await timer(page).press('Enter');
  await row(page, 'Active time').waitFor();
}

function closeTo(actual, expected, tolerance = 1) {
  assert.ok(Math.abs(actual - expected) <= tolerance, 'Expected ' + expected + 's (±' + tolerance + 's), got ' + actual + 's');
}

async function fakeForeground(context) {
  // Headless Chrome cannot both model a tab switch reliably and expose a controllable clock.
  await context.addInitScript(() => {
    let visible = true;
    Object.defineProperty(document, 'hidden', { get: () => !visible });
    Object.defineProperty(document, 'visibilityState', { get: () => visible ? 'visible' : 'hidden' });
    document.hasFocus = () => visible;
    window.setPracticeForeground = (value) => {
      visible = value;
      window.dispatchEvent(new Event(visible ? 'focus' : 'blur'));
      document.dispatchEvent(new Event('visibilitychange'));
    };
  });
}

async function step(page, seconds) {
  // Preserve normal heartbeats while the practice page is being read.
  while (seconds > 0) {
    const n = Math.min(seconds, 20);
    await page.clock.fastForward(n * 1000);
    seconds -= n;
  }
}

async function startClock(page) {
  const base = new Date(Math.floor(Date.now() / 1000) * 1000 - 3600_000);
  await page.clock.install({ time: base });
  await page.clock.pauseAt(new Date(base.getTime() + 2000));
}

async function gatePythonWorker(context) {
  let nextWorker;
  await context.route('**/runtime/python-worker/*/runner.js', async (route) => {
    const held = nextWorker;
    nextWorker = undefined;
    if (held) {
      held.started.resolve();
      if (!await held.release.promise) {
        await route.abort('aborted').catch(() => {});
        return;
      }
    }
    await route.fulfill({ contentType: 'text/javascript', body: `
      self.onmessage = ({data}) => self.postMessage({type:'result',
        stdout: data.code.includes('+ 1') ? String(Number(data.input) + 1) : '0',
        stderr:'', failed:false, durationMs:0});
      self.postMessage({type:'ready'});
    ` });
  });
  return () => {
    const started = Promise.withResolvers(), release = Promise.withResolvers();
    nextWorker = { started, release };
    return { started: started.promise, finish: () => release.resolve(true), cancel: () => release.resolve(false) };
  };
}

function successfulBatch(response) {
  const request = response.request();
  if (response.ok() && request.method() === 'POST' && new URL(response.url()).pathname === '/api/activity') {
    return request.postDataJSON();
  }
}

function submissionResponse(passed) {
  return (response) => {
    const request = response.request();
    return request.method() === 'POST' && new URL(response.url()).pathname === '/api/progress' &&
      request.postDataJSON().passed === passed;
  };
}

test('time on each BIO problem', { timeout: 210_000, skip: !process.env.FIRESTORE_EMULATOR_HOST }, async (t) => {
  const app = await startAskFixture(t, { localFirestore: true });

  await t.test('time resumes after a failed submission and tracks revisions separately from time to first solve', async () => {
    const account = 'clock-evaluation-' + randomUUID();
    const { context, page, visit, reload } = await app.session(account);
    const changes = [];
    context.on('response', (response) => {
      const batch = successfulBatch(response);
      if (batch) changes.push(batch);
    });
    let pending;
    try {
      await fakeForeground(context);
      const holdWorker = await gatePythonWorker(context);
      await startClock(page);
      await visit(first);
      await ready(page);
      const editor = page.getByRole('textbox', { name: 'Python editor' });
      const run = page.getByRole('button', { name: 'Run', exact: true });
      const submit = page.getByRole('button', { name: 'Submit', exact: true });
      async function code(text) {
        await editor.focus();
        await page.keyboard.press('ControlOrMeta+a');
        await page.keyboard.insertText(text);
      }
      async function evaluate(button) {
        pending = holdWorker();
        await button.click();
        await pending.started;
        assert.equal(await timer(page).getAttribute('title'), 'Timer paused during evaluation');
        return seconds(page);
      }
      function finishEvaluation() {
        pending.finish();
        pending = undefined;
      }
      async function foreground(visible) {
        await page.evaluate((visible) => window.setPracticeForeground(visible), visible);
        if (visible) await resumeStudy(page);
      }

      await code('print(int(input()) + 1)');
      await step(page, 8);
      const beforeRun = await evaluate(run);
      await step(page, 12);
      closeTo(await seconds(page), beforeRun, 0);
      finishEvaluation();
      await page.getByText('1/1 examples passed', { exact: true }).waitFor();
      await step(page, 6);
      closeTo(await seconds(page), beforeRun + 6);
      await openDetails(page);
      assert.equal(await row(page, 'Interruptions').innerText(), '0');
      assert.equal(await row(page, 'Sessions').count(), 0);
      await timer(page).press('Escape');

      await code('print(0)');
      const rejectedRequest = page.waitForResponse(submissionResponse(false));
      const beforeRejected = await evaluate(submit);
      await step(page, 4);
      await foreground(false);
      await step(page, 11);
      await foreground(true);
      await step(page, 2);
      closeTo(await seconds(page), beforeRejected, 0);
      await code('print(1)');
      await step(page, 3);
      closeTo(await seconds(page), beforeRejected + 3, 0);
      assert.equal(await timer(page).getAttribute('title'), 'Time on this problem');
      assert.ok(await page.getByRole('button', { name: 'Stop', exact: true }).isVisible());
      finishEvaluation();
      await page.getByRole('status').getByText('Wrong output', { exact: true }).waitFor();
      assert.ok((await rejectedRequest).ok());
      await code('print(2)');
      await step(page, 6);
      closeTo(await seconds(page), beforeRejected + 9, 0);
      await openDetails(page);
      assert.equal(await row(page, 'To first solve').count(), 0);
      assert.match(await row(page, 'Interruptions').innerText(), /^1 · 11s$/);
      assert.equal(await row(page, 'Sessions').innerText(), '2');
      await timer(page).press('Escape');

      const beforeStopped = await evaluate(run);
      await step(page, 5);
      await page.getByRole('button', { name: 'Stop', exact: true }).click();
      pending.cancel();
      pending = undefined;
      await page.getByText('Run stopped.', { exact: true }).waitFor();
      await step(page, 5);
      closeTo(await seconds(page), beforeStopped + 5);

      await code('print(int(input()) + 1)');
      // Use real progress storage for the solve. The fixture acknowledges the earlier failed submission
      // so local recommendation dispatch cannot block the accepted attempt in the browser queue.
      await context.unroute('**/api/progress');
      const acceptedRequest = page.waitForResponse(submissionResponse(true));
      const beforeAccepted = await evaluate(submit);
      await step(page, 12);
      closeTo(await seconds(page), beforeAccepted, 0);
      finishEvaluation();
      const acceptedAt = Date.parse((await acceptedRequest).request().postDataJSON().recordedAt);
      await page.getByRole('button', { name: 'Dismiss award' }).press('Enter');
      // The dialog's asynchronous close handler restores focus. Wait for that before
      // sending Enter to the timer, or the keystroke can reopen the receipt.
      await page.getByRole('button', { name: 'Submission details' }).and(page.locator(':focus')).waitFor();
      closeTo(await seconds(page), beforeAccepted, 0);
      assert.equal(await timer(page).getAttribute('title'), 'Time on this problem');
      await openDetails(page);
      assert.equal(await row(page, 'To first solve').innerText(), beforeAccepted + 's');
      assert.equal(await row(page, 'After first solve').innerText(), '0s');
      await code('print(0)');

      const stayed = page.waitForResponse((response) => successfulBatch(response)?.slices.some((slice) =>
        slice.resource === 'next-ticket' && slice.to > acceptedAt && slice.mode !== 'away'));
      const returned = page.waitForResponse((response) => successfulBatch(response)?.events.some((event) =>
        event.kind === 'return' && event.resource === 'next-ticket' && event.at > acceptedAt));
      await Promise.all([returned, (async () => {
        await step(page, 6);
        await foreground(false);
        await stayed;
        await step(page, 11);
        await foreground(true);
        // Let the return upload complete before advancing past its 15s abort timeout.
        await page.clock.runFor(2_000);
        await page.evaluate(() => window.dispatchEvent(new Event('online')));
      })()]);
      await page.clock.runFor(20_000);
      closeTo(await seconds(page), beforeAccepted + 28, 0);
      await openDetails(page);
      assert.equal(await row(page, 'To first solve').innerText(), beforeAccepted + 's');
      assert.equal(await row(page, 'After first solve').innerText(), '28s');
      assert.equal(await row(page, 'Interruptions').innerText(), '2 · 22s');
      assert.equal(await row(page, 'Sessions').innerText(), '3');
      const beforeRetry = await evaluate(submit);
      await step(page, 5);
      closeTo(await seconds(page), beforeRetry, 0);
      finishEvaluation();
      await page.getByRole('status').getByText('Wrong output', { exact: true }).waitFor();
      await code('print(int(input()) + 2)');
      await step(page, 4);
      closeTo(await seconds(page), beforeRetry + 4, 0);
      assert.ok(changes.flatMap((batch) => batch.slices).some((slice) => slice.evaluating === true));
      const departures = changes.flatMap((batch) => batch.events).filter((event) => event.kind === 'interruption');
      assert.ok(departures.some((event) => event.at < acceptedAt), 'judging retains a genuine departure');
      assert.ok(departures.some((event) => event.at > acceptedAt), 'review retains a genuine departure');

      const persisted = await page.request.get('/api/activity/problem?questionId=next-ticket', {
        headers: { 'x-bio-progress-account': account }
      });
      assert.ok(persisted.ok());
      assert.equal((await persisted.json()).finishedAt, acceptedAt);
      await reload();
      await step(page, 12);
      closeTo(await seconds(page), beforeAccepted + 44, 0);
      assert.equal(await timer(page).getAttribute('title'), 'Time on this problem');
      await openDetails(page);
      assert.equal(await row(page, 'Interruptions').innerText(), '2 · 22s');
      assert.equal(await row(page, 'To first solve').innerText(), beforeAccepted + 's');
      assert.equal(await row(page, 'After first solve').innerText(), '44s');
    } finally {
      pending?.cancel();
      await context.close();
    }
  });

  await t.test('signed-in time survives refresh, pauses during idle reading and distinguishes 599s from 600s away', async () => {
    const { context, page } = await app.session('clock-' + randomUUID(), { width: 1410, height: 850 });
    try {
      await fakeForeground(context);
      const writes = [];
      context.on('response', (res) => {
        if (res.request().method() === 'POST' && new URL(res.url()).pathname === '/api/activity') writes.push(res.status());
      });
      await startClock(page);
      await page.goto(first);
      await ready(page);
      await step(page, 12);
      closeTo(await seconds(page), 12);
      await openDetails(page);
      assert.equal(await row(page, 'Interruptions').innerText(), '0');
      assert.equal(await row(page, 'Sessions').count(), 0);
      await timer(page).press('Escape');
      assert.equal(await row(page, 'Active time').isVisible(), false);
      assert.equal(await timer(page).evaluate((el) => el === document.activeElement), true);
      await page.reload();
      await ready(page);
      await step(page, 2);
      closeTo(await seconds(page), 14);
      await openDetails(page);
      assert.equal(await row(page, 'Interruptions').innerText(), '0', 'refresh should preserve continuity');
      await page.evaluate(() => window.setPracticeForeground(false));
      const beforeAway = await seconds(page);
      await page.clock.fastForward(599_000);
      closeTo(await seconds(page), beforeAway, 0);
      await page.evaluate(() => window.setPracticeForeground(true));
      await resumeStudy(page);
      await step(page, 3);
      await openDetails(page);
      assert.equal(await row(page, 'Interruptions').innerText(), '1 · 9m 59s');
      assert.equal(await row(page, 'Sessions').innerText(), '2');
      await page.evaluate(() => window.setPracticeForeground(false));
      await page.clock.fastForward(600_000);
      await page.evaluate(() => window.setPracticeForeground(true));
      await resumeStudy(page);
      await step(page, 2);
      await openDetails(page);
      assert.equal(await row(page, 'Interruptions').innerText(), '1 · 9m 59s');
      assert.equal(await row(page, 'Sessions').innerText(), '3');
      const beforeBriefBreak = await seconds(page);
      await page.evaluate(() => window.setPracticeForeground(false));
      await step(page, 2);
      await page.evaluate(() => window.setPracticeForeground(true));
      await step(page, 4);
      closeTo(await seconds(page), beforeBriefBreak, 0);
      await resumeStudy(page);
      await step(page, 2);
      closeTo(await seconds(page), beforeBriefBreak + 2, 0);
      await openDetails(page);
      assert.equal(await row(page, 'Sessions').innerText(), '4', 'even a brief screen interruption starts a new session');
      assert.equal(await row(page, 'Interruptions').innerText(), '2 · 10m 5s', 'time waiting at the gate also counts as away');
      const beforeIdle = await seconds(page);
      await step(page, 155);
      closeTo(await seconds(page) - beforeIdle, 120, 0);
      const afterIdle = await seconds(page);
      await step(page, 20);
      closeTo(await seconds(page), afterIdle, 0);
      assert.equal(await row(page, 'Sessions').innerText(), '4', 'quiet reading does not create another session');
      assert.ok(writes.length > 0 && writes.every((status) => status === 200), 'signed-in timing must reach Firestore: ' + writes);
    } finally { await context.close(); }
  });

  await t.test('other problems and a second tab keep separate time; written entry points share the same part', async () => {
    const { context, page: one } = await app.session('clock-' + randomUUID(), { width: 1450, height: 850 });
    try {
      await fakeForeground(context);
      await startClock(one);
      await one.goto(first);
      await ready(one);
      await step(one, 20);
      await clickClientLink(one, '/practice/longest-run');
      await one.clock.runFor(60);
      await one.waitForURL('**/practice/longest-run', {waitUntil: 'commit'});
      closeTo(await seconds(one), 0);
      await step(one, 7);
      closeTo(await seconds(one), 7);
      await clickClientLink(one, first);
      await one.clock.runFor(60);
      await one.waitForURL((url) => url.pathname === first, {waitUntil: 'commit'});
      await step(one, 2);
      closeTo(await seconds(one), 22);
      await openDetails(one);
      assert.equal(await row(one, 'Interruptions').innerText(), '1 · 7s');
      await one.evaluate(() => window.setPracticeForeground(false));
      const two = await context.newPage();
      await two.goto(first);
      await ready(two);
      await step(two, 20);
      closeTo(await seconds(two), 42);
      await two.evaluate(() => window.setPracticeForeground(false));
      // Restore Chrome's actual active tab as well as the controllable clock's visibility.
      // Otherwise a later navigation can dispatch a trusted blur from the background tab.
      await one.bringToFront();
      await one.evaluate(() => window.setPracticeForeground(true));
      await resumeStudy(one);
      await step(one, 4);
      closeTo(await seconds(one), 46);
      await one.goto('/curriculum?written=paper-2022-q1b');
      await ready(one);
      await step(one, 6);
      closeTo(await seconds(one), 6);
      await one.goto('/curriculum/papers?written=paper-2022-q1b');
      await ready(one);
      await step(one, 4);
      closeTo(await seconds(one), 10);
      await one.goto('/text/paper-2022-q1b');
      await ready(one);
      await step(one, 3);
      closeTo(await seconds(one), 13);
      await one.goto('/text/paper-2022-q1c');
      closeTo(await seconds(one), 0);
    } finally { await context.close(); }
  });

  await t.test('phone toolbar stays readable and keeps elapsed time out of overview and timed paper pages', async () => {
    const { context, page } = await app.session('clock-mobile-' + randomUUID(), { width: 375, height: 812 });
    try {
      await page.goto('/');
      assert.equal(await timer(page).count(), 0);
      await page.goto(first);
      await ready(page);
      const bounds = await timer(page).boundingBox();
      assert.ok(bounds.width >= 44 && bounds.height >= 44);
      await timer(page).tap();
      const detail = row(page, 'Active time');
      await detail.waitFor();
      assert.ok(await detail.evaluate((el) => {
        const box = el.closest('dl').getBoundingClientRect();
        return box.left >= 0 && box.right <= innerWidth;
      }));
      await page.getByRole('heading', { name: 'Next ticket', exact: true }).tap();
      assert.equal(await detail.isVisible(), false);
      await page.goto('/curriculum/papers/sit/2026');
      await page.getByRole('button', { name: 'Start paper' }).click();
      await page.getByRole('timer').waitFor();
      assert.equal(await timer(page).count(), 0);
    } finally { await context.close(); }
  });

  await t.test('long-running problems still tick each second and show both parts of active time', async () => {
    for (const [width, colorScheme] of [[320,'dark'], [1280,'light']]) {
      const { context, page, visit } = await app.session('long-clock-' + randomUUID(), { width, height: 812 });
      const history = Promise.withResolvers();
      try {
        const day = Math.floor(Date.now() / 86400000) - 4;
        const start = day * 86400;
        const end = start + 36061;
        const finishedAt = (start + 3631) * 1000;
        await context.route('**/api/activity/problem?*', async route => {
          await history.promise;
          await route.fulfill({json:{
            finishedAt,
            days: [{day, first:start, last:end, sessions:1, interruptions:0, interruptionSeconds:0, engagedSeconds:end-start}],
            detail: [{day, present:[[start,end]], engaged:[[start,end]]}]
          }});
        });
        await page.emulateMedia({ colorScheme });
        await page.addInitScript(() => {
          window.timerShifts = [];
          new PerformanceObserver(list => window.timerShifts.push(...list.getEntries().filter(entry =>
            !entry.hadRecentInput && entry.sources.some(({node}) => node instanceof Element && node.closest('.app > header')))))
            .observe({type:'layout-shift', buffered:true});
        });
        await startClock(page);
        await visit(first);
        await page.evaluate(() => document.fonts.ready);
        const positions = () => page.locator('.app > header .controls > *').evaluateAll(nodes =>
          nodes.map(node => [node.offsetLeft, node.offsetWidth]));
        const pending = await positions();
        await page.evaluate(() => { window.timerShifts = []; });
        history.resolve();
        await ready(page);
        await step(page, 2);
        assert.equal(await timer(page).innerText(), '10:01:03');
        assert.deepEqual(await positions(), pending);
        assert.equal(await page.evaluate(() => window.timerShifts.length), 0);
        await openDetails(page);
        await step(page, 1);
        assert.equal(await timer(page).innerText(), '10:01:04');
        assert.equal(await row(page, 'To first solve').innerText(), '1h 0m 31s');
        assert.equal(await row(page, 'After first solve').innerText(), '9h 0m 33s');
        for (const part of [page.locator('.app > header .controls'), page.locator('.time-detail')]) {
          const box = await part.boundingBox();
          assert.ok(box && box.x >= 0 && box.x + box.width <= width, JSON.stringify(box));
        }
        if (process.env.BIO_SCREEN_SHOTS) await page.screenshot({ path: process.env.BIO_SCREEN_SHOTS + '/time-' + width + '.png' });
      } finally { history.resolve(); await context.close(); }
    }
  });

  await t.test('signed historical time renders only for its owner after an account switch', async () => {
    const { page, context, visit, reload, switchAccount } = await app.session('time-owner');
    try {
      const owners = [];
      await context.route('**/api/activity', (route) => route.fulfill({ json: { ok: true } }));
      await context.route('**/api/activity/problem?**', (route) => {
        const owner = route.request().headers()['x-bio-progress-account'];
        owners.push(owner);
        const first = Math.floor(Date.UTC(2026, 1, 1) / 1000), day = Math.floor(first / 86_400);
        return route.fulfill({ json: { detail: [], days: owner === 'time-owner' ? [{ day, first, last: first + 88,
          sessions: 1, interruptions: 0, interruptionSeconds: 0, engagedSeconds: 88 }] : [] } });
      });
      await visit(first);
      closeTo(await seconds(page), 88, 2);
      await switchAccount('time-other-owner');
      await reload();
      closeTo(await seconds(page), 0, 2);
      assert.ok(owners.includes('time-owner') && owners.includes('time-other-owner'));
    } finally { await context.close(); }
  });
});
