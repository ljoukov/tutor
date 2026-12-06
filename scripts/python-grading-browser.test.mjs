import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('Python grading accepts BIO spacing and full-length text output', { timeout: 90_000 }, async (t) => {
  const app = await startAskFixture(t);
  const { page, context, visit } = await app.session('runner-grading-check');
  try {
    await visit('/practice/rail-switch-log');
    const results = await page.evaluate(async () => {
      const { PythonRunner } = await import('/src/lib/components/workbench/python/runner.ts');
      const runner = new PythonRunner();
      const formatting = await runner.run('print("1  10\\nAB")', [
        { input: '', output: '1 10\nAB' },
        { input: '', output: '1\n10 AB' },
        { input: '', output: '1 10\nA B' },
        { input: '', output: '10 1\nAB' }
      ]);
      const rail = await runner.run([
        'n, arrivals = map(int, input().split())',
        'kinds = input()',
        'branches = list(input())',
        'ports = []',
        'for _ in range(arrivals):',
        '    number, port = input().split()',
        '    index = int(number) - 1',
        '    if port == "S":',
        '        ports.append(branches[index])',
        '        if kinds[index] == "F":',
        '            branches[index] = "R" if branches[index] == "L" else "L"',
        '    else:',
        '        ports.append("S")',
        '        if kinds[index] == "M":',
        '            branches[index] = port',
        'print("".join(ports))'
      ].join('\n'), [{
        input: '1 20000\nM\nL\n' + '1 S\n'.repeat(20_000), output: 'L'.repeat(20_000)
      }]);
      const [limit] = await runner.run('print("L" * 70_000)', [{ input: '', output: '' }]);
      let readyAt;
      let timing;
      const [timeout] = await runner.run('while True: pass', [{ input: '', output: '' }], ({ phase }) => {
        if (phase === 'running') readyAt ??= performance.now();
      }, (value) => {
        timing = value;
      });
      const afterReadyMs = performance.now() - readyAt;
      const interrupted = runner.run('print(1)', [{ input: '', output: '1' }]);
      runner.cancel();
      const cancellation = await interrupted.then(() => 'completed', (error) => error.name);
      return {
        formatting: formatting.map(({ status }) => status),
        rail: rail[0].status,
        railLength: rail[0].stdout.trimEnd().length,
        limit: { status: limit.status, error: limit.stderr },
        timeout: { status: timeout.status, durationMs: timeout.durationMs, afterReadyMs, timing },
        cancellation
      };
    });
    assert.deepEqual(results.formatting, ['passed', 'wrong-answer', 'wrong-answer', 'wrong-answer']);
    assert.equal(results.rail, 'passed');
    assert.equal(results.railLength, 20_000);
    assert.equal(results.limit.status, 'error');
    assert.match(results.limit.error, /Output exceeded the 64 KiB limit/);
    assert.equal(results.timeout.status, 'timeout');
    assert.equal(results.timeout.durationMs, 2_000);
    assert.ok(results.timeout.afterReadyMs >= 1_950 && results.timeout.afterReadyMs < 4_000,
      `Expected the program's two-second timeout after startup, got ${results.timeout.afterReadyMs} ms.`);
    assert.ok(results.timeout.timing?.startupMs > 0, 'Expected measured startup for a real Python worker.');
    assert.equal(results.timeout.timing.runMs, results.timeout.durationMs);
    assert.equal(results.cancellation, 'AbortError');
  } finally {
    await context.close();
  }
});

test('a cold Python runtime can still start after the old 25-second deadline', {
  timeout: 90_000,
  skip: !process.env.BIO_TEST_SLOW_PYTHON && 'Set BIO_TEST_SLOW_PYTHON=1 to delay the real WASM response.'
}, async (t) => {
  const app = await startAskFixture(t);
  const { page, context, visit } = await app.session('runner-slow-download');
  try {
    let delayed = false;
    await context.route('**/runtime/python-worker/*/pyodide.asm.wasm', async (route) => {
      delayed = true;
      await delay(27_000);
      await route.continue();
    });
    await visit('/practice/next-ticket');
    const result = await page.evaluate(async () => {
      const { PythonRunner } = await import('/src/lib/components/workbench/python/runner.ts');
      const runner = new PythonRunner();
      let timing;
      const [submission] = await runner.run('print(int(input()) + 1)', [{ input: '41', output: '42' }], undefined, (value) => {
        timing = value;
      });
      return { ...submission, timing };
    });
    assert.ok(delayed, 'Expected a request for the real Python WebAssembly asset.');
    assert.ok(result.timing?.startupMs >= 27_000, `Expected a delayed Python startup, got ${result.timing?.startupMs} ms.`);
    assert.equal(result.timing.runMs, result.durationMs);
    assert.equal(result.status, 'passed');
    t.diagnostic(`Cold startup ${Math.round(result.timing.startupMs)} ms, Python execution ${result.timing.runMs} ms.`);
  } finally {
    await context.close();
  }
});
