import assert from 'node:assert/strict';
import { test } from 'node:test';
import { estimateCloudNetworkMs, formatRunDuration } from '../src/lib/components/workbench/python/run-timing.ts';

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

test('Cloud network estimate subtracts the BIO server duration from the browser round trip', () => {
  assert.equal(estimateCloudNetworkMs(400.5, 'bio-python;dur=275.25'), 125.25);
  assert.equal(estimateCloudNetworkMs(400, 'edge;dur=75, bio-python;dur=250, cache;dur=5'), 150);
  for (const header of [null, 'edge;dur=30', 'bio-python;dur=-1', 'bio-python;dur=2ms', 'bio-python;dur=400', 'bio-python;dur=500']) {
    assert.equal(estimateCloudNetworkMs(400, header), undefined);
  }
  assert.equal(estimateCloudNetworkMs(Infinity, 'bio-python;dur=275.25'), undefined);
});
