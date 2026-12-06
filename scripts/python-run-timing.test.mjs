import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatRunDuration } from '../src/lib/components/workbench/python/run-timing.ts';

test('Python duration formatting omits unavailable values and uses the right precision', () => {
  for (const value of [undefined, 0, -1, NaN, Infinity]) {
    assert.equal(formatRunDuration(value), undefined);
  }

  const examples = [
    [0.1, '1 ms'],
    [467.8, '468 ms'],
    [999, '999 ms'],
    [1_000, '1.0 s'],
    [12_345, '12.3 s'],
    [59_900, '59.9 s'],
    [60_000, '1 min 0 s'],
    [123_400, '2 min 3 s']
  ];
  for (const [value, expected] of examples) {
    assert.equal(formatRunDuration(value), expected);
  }
});
