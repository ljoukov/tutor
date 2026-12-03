import assert from 'node:assert/strict';
import { test } from 'node:test';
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
      return {
        formatting: formatting.map(({ status }) => status),
        rail: rail[0].status,
        railLength: rail[0].stdout.trimEnd().length,
        limit: { status: limit.status, error: limit.stderr }
      };
    });
    assert.deepEqual(results.formatting, ['passed', 'wrong-answer', 'wrong-answer', 'wrong-answer']);
    assert.equal(results.rail, 'passed');
    assert.equal(results.railLength, 20_000);
    assert.equal(results.limit.status, 'error');
    assert.match(results.limit.error, /Output exceeded the 64 KiB limit/);
  } finally {
    await context.close();
  }
});
