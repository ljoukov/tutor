import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { startAskFixture } from './ask-browser-fixture.mjs';

const first = '/practice/next-ticket';
const timer = (page) => page.getByLabel('Time on this problem', { exact: true });
const row = (page, label) => page.locator('dt').filter({ hasText: new RegExp('^' + label + '$') }).locator('xpath=following-sibling::dd');
const ready = (page) => timer(page).filter({ hasText: /\d:\d\d/ }).waitFor();

async function seconds(page) {
  await ready(page);
  const [minutes, secs] = (await timer(page).innerText()).trim().split(':').map(Number);
  return minutes * 60 + secs;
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

test('time on each BIO problem', { timeout: 210_000, skip: !process.env.FIRESTORE_EMULATOR_HOST }, async (t) => {
  const app = await startAskFixture(t, { localFirestore: true });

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
      await step(page, 3);
      assert.equal(await row(page, 'Interruptions').innerText(), '1 · 9m 59s');
      assert.equal(await row(page, 'Sessions').count(), 0);
      await page.evaluate(() => window.setPracticeForeground(false));
      await page.clock.fastForward(600_000);
      await page.evaluate(() => window.setPracticeForeground(true));
      await step(page, 2);
      assert.equal(await row(page, 'Interruptions').innerText(), '1 · 9m 59s');
      assert.equal(await row(page, 'Sessions').innerText(), '2');
      const beforeIdle = await seconds(page);
      await step(page, 155);
      closeTo(await seconds(page) - beforeIdle, 118);
      const afterIdle = await seconds(page);
      await step(page, 20);
      closeTo(await seconds(page), afterIdle, 0);
      assert.equal(await row(page, 'Sessions').innerText(), '2', 'quiet reading does not create another session');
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
      const next = one.getByRole('link', { name: 'Next problem', exact: true });
      const nextUrl = new URL(await next.getAttribute('href'), one.url());
      await next.evaluate((link) => link.click());
      await one.clock.runFor(60);
      await one.waitForURL(nextUrl.href, {waitUntil: 'commit'});
      closeTo(await seconds(one), 0);
      await step(one, 7);
      closeTo(await seconds(one), 7);
      await one.getByRole('link', { name: 'Previous problem', exact: true }).evaluate((link) => link.click());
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
      await one.evaluate(() => window.setPracticeForeground(true));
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
