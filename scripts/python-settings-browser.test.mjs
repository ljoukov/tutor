import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('profile defaults to Cloud and a saved browser choice runs on the device', { timeout: 60_000 }, async (t) => {
  const app = await startAskFixture(t);
  const learner = 'learner-python-settings';
  const secondLearner = 'different-python-settings';
  const { page, context, visit, reload, switchAccount } = await app.session(learner, { width: 390, height: 844 });
  t.after(() => context.close());
  const firstRead = Promise.withResolvers();
  t.after(() => firstRead.resolve());
  const cloudRun = Promise.withResolvers();
  const emptyTimingRun = Promise.withResolvers();
  t.after(() => { cloudRun.resolve(); emptyTimingRun.resolve(); });
  const localWorker = Promise.withResolvers();
  const settings = new Map();
  const runs = [];
  let saveCount = 0;
  let browserWorkers = 0;
  await context.route('**/api/settings', async (route) => {
    const request = route.request();
    const account = request.headers()['x-bio-python-account'];
    assert.ok(account === learner || account === secondLearner);
    if (request.method() === 'PUT') {
      assert.equal(account, learner);
      assert.deepEqual(request.postDataJSON(), { runtime: 'browser' });
      if (++saveCount === 1) return route.fulfill({ status: 503, json: {} });
      settings.set(account, 'browser');
    }
    await firstRead.promise;
    return route.fulfill({ json: { runtime: settings.get(account) ?? 'daytona', daytonaAvailable: true } });
  });
  await context.route('**/api/python/run', async (route) => {
    const request = route.request();
    assert.equal(request.headers()['x-bio-python-account'], learner);
    const { code, cases } = request.postDataJSON();
    assert.equal(code, 'print(int(input()) + 1)');
    assert.ok(cases.length > 0);
    const firstRun = runs.length === 0;
    runs.push(code);
    await (firstRun ? cloudRun.promise : emptyTimingRun.promise);
    if (firstRun) await delay(360);
    return route.fulfill({
      ...(firstRun && { headers: { 'server-timing': 'other;dur=999999, bio-python;dur=250' } }),
      json: {
        startupMs: firstRun ? 134 : 0,
        results: cases.map(({ output }, index) => ({
          status: 'passed', stdout: output + '\n', stderr: '', durationMs: firstRun && index === 0 ? 65 : 0
        }))
      }
    });
  });
  await context.route('**/runtime/python-worker/*/runner.js', (route) => {
    browserWorkers++;
    localWorker.resolve();
    return route.continue();
  });

  async function open() {
    const avatar = page.getByLabel(new RegExp('^Account for '));
    await avatar.click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await dialog.waitFor();
    return { dialog, avatar };
  }

  await visit('/practice/next-ticket');
  const { dialog, avatar } = await open();
  const loading = dialog.getByText('Loading settings…', { exact: true });
  await loading.waitFor();
  firstRead.resolve();
  await loading.waitFor({ state: 'hidden' });
  assert.equal(await dialog.getByRole('radio', { name: 'Cloud', exact: true }).isChecked(), true);
  assert.equal(await dialog.getByText(/daytona/i).count(), 0);
  const bounds = await dialog.boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 390);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await page.waitForFunction((label) => document.activeElement?.getAttribute('aria-label') === label,
    await avatar.getAttribute('aria-label'));

  await page.getByRole('group', { name: 'Workspace view' }).getByRole('button', { name: 'Code' }).click();
  const editor = page.getByRole('textbox', { name: 'Python editor' });
  await editor.focus();
  await page.keyboard.insertText('print(int(input()) + 1)');
  const run = page.getByRole('button', { name: 'Run', exact: true });
  const passed = page.getByText(/^\d+\/\d+ examples passed$/);
  const timings = page.getByLabel('Python timings', { exact: true });
  const network = timings.getByText('Network', { exact: true });
  const timingValue = (label) => timings.getByText(label, { exact: true }).locator('..').locator('dd');
  await run.evaluate((button) => button.addEventListener('click', () => performance.mark('cloud-run-click'), { capture: true, once: true }));
  await run.click();
  await page.getByText('Running in the cloud…', { exact: true }).waitFor();
  cloudRun.resolve();
  await passed.waitFor();
  assert.equal(runs.length, 1);
  assert.equal(browserWorkers, 0);
  assert.equal(await timingValue('Startup').innerText(), '134 ms');
  assert.equal(await timingValue('Run').innerText(), '65 ms');
  const networkLabel = await timingValue('Network').innerText();
  const parsed = /^(\d+(?:\.\d+)?) (ms|s)$/.exec(networkLabel);
  assert.ok(parsed, `Expected a network duration, got ${networkLabel}`);
  const networkMs = Number(parsed[1]) * (parsed[2] === 's' ? 1_000 : 1);
  const elapsedMs = await page.evaluate(() => performance.measure('cloud-run-result', 'cloud-run-click').duration);
  assert.ok(networkMs > 0 && networkMs < elapsedMs - 150, `Expected the network share of ${elapsedMs} ms, got ${networkLabel}`);

  await run.click();
  await page.getByText('Running in the cloud…', { exact: true }).waitFor();
  assert.equal(await timings.count(), 0);
  emptyTimingRun.resolve();
  await passed.waitFor();
  assert.equal(await timings.count(), 0);

  await open();
  await dialog.getByRole('radio', { name: 'This browser' }).check();
  const save = dialog.getByRole('button', { name: 'Save', exact: true });
  await save.click();
  await dialog.getByText('Couldn’t save the setting. Try again.').waitFor();
  await save.click();
  await dialog.waitFor({ state: 'hidden' });
  await run.click();
  await localWorker.promise;
  await passed.waitFor();
  await timings.getByText('Startup', { exact: true }).waitFor();
  assert.equal(await network.count(), 0);
  assert.equal(runs.length, 2);
  assert.ok(browserWorkers > 0);

  await reload();
  await open();
  assert.equal(await dialog.getByRole('radio', { name: 'This browser' }).isChecked(), true);
  await switchAccount(secondLearner);
  await reload();
  await open();
  await dialog.getByText('Loading settings…').waitFor({ state: 'hidden' });
  assert.equal(await dialog.getByRole('radio', { name: 'Cloud', exact: true }).isChecked(), true);
});

