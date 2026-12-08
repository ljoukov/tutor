import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';

const sandbox = {
  id: '19c60f4e-c231-4a4a-a735-3c9e647dace5',
  state: 'started',
  networkBlockAll: true,
  public: false
};
const control = 'https://app.daytona.io/api/sandbox';
const toolbox = 'https://proxy.app.daytona.io/toolbox/' + sandbox.id;
const base64 = value => Buffer.from(value).toString('base64');

test('Daytona runs one firewalled ephemeral sandbox per batch and cleans up', async t => {
  const savedKey = process.env.DAYTONA_API_KEY;
  process.env.DAYTONA_API_KEY = 'unit-test-daytona-key';
  t.after(() => {
    if (savedKey === undefined) delete process.env.DAYTONA_API_KEY;
    else process.env.DAYTONA_API_KEY = savedKey;
  });
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false } });
  t.after(() => vite.close());
  const { runDaytonaPython, DaytonaPythonError } = await vite.ssrLoadModule('/src/lib/server/daytona-python.ts');
  const answer = [{ input: '2 3', output: '2 3' }, { input: '4 5', output: '4 5' }];

  await t.test('broker command is fixed and outputs use BIO grading rules', async t => {
    const calls = [];
    const uploaded = new Map();
    let startupMs;
    const originalFetch = globalThis.fetch;
    t.after(() => { globalThis.fetch = originalFetch; });
    globalThis.fetch = async (url, options) => {
      assert.equal(options.headers.get('authorization'), 'Bearer unit-test-daytona-key');
      const method = options.method ?? 'GET';
      const loc = new URL(url);
      calls.push({ method, url });
      if (url === control && method === 'POST') {
        const body = JSON.parse(options.body);
        assert.match(body.name, /^bio-python-/);
        assert.equal(body.networkBlockAll, true);
        assert.equal(body.public, false);
        assert.equal(body.autoDeleteInterval, 0);
        assert.equal(body.ttlMinutes, 3);
        assert.equal(body.snapshot, 'daytona-small');
        return Response.json(sandbox);
      }
      if (url === control + '/' + sandbox.id) return Response.json(sandbox);
      if (url.startsWith(toolbox + '/files/upload-v2')) {
        assert.equal(startupMs, undefined);
        uploaded.set(loc.searchParams.get('path'), await options.body.get('file').text());
        return new Response(null, { status: 201 });
      }
      if (url === toolbox + '/process/execute') {
        assert.ok(Number.isFinite(startupMs) && startupMs >= 0);
        assert.deepEqual(JSON.parse(options.body), {
          command: 'if [ "$(id -u)" = 0 ]; then exec python3 -I -B /tmp/bio-python-runner.py; else exec sudo -n -- python3 -I -B /tmp/bio-python-runner.py; fi',
          timeout: 75
        });
        assert.deepEqual(JSON.parse(uploaded.get('/tmp/bio-python-request.json')), {
          code: 'student source', inputs: ['2 3', '4 5'], limits: { caseTimeoutMs: 2_000, addressSpaceMiB: 512 }
        });
        assert.ok(uploaded.get('/tmp/bio-python-runner.py').includes('seccomp_load'));
        return Response.json({ exitCode: 0, result: '' });
      }
      if (url.startsWith(toolbox + '/files/download')) {
        return Response.json([
          { status: 'complete', stdout: base64('2\t 3\r\n'), stderr: '', durationMs: 13 },
          { status: 'timeout', stdout: '', stderr: base64('Time limit exceeded (2 seconds).'), durationMs: 2000 }
        ]);
      }
      if (method === 'DELETE') return new Response(null, { status: 204 });
      throw new Error('Unexpected provider call');
    };
    const results = await runDaytonaPython('student source', answer, new AbortController().signal, elapsedMs => { startupMs = elapsedMs; });
    assert.deepEqual(results.map(item => item.status), ['passed', 'timeout']);
    assert.equal(results[0].stdout, '2\t 3\r\n');
    assert.equal(results[1].durationMs, 2000);
    assert.equal(calls[0].url, control);
    assert.equal(calls[1].url, control + '/' + sandbox.id);
    assert.equal(calls.at(-1).method, 'DELETE');
    assert.match(calls.at(-1).url, /\/sandbox\/bio-python-[\w-]+$/);
  });

  for (const [scenario, detail] of [
    ['the firewall is unconfirmed', { networkBlockAll: false }],
    ['the requested firewall failed to apply', { networkBlockAll: true, networkPolicyError: 'could not apply policy' }]
  ]) {
    await t.test('no student content is uploaded when ' + scenario, async t => {
      const calls = [];
      const originalFetch = globalThis.fetch;
      t.after(() => { globalThis.fetch = originalFetch; });
      globalThis.fetch = async (url, options) => {
        calls.push(url);
        if (url === control) return Response.json(sandbox);
        if (url === control + '/' + sandbox.id) return Response.json({ ...sandbox, ...detail });
        assert.equal(options.method, 'DELETE');
        return new Response(null, { status: 204 });
      };
      await assert.rejects(runDaytonaPython('student source', answer, new AbortController().signal),
        error => error instanceof DaytonaPythonError && error.kind === 'unavailable');
      assert.equal(calls.length, 3);
      assert.ok(calls.every(url => url.startsWith(control)));
    });
  }
});
