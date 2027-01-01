import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server, findQuestion, submissionCases;
before(async () => {
  server = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  ({ findQuestion } = await server.ssrLoadModule('/src/lib/curriculum/index.ts'));
  ({ submissionCases } = await server.ssrLoadModule('/src/lib/python/submission-cases.ts'));
});
after(() => server.close());

function checkedCases(id, previousTotal) {
  const question = findQuestion(id);
  const cases = submissionCases(question);
  // Independent attempts are matched against the full suite size.
  assert.equal(cases.length, previousTotal, id);
  assert.equal(new Set(cases.map(c => c.input)).size, question.examples.length + question.tests.length, id);
  return cases;
}

test('Gallery labels separates deeply nested items and keeps scores above 32 bits', () => {
  const cases = checkedCases('gallery-labels', 7);
  let depth = 0;
  for (const { input, output } of cases) {
    const [count, ...records] = input.split('\n');
    assert.equal(records.length, Number(count));
    assert.ok(records.length <= 20_000);
    const open = [], scores = new Map();
    for (const record of records) {
      const [op, arg] = record.split(' ');
      if (op === 'OPEN') {
        assert.match(arg, /^[a-z]{1,15}$/);
        assert.ok(!scores.has(arg));
        scores.set(arg, 0);
        open.push(arg);
        depth = Math.max(depth, open.length);
      } else if (op === 'ITEM') {
        assert.ok(open.length && Math.abs(Number(arg)) <= 1_000_000);
        scores.set(open.at(-1), scores.get(open.at(-1)) + Number(arg));
      } else {
        assert.equal(record, 'CLOSE');
        assert.ok(open.pop());
      }
    }
    assert.equal(open.length, 0);
    const best = [...scores].reduce((a, b) => b[1] > a[1] ? b : a);
    assert.equal(output, best.join(' '));
  }
  assert.ok(depth > 1_000 && cases.some(c => Number(c.output.split(' ')[1]) > 2 ** 31 - 1));
});

test('Repeated sales resumes the enclosing block after a nested zero repeat', () => {
  const cases = checkedCases('repeated-sales', 8);
  assert.ok(cases.some(c => /B 0\nB \d+\nS \d+\nE\nE\nS /.test(c.input)));
  for (const { input, output } of cases) {
    const [count, ...records] = input.split('\n');
    assert.equal(records.length, Number(count));
    const factors = [1n];
    let sum = 0n;
    for (const record of records) {
      const [op, value] = record.split(' ');
      if (op === 'E') factors.pop();
      else if (op === 'B') factors.push(factors.at(-1) * BigInt(value));
      else sum += factors.at(-1) * BigInt(value);
    }
    assert.equal(factors.length, 1);
    assert.equal(output, String(sum % 1_000_000_007n));
  }
});

test('Relief cascade covers an empty depot and repeated deliveries with no loss', () => {
  const cases = checkedCases('relief-cascade', 6);
  assert.ok(cases.some(c => !c.input.includes('\n')));
  assert.ok(cases.some(c => c.output.startsWith('0\n') && c.input.includes('\n')));
  for (const { input, output } of cases) {
    const [header, ...batches] = input.split('\n');
    const [h, w, q] = header.split(' ').map(Number);
    assert.equal(batches.length, q);
    const bins = Array.from({ length: h }, () => Array(w).fill(0));
    let lost = 0;
    // Deliver one parcel at a time so the only possible overload is exactly four.
    function deliver(r, c) {
      if (r < 0 || r >= h || c < 0 || c >= w) return lost++;
      if (++bins[r][c] < 4) return;
      bins[r][c] = 0;
      deliver(r - 1, c);
      deliver(r + 1, c);
      deliver(r, c - 1);
      deliver(r, c + 1);
    }
    for (const batch of batches) {
      const [r, c, k] = batch.split(' ').map(Number);
      for (let i = 0; i < k; i++) deliver(r - 1, c - 1);
    }
    assert.equal(output, [lost, ...bins.map(row => row.join(' '))].join('\n'));
  }
});

test('First Parking List attains the arrangement with the smallest legal preference at each arrival', () => {
  const cases = checkedCases('first-parking-list', 6);
  assert.ok(cases.some(c => c.input.split(' ').length === 26));
  for (const { input, output } of cases) {
    const target = input.split(' ').map(Number);
    const bays = Array(target.length).fill(0);
    const preferences = [];
    for (let car = 1; car <= target.length; car++) {
      const bay = target.indexOf(car);
      assert.ok(bay >= 0);
      const start = bays.findIndex((_, i) => bays.indexOf(0, i) === bay);
      assert.ok(start >= 0);
      preferences.push(start + 1);
      bays[bay] = car;
    }
    assert.equal(output, preferences.join(' '));
  }
});
