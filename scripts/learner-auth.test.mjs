import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import appPackage from '../package.json' with { type: 'json' };
import { startAskFixture } from './ask-browser-fixture.mjs';

const { version } = appPackage;

test('learner Google entry, deep links and sign-out', { timeout: 90_000 }, async (t) => {
  const commit = '0123456789abcdef0123456789abcdef01234567';
  const previousCommit = process.env.VERCEL_GIT_COMMIT_SHA;
  process.env.VERCEL_GIT_COMMIT_SHA = commit;
  t.after(() => {
    if (previousCommit === undefined) delete process.env.VERCEL_GIT_COMMIT_SHA;
    else process.env.VERCEL_GIT_COMMIT_SHA = previousCommit;
  });
  const app = await startAskFixture(t);
  const providerCalls = [];
  const send = globalThis.fetch;
  const rest = 'https://identitytoolkit.googleapis.com/v1/';
  t.mock.method(globalThis, 'fetch', (input, init) => {
    const url = String(input?.url ?? input);
    if (!url.startsWith(rest)) return send(input, init);
    const body = JSON.parse(init.body);
    assert.equal(init.headers['x-goog-api-key'], 'browser-test');
    providerCalls.push(body);
    if (url === rest + 'accounts:createAuthUri') {
      assert.equal(body.continueUri, app.origin + '/auth/continue');
      assert.equal(body.providerId, 'google.com');
      return Response.json({ authUri: 'https://accounts.google.com/o/oauth2/auth?state=' + randomUUID(), sessionId: randomUUID() });
    }
    assert.equal(url, rest + 'accounts:signInWithIdp');
    return Response.json({
      localId: 'outside-any-allowlist', providerId: 'google.com', email: 'new-account@example.test',
      emailVerified: true, displayName: 'New Account', idToken: 'test-provider-response'
    });
  });
  const get = (path, cookie = '') => send(app.origin + path, { redirect: 'manual', headers: { cookie } });
  const target = '/text/paper-2022-q1b?from=papers&panel=ask';
  const destination = target + '#my-answer';
  async function begin(returnTo) {
    const response = await get('/auth/start?' + new URLSearchParams({ returnTo }));
    assert.equal(response.status, 303);
    const authorization = new URL(response.headers.get('location'));
    assert.equal(authorization.origin, 'https://accounts.google.com');
    const state = authorization.searchParams.get('state');
    const flow = response.headers.getSetCookie().find((cookie) => cookie.startsWith('bio_login=')).split(';')[0];
    return { state, flow };
  }

  await t.test('the gate keeps written question and Ask destinations and returns private page-data redirects', async () => {
    const html = await get(target);
    const next = '/welcome?' + new URLSearchParams({ returnTo: target });
    assert.equal(html.status, 303);
    assert.equal(html.headers.get('location'), next);
    const data = await get('/text/paper-2022-q1b/__data.json?from=papers&panel=ask');
    assert.deepEqual(await data.json(), { type: 'redirect', status: 303, location: next });
    assert.match(data.headers.get('cache-control'), /private.*no-store/);
    const expired = await get('/api/session', 'bio_session=invalid');
    assert.equal(expired.status, 401);
    assert.equal((await expired.json()).error, 'signed_out');
    assert.equal(providerCalls.length, 0);
  });

  await t.test('OAuth cancellation preserves the desired page; callback state is checked before any account exchange', async () => {
    const { state, flow } = await begin(target);
    const before = providerCalls.length;
    const bad = await get('/auth/continue?state=unrelated&code=test', flow);
    assert.equal(bad.status, 400);
    const response = await get('/auth/continue?' + new URLSearchParams({ state, error: 'access_denied' }), flow);
    assert.equal(response.headers.get('location'), '/welcome?' + new URLSearchParams({ returnTo: target }));
    assert.equal(providerCalls.length, before);
  });

  await t.test('external and authentication destinations fall back to Practice', async () => {
    for (const returnTo of ['//outside.example', 'https://outside.example', '/auth/logout', '/welcome', '/api/session', '/supervisor']) {
      const { state, flow } = await begin(returnTo);
      const response = await get('/auth/continue?' + new URLSearchParams({ state, error: 'access_denied' }), flow);
      assert.equal(response.headers.get('location'), '/welcome', returnTo);
    }
  });

  await t.test('the account menu shows the compiled build and copies time-stamped account details', async () => {
    const { page, context, visit } = await app.session('copy-account-test', { width: 390, height: 844 }, 'Copy Account');
    try {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: app.origin });
      const copiedAt = '2030-04-03T14:23:01.000Z';
      await page.clock.setFixedTime(new Date(copiedAt));
      await visit('/');
      await page.getByLabel('Account for Copy Account', { exact: true }).click();
      const build = page.locator('meta[name="application-build-time"]');
      const builtAt = await build.getAttribute('content');
      assert.equal(new Date(builtAt).toISOString(), builtAt);
      assert.notEqual(builtAt, copiedAt);
      assert.equal(await page.locator('meta[name="application-version"]').getAttribute('content'), version);
      assert.equal(await page.locator('meta[name="application-commit"]').getAttribute('content'), commit);
      const footer = page.getByText('v' + version + ' · Built', { exact: false });
      await footer.waitFor();
      assert.equal(await footer.locator('time').getAttribute('datetime'), builtAt);
      assert.equal(await footer.locator('code').innerText(), commit.slice(0, 7));
      const copy = page.getByRole('button', { name: 'Copy account details for Copy Account' });
      await copy.click();
      await page.getByText('Copied to clipboard', { exact: true }).waitFor({ state: 'attached' });
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), [
        'Name: Copy Account',
        'Email: copy-account-test@example.test',
        'User ID: copy-account-test',
        'BIO version: v' + version,
        'Commit: ' + commit,
        'Built (UTC): ' + builtAt,
        'Copied at (UTC): ' + copiedAt
      ].join('\n'));
      await page.evaluate(() => {
        Object.defineProperty(navigator.clipboard, 'writeText', {
          value: async () => { throw new DOMException('Testing browser denial', 'NotAllowedError'); }
        });
      });
      await copy.click();
      await page.getByText('Couldn’t copy. Try again.', { exact: true }).waitFor();
      assert.ok(await copy.isEnabled());
    } finally {
      await context.close();
    }
  });

  await t.test('the phone toolbar keeps the avatar, timer, execution and Ask controls accessible', async () => {
    const { context, page, visit } = await app.session('phone-account-menu', { width: 320, height: 700 });
    try {
      await visit('/practice/next-ticket');
      const account = page.getByLabel('Account for phone-account-menu', { exact: true });
      const controls = [page.getByLabel('BIO navigation'), page.getByLabel('Time on this problem', { exact: true }),
        page.getByRole('link', { name: /View progress/ }), page.getByRole('button', { name: 'Exit fullscreen', exact: true }),
        page.getByRole('button', { name: 'Ask', exact: true }), account];
      let end = 0;
      for (const control of controls) {
        const rect = await control.boundingBox();
        assert.ok(rect && rect.x >= end - 1 && rect.x + rect.width <= 321, control + ': ' + JSON.stringify({ end, rect }));
        end = rect.x + rect.width;
      }
      const workspace = page.getByRole('group', { name: 'Workspace view' });
      assert.ok(await workspace.getByRole('button', { name: 'Run', exact: true }).isVisible());
      assert.ok(await workspace.getByRole('button', { name: 'Submit', exact: true }).isVisible());
      await account.click();
      const menu = account.locator('..');
      assert.equal(await menu.getByText('phone-account-menu@example.test').isVisible(), true);
      await menu.getByRole('button', { name: 'Log out' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
      assert.equal(await page.getByRole('heading', { name: 'Next ticket', exact: true }).isVisible(), true);
    } finally { await context.close(); }
  });

  await t.test('phone profile appearance follows the system, persists overrides and restores keyboard focus', async () => {
    const { context, page, visit, reload } = await app.session('appearance', { width: 320, height: 700 });
    try {
      const account = page.getByLabel('Account for appearance', { exact: true });
      const appearance = page.locator('summary[aria-label="Appearance"]');
      const radio = (name) => page.getByRole('radio', { name, exact: true });
      const background = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
      const favicon = (theme) => page.locator(`link[rel="icon"][href$="/bio-tab-${theme}.png"]`).waitFor({ state: 'attached' });
      await page.emulateMedia({ colorScheme: 'light' });
      await visit('/progress');
      await favicon('light');
      assert.equal(await appearance.count(), 1);
      assert.equal(await appearance.isVisible(), false);
      const light = await background();
      await account.click();
      await appearance.click();
      assert.equal(await radio('System').isChecked(), true);
      const bounds = await appearance.locator('..').boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 320);
      await radio('System').focus();
      await page.keyboard.press('ArrowDown');
      assert.equal(await radio('Light').isChecked(), true);
      await page.keyboard.press('ArrowDown');
      assert.equal(await radio('Dark').isChecked(), true);
      const dark = await background();
      assert.notEqual(dark, light);
      await favicon('dark');
      await page.keyboard.press('Escape');
      assert.equal(await radio('Dark').isVisible(), false);
      assert.equal(await appearance.evaluate((element) => element === document.activeElement), true);
      await page.keyboard.press('Escape');
      assert.equal(await appearance.isVisible(), false);
      assert.equal(await account.evaluate((element) => element === document.activeElement), true);
      await reload();
      assert.equal(await background(), dark);
      await favicon('dark');
      await account.click();
      await appearance.click();
      assert.equal(await radio('Dark').isChecked(), true);
      await appearance.locator('..').getByText('System', { exact: true }).click();
      assert.equal(await background(), light);
      await favicon('light');
      await page.emulateMedia({ colorScheme: 'dark' });
      assert.equal(await background(), dark);
      await favicon('dark');
      await page.touchscreen.tap(5, 640);
      assert.equal(await appearance.isVisible(), false);
      await account.click();
      assert.equal(await radio('System').isVisible(), false);
      await appearance.click();
      await appearance.locator('..').getByText('Light', { exact: true }).click();
      assert.equal(await background(), light);
      await favicon('light');
    } finally { await context.close(); }
  });

  await t.test('a verified new account gets its original deep link; signing out closes both browser tabs', async () => {
    const { state, flow } = await begin(destination);
    const response = await get('/auth/continue?' + new URLSearchParams({ state, code: 'test' }), flow);
    assert.equal(response.headers.get('location'), destination);
    const session = response.headers.getSetCookie().find((cookie) => cookie.startsWith('bio_session='));
    assert.match(session, /HttpOnly/i);
    const value = session.slice('bio_session='.length).split(';')[0];
    const current = await get('/api/session', 'bio_session=' + value);
    assert.deepEqual(await current.json(), { id: 'outside-any-allowlist' });
    assert.equal((await get('/welcome', 'bio_session=' + value)).headers.get('location'), '/');

    const context = await app.browser.newContext({ baseURL: app.origin });
    t.after(() => context.close());
    await context.addCookies([{ name: 'bio_session', value, httpOnly: true, url: app.origin }]);
    const first = await context.newPage();
    const other = await context.newPage();
    // The native account menu opens before hydration. Both the confirmation
    // dialog and the other tab's sign-out listener need the client running.
    await Promise.all([first, other].map(tab => Promise.all([
      tab.waitForResponse(res => new URL(res.url()).pathname === '/api/progress'),
      tab.goto('/progress')
    ])));
    await first.getByRole('heading', { name: 'Progress', exact: true }).waitFor();
    await other.getByRole('heading', { name: 'Progress', exact: true }).waitFor();
    const account = first.getByLabel('Account for New Account', { exact: true });
    const logout = first.getByRole('button', { name: 'Log out', exact: true });
    const confirm = first.getByRole('dialog', { name: 'Log out?' });
    assert.equal(await logout.isVisible(), false);
    await account.focus();
    await first.keyboard.press('Enter');
    assert.equal(await account.locator('..').getByText('New Account', { exact: true }).isVisible(), true);
    assert.equal(await account.locator('..').getByText('new-account@example.test', { exact: true }).isVisible(), true);
    await logout.click();
    await confirm.waitFor();
    assert.equal(await confirm.getByRole('button', { name: 'Cancel' }).evaluate((button) => button === document.activeElement), true);
    await first.keyboard.press('Escape');
    await confirm.waitFor({ state: 'hidden' });
    await first.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Account for New Account');
    await account.click();
    await logout.click();
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await confirm.waitFor({ state: 'hidden' });
    assert.equal((await first.request.get('/api/session')).status(), 200);
    await account.click();
    await logout.click();
    await confirm.getByRole('button', { name: 'Log out', exact: true }).click();
    await first.getByRole('heading', { name: /see you later/i }).waitFor();
    await other.getByRole('link', { name: 'Continue with Google' }).waitFor();
    assert.equal(new URL(other.url()).searchParams.get('returnTo'), '/progress');
    await first.getByRole('link', { name: 'Continue', exact: true }).click();
    await first.getByRole('link', { name: 'Continue with Google' }).waitFor();
    await first.evaluate(() => history.back());
    await first.getByRole('heading', { name: /see you later/i }).waitFor();
    await first.evaluate(() => history.back());
    await first.getByRole('link', { name: 'Continue with Google' }).waitFor();
    assert.equal(await first.getByRole('navigation', { name: 'Main navigation' }).count(), 0);
  });
});
