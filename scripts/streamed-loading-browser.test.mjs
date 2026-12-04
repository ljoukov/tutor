import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('BIO paints the home shell before paper status and gives feedback on slow navigation', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST && 'Requires a loopback Firestore emulator.',
  timeout: 90_000
}, async (t) => {
  const app = await startAskFixture(t, { localFirestore: true });
  const account = 'slow-paper-' + randomUUID();
  const { getFirestore, learnerDocument } = await app.loadModule('/src/lib/server/firestore.ts');
  const db = getFirestore();
  t.after(() => db.terminate());
  const active = learnerDocument(db, account).collection('paperStatus').doc('active');
  const docPrototype = Object.getPrototypeOf(active);
  const originalGet = docPrototype.get;
  const releaseStatus = Promise.withResolvers();
  const waitingForStatus = Promise.withResolvers();
  const releaseStaleStatus = Promise.withResolvers();
  const waitingForStaleStatus = Promise.withResolvers();
  let hold = { release: releaseStatus, ready: waitingForStatus };
  docPrototype.get = async function (...args) {
    const snapshot = await originalGet.apply(this, args);
    if (hold && this.path === active.path) {
      const { release, ready } = hold;
      hold = null;
      ready.resolve();
      await release.promise;
    }
    return snapshot;
  };

  const { page, context } = await app.session(account, { width: 390, height: 844 }, 'Example');
  const releaseNavigation = Promise.withResolvers();
  try {
    await page.goto('/', { waitUntil: 'commit', timeout: 15_000 });
    await page.getByRole('heading', { name: 'BIO practice', exact: true }).waitFor();
    await waitingForStatus.promise;
    const destinations = page.getByRole('navigation', { name: 'Practice destinations' });
    const browse = destinations.getByRole('link', { name: 'Browse topics' });
    await browse.waitFor();
    await page.getByRole('status', { name: 'Finding your next problem' }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Ask', exact: true }).count(), 0);
    assert.equal(await page.getByRole('link', { name: 'Start practice', exact: true }).count(), 0);
    await page.evaluate(() => document.fonts.ready);
    if (process.env.BIO_STREAMING_SCREENSHOT) await page.screenshot({ path: process.env.BIO_STREAMING_SCREENSHOT });
    const before = await browse.boundingBox();

    releaseStatus.resolve();
    await page.getByRole('link', { name: 'Start practice', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Ask', exact: true }).waitFor();
    const after = await browse.boundingBox();
    assert.ok(Math.abs(before.y - after.y) <= 1, 'next-problem loading preserves the position of Home navigation');
    await context.route((url) => url.pathname === '/curriculum/__data.json', async (route) => {
      await releaseNavigation.promise;
      await route.continue();
    });
    await browse.click();
    const progress = page.getByRole('progressbar', { name: 'Loading page' });
    await progress.waitFor();
    assert.equal(await page.getByRole('heading', { name: 'BIO practice', exact: true }).isVisible(), true);
    releaseNavigation.resolve();
    await page.getByRole('heading', { name: 'Explore', exact: true }).waitFor();
    await progress.waitFor({ state: 'hidden' });

    hold = { release: releaseStaleStatus, ready: waitingForStaleStatus };
    await Promise.all([
      page.waitForResponse((response) => new URL(response.url()).pathname === '/api/progress'),
      page.goto('/', { waitUntil: 'commit' })
    ]);
    await waitingForStaleStatus.promise;
    const id = randomUUID();
    const started = await page.request.post(app.origin + '/api/papers/sitting', {
      headers: { origin: app.origin, 'x-paper-account': account },
      data: { action: 'start', year: 2024, id }
    });
    assert.equal(started.status(), 200);
    const { sitting } = await started.json();
    await page.evaluate(({ account, sitting }) => {
      localStorage.setItem('bio:paper:active:' + encodeURIComponent(account), JSON.stringify({
        id: sitting.id, year: sitting.year, deadline: sitting.deadline
      }));
      window.dispatchEvent(new Event('bio-paper-change'));
    }, { account, sitting });
    await page.getByRole('link', { name: 'Resume sitting', exact: true }).waitFor();
    const rechecked = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/papers/sitting');
    releaseStaleStatus.resolve();
    await rechecked;
    assert.equal(await page.getByRole('button', { name: 'Ask', exact: true }).count(), 0);
    await page.getByRole('link', { name: 'Resume sitting', exact: true }).waitFor();
  } finally {
    releaseStatus.resolve();
    releaseStaleStatus.resolve();
    releaseNavigation.resolve();
    docPrototype.get = originalGet;
    await context.close();
  }
});