test('settings endpoint validates session, origin and account and merges a saved choice', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST && 'Requires a loopback Firestore emulator.'
}, async (t) => {
  const app = await startAskFixture(t, { localFirestore: true, daytonaConfigured: true });
  const { getFirestore, learnerDocument } = await app.loadModule('/src/lib/server/firestore.ts');
  const db = getFirestore();
  t.after(() => db.terminate());
  const account = randomUUID();
  const other = randomUUID();
  const { context, switchAccount } = await app.session(account);
  t.after(() => context.close());
  const doc = learnerDocument(db, account);
  await doc.set({ settings: { existingOption: true } });
  const url = app.origin + '/api/settings';
  const headers = { origin: app.origin, 'x-bio-python-account': account };

  assert.equal((await fetch(url, { headers })).status, 401);
  assert.deepEqual(await (await context.request.get(url, { headers })).json(), { runtime: 'daytona', daytonaAvailable: true });
  assert.equal((await context.request.put(url, { headers: { ...headers, origin: 'https://example.test' }, data: { runtime: 'browser' } })).status(), 403);
  assert.equal((await context.request.put(url, { headers: { ...headers, 'x-bio-python-account': other }, data: { runtime: 'browser' } })).status(), 409);
  assert.equal((await context.request.put(url, { headers, data: { runtime: 'unexpected' } })).status(), 400);
  const saved = await context.request.put(url, { headers, data: { runtime: 'browser' } });
  assert.equal(saved.status(), 200);
  assert.match(saved.headers()['cache-control'], /private.*no-store/);
  assert.deepEqual((await doc.get()).get('settings'), { existingOption: true, pythonRuntime: 'browser' });
  assert.deepEqual(await (await context.request.get(url, { headers })).json(), { runtime: 'browser', daytonaAvailable: true });
  await switchAccount(other);
  assert.equal((await context.request.get(url, { headers })).status(), 409);
  assert.deepEqual(await (await context.request.get(url, { headers: { 'x-bio-python-account': other } })).json(), { runtime: 'daytona', daytonaAvailable: true });
});
