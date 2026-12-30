import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { assumeFullscreen } from './ask-browser-fixture.mjs';

async function startFixture(t, { flaky = true, initialRuntime = 'daytona' } = {}) {
  const account = 'python-download-test';
  const secret = randomUUID();
  Object.assign(process.env, {
    AUTH_SESSION_SECRET: secret,
    FIREBASE_AUTH_API_KEY: 'browser-test',
    SUPERVISOR_APP: '',
    GCP_PROJECT_ID: '',
    DAYTONA_API_KEY: '',
    LLM_AUTH_API_KEY: ''
  });
  const cacheDir = await mkdtemp(join(tmpdir(), 'bio-python-cache-'));
  const packageDir = dirname(fileURLToPath(import.meta.resolve('pyodide/package.json')));
  const binaryNames = ['pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];
  const bodies = new Map(await Promise.all(binaryNames.map(async (name) => {
    const bytes = await readFile(join(packageDir, name));
    return [name, name.endsWith('.wasm') ? gzipSync(bytes) : bytes];
  })));
  const types = { 'pyodide.asm.wasm': 'application/wasm', 'python_stdlib.zip': 'application/zip', 'pyodide-lock.json': 'application/json' };
  const downloads = new Map();
  let runtime = initialRuntime;
  let daytonaRuns = 0;
  let wasmAttempt = 0;
  let expectCached = false;
  const heldWasm = Promise.withResolvers();
  const streamingWasm = Promise.withResolvers();
  const server = await createServer({
    mode: 'test', cacheDir, logLevel: 'error',
    // Production runtime assets do not vary on the Origin request header.
    server: { host: '127.0.0.1', port: 0, cors: false, fs: { allow: [process.cwd(), await realpath('node_modules'), cacheDir] } },
    plugins: [{
      name: 'bio-python-download-fixture',
      configureServer(vite) {
        vite.middlewares.use(async (request, response, next) => {
          const { pathname } = new URL(request.url, 'http://localhost');
          const name = pathname.split('/').at(-1);
          if (pathname.includes('/node_modules/pyodide/') && bodies.has(name)) {
            downloads.set(name, (downloads.get(name) ?? 0) + 1);
            // Development uses the installed asset paths. Use the same immutable cache
            // policy as production and an encoded body to exercise decoded byte counting.
            const wasm = name.endsWith('.wasm');
            if (expectCached || (flaky && wasm && ++wasmAttempt === 1)) {
              response.writeHead(503, { 'cache-control': 'no-store' }).end();
              return;
            }
            const body = bodies.get(name);
            response.writeHead(200, {
              'cache-control': 'public, max-age=31536000, immutable',
              'content-type': types[name],
              'content-length': body.length,
              ...(wasm ? { 'content-encoding': 'gzip' } : {})
            });
            if (wasm && wasmAttempt === 2) {
              response.write(body.subarray(0, 65_536));
              streamingWasm.resolve();
              await heldWasm.promise;
              if (!response.destroyed) response.end(body.subarray(65_536));
            } else response.end(body);
            return;
          }

          const json = (data) => response.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(data));
          if (pathname === '/api/settings') {
            if (request.method === 'PUT') {
              const parts = [];
              for await (const chunk of request) parts.push(chunk);
              runtime = JSON.parse(Buffer.concat(parts).toString()).runtime;
            }
            return json({ runtime, daytonaAvailable: true });
          }
          if (pathname === '/api/python/run') {
            daytonaRuns++;
            const parts = [];
            for await (const chunk of request) parts.push(chunk);
            const { cases } = JSON.parse(Buffer.concat(parts).toString());
            return json({ results: cases.map(({ output }) => ({ status: 'passed', stdout: output + '\n', stderr: '', durationMs: 1 })) });
          }
          if (pathname === '/api/progress') return json({ progress: {} });
          if (pathname === '/api/recommendations') return json({ recommendation: null, pending: false });
          if (pathname === '/api/activity') return json({ ok: true });
          if (pathname === '/api/activity/problem') return json({ days: [], detail: [] });
          next();
        });
      }
    }]
  });
  t.after(async () => {
    heldWasm.resolve();
    await server.close();
    await rm(cacheDir, { recursive: true, force: true });
  });
  await server.listen();
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  const { setLearner } = await server.ssrLoadModule('/src/lib/server/auth/session.ts');
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext({ baseURL: origin, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await assumeFullscreen(context);
  // Intercepting requests with Playwright disables Chromium's HTTP cache. Serve
  // fixture responses on loopback instead so the worker's cache reuse is real.
  let cookie;
  setLearner({ set: (name, value) => { cookie = { name, value, url: origin }; } },
    new URL(origin), secret, { id: account, name: 'Download test', email: 'download-test@example.test' });
  await context.addCookies([cookie]);
  const page = await context.newPage();
  return {
    page, downloads, get daytonaRuns() { return daytonaRuns; },
    requireCachedAssets: () => { expectCached = true; }, streamingWasm: streamingWasm.promise,
    releaseWasm: heldWasm.resolve
  };
}

async function openSettings(page) {
  await page.getByLabel('Account for Download test').click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await dialog.getByText('Loading settings…', { exact: true }).waitFor({ state: 'hidden' });
  return dialog;
}

async function enterSolution(page) {
  await page.getByRole('group', { name: 'Workspace view' }).getByRole('button', { name: 'Code' }).click();
  await page.getByRole('textbox', { name: 'Python editor' }).focus();
  await page.keyboard.insertText('print(int(input()) + 1)');
}

test('an explicit Python download shows progress and serves a later browser run from cache', { timeout: 60_000 }, async (t) => {
  const fixture = await startFixture(t);
  const { page, downloads } = fixture;
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  const download = dialog.getByRole('button', { name: 'Download Python', exact: true });
  const ready = dialog.getByText('Python ready in this browser.', { exact: true });
  const run = page.getByRole('button', { name: 'Run', exact: true });
  const passed = page.getByText(/^\d+\/\d+ examples passed$/);
  const cancelDownload = dialog.getByRole('button', { name: 'Cancel download', exact: true });

  await Promise.all([
    page.waitForResponse((response) => response.url().endsWith('/api/settings')),
    page.goto('/practice/next-ticket')
  ]);
  await openSettings(page);
  assert.equal(await dialog.getByRole('radio', { name: 'Cloud', exact: true }).isChecked(), true);
  assert.equal(await download.isVisible(), false);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await enterSolution(page);
  await run.click();
  await passed.waitFor();
  assert.equal(fixture.daytonaRuns, 1);
  assert.equal(downloads.size, 0);

  await openSettings(page);
  await dialog.getByRole('radio', { name: 'This browser' }).check();
  await download.waitFor();
  assert.equal(downloads.size, 0);
  await download.click();
  await dialog.getByText('Couldn’t download Python.', { exact: true }).waitFor();
  await dialog.getByRole('button', { name: 'Retry download', exact: true }).click();
  await fixture.streamingWasm;
  const { version } = JSON.parse(await readFile(fileURLToPath(import.meta.resolve('pyodide/package.json')), 'utf8'));
  const partialAssets = await page.evaluate(async (version) => {
    const { assets } = await (await fetch(`/runtime/python-worker/${version}/manifest.json`)).json();
    return assets.filter(({ url }) => /(?:python_stdlib|pyodide-lock)/.test(url)).map(({ url }) => url);
  }, version);
  assert.equal(partialAssets.length, 2);
  await page.waitForFunction(async (urls) => (await Promise.all(urls.map(async (url) => {
    try {
      const result = await fetch(url, { mode: 'same-origin', cache: 'only-if-cached' });
      await result.body?.cancel();
      return result.ok;
    } catch { return false; }
  }))).every(Boolean), partialAssets);
  const partiallyDownloaded = ['python_stdlib.zip', 'pyodide-lock.json'].map((name) => [name, downloads.get(name)]);
  assert.ok(partiallyDownloaded.every(([, count]) => count > 0));
  await page.waitForFunction(() => {
    const progress = document.querySelector('progress[aria-label="Python download progress"]');
    return progress instanceof HTMLProgressElement && progress.value > 0 && progress.value < progress.max;
  });
  await cancelDownload.click();
  await dialog.getByText('Download canceled.', { exact: true }).waitFor();
  fixture.releaseWasm();
  await download.click();
  await ready.waitFor();
  assert.deepEqual(partiallyDownloaded.map(([name]) => [name, downloads.get(name)]), partiallyDownloaded);
  const completedDownloads = [...downloads];
  fixture.requireCachedAssets();

  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  await page.reload();
  await openSettings(page);
  await ready.waitFor();
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('group', { name: 'Workspace view' }).getByRole('button', { name: 'Code' }).click();
  await run.click();
  await passed.waitFor();
  assert.equal(fixture.daytonaRuns, 1);
  assert.deepEqual([...downloads], completedDownloads);
});

test('Settings recognizes Python cached by an ordinary browser run', { timeout: 45_000 }, async (t) => {
  const fixture = await startFixture(t, { flaky: false, initialRuntime: 'browser' });
  const { page, downloads } = fixture;
  const responses = [];
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.pathname.includes('/pyodide') || url.pathname.includes('/runtime/python-worker')) {
      responses.push([url.pathname, response.status(), response.headers().vary, response.headers()['cache-control']]);
    }
  });
  await Promise.all([
    page.waitForResponse((response) => response.url().endsWith('/api/settings')),
    page.goto('/practice/next-ticket')
  ]);
  await enterSolution(page);
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await page.getByText(/^\d+\/\d+ examples passed$/).waitFor();
  assert.ok(downloads.get('pyodide.asm.wasm') > 0 && downloads.get('python_stdlib.zip') > 0);
  const initialDownloads = [...downloads];
  fixture.requireCachedAssets();
  const { version } = JSON.parse(await readFile(fileURLToPath(import.meta.resolve('pyodide/package.json')), 'utf8'));
  const cacheStatus = await page.evaluate(async (version) => {
    const { assets } = await (await fetch(`/runtime/python-worker/${version}/manifest.json`)).json();
    return Promise.all(assets.map(async ({ url }) => {
      try {
        const response = await fetch(url, { mode: 'same-origin', cache: 'only-if-cached' });
        await response.body?.cancel();
        return [url, response.status];
      } catch (error) {
        return [url, error.name];
      }
    }));
  }, version);
  assert.ok(cacheStatus.every(([, status]) => status === 200), JSON.stringify({ cacheStatus, responses }));
  const dialog = await openSettings(page);
  await dialog.getByText('Python ready in this browser.', { exact: true }).waitFor();
  assert.equal(await dialog.getByRole('button', { name: 'Download Python', exact: true }).isVisible(), false);
  assert.deepEqual([...downloads], initialDownloads);
  assert.equal(fixture.daytonaRuns, 0);
});
