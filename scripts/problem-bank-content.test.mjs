import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';

test('grading covers carry after wraparound and people named after queue commands', async (t) => {
  const vite = await createServer({ mode: 'test', logLevel: 'silent', server: { middlewareMode: true, ws: false } });
  t.after(() => vite.close());
  const { findQuestion } = await vite.ssrLoadModule('/src/lib/curriculum/index.ts');

  // Check by encoding the expected original, independently of how a learner decodes it.
  const letters = findQuestion('letter-recurrence');
  assert.ok(letters.tests.some(({ input }) => input === 'BAZ'));
  for (const { input, output } of [...letters.examples, ...letters.tests]) {
    const values = [...output].map((letter) => letter.charCodeAt(0) - 65);
    const encoded = values.map((value, i) => String.fromCharCode(65 + (value + (values[i - 1] ?? 0)) % 26));
    assert.equal(encoded.join(''), input);
  }

  const queue = findQuestion('counter-queue');
  assert.ok(queue.tests.some(({ output }) => output === 'CALL ADD'));
  for (const { input, output } of [...queue.examples, ...queue.tests]) {
    const [n, ...events] = input.split('\n');
    assert.equal(events.length, Number(n));
    const waiting = [], served = [];
    for (const event of events) {
      assert.match(event, /^(CALL|ADD [A-Z]+)$/);
      if (event.startsWith('ADD ')) waiting.push(event.slice(4));
      else if (waiting.length) served.push(waiting.shift());
    }
    assert.equal(served.join(' ') || 'NONE', output);
  }

  const readings = findQuestion('display-reading');
  for (const { input, output } of [...readings.examples, ...readings.tests]) {
    assert.equal(input.startsWith('-'), Number(input) < 0);
    assert.equal(String(Number(input)), output);
  }
});

test('the optional bank extends every skill while the guided path stays small', async (t) => {
  const vite = await createServer({ mode: 'test', logLevel: 'silent', server: { middlewareMode: true, ws: false } });
  t.after(() => vite.close());
  const { questions, questionTrack } = await vite.ssrLoadModule('/src/lib/curriculum/index.ts');
  const { skills, guidedExercises, adaptiveExercise } = await vite.ssrLoadModule('/src/lib/curriculum/skills.ts');
  const bank = questions.filter(({ adaptive }) => adaptive);
  const allIds = new Set(questions.map(({ id }) => id));
  const guided = new Set(skills.flatMap(({ id }) => guidedExercises(id)));
  assert.equal(allIds.size, questions.length);
  assert.equal(skills.length, 15);

  for (const question of questions) {
    for (const section of ['prompt', 'input', 'output']) {
      assert.ok(question[section]?.trim(), question.id + ' needs ' + section);
    }
    assert.ok(question.examples[0]?.explanation?.trim(), question.id + ' needs a worked example');
    assert.ok(question.tests.length, question.id + ' needs grading tests');
    const outputs = new Map();
    for (const { input, output } of [...question.examples, ...question.tests]) {
      const key = input.replaceAll('\r\n', '\n').replace(/\n$/, '');
      const expected = output.replaceAll('\r\n', '\n').trimEnd();
      if (outputs.has(key)) assert.equal(expected, outputs.get(key), question.id + ' has conflicting outputs');
      outputs.set(key, expected);
    }
  }

  for (const skill of skills) {
    assert.ok(guidedExercises(skill.id).length <= 3, skill.id);
    const extra = bank.filter(({ adaptive }) => adaptive.skillId === skill.id);
    const role = (name) => extra.filter(({ adaptive }) => adaptive.role === name);
    assert.ok(role('prerequisite').length >= 1 && role('check').length >= 2 && role('application').length >= 2, skill.id);
    assert.ok(new Set(role('transfer').map(({ adaptive }) => adaptive.context)).size >= 2, skill.id);
    for (const question of extra) {
      assert.equal(questionTrack(question), skill.track, question.id);
      assert.deepEqual(adaptiveExercise(question.id), question.adaptive);
      assert.ok(!guided.has(question.id) && question.prompt.trim() && question.examples.length, question.id);
      const examples = new Set(question.examples.map(({ input }) => input.trimEnd()));
      const submissions = new Set(question.tests.map(({ input }) => input.trimEnd()));
      assert.ok([...submissions].filter((input) => !examples.has(input)).length >= 5, question.id);
      assert.equal(submissions.size, question.tests.length, 'duplicate case in ' + question.id);
      for (const c of [...question.tests, ...question.examples]) {
        assert.equal(typeof c.input, 'string');
        assert.equal(typeof c.output, 'string');
        assert.ok(Buffer.byteLength(c.output) < 64 * 1024, question.id);
      }
    }
  }
});

test('recurring schedules meet after long offsets in either order, including the last minute', async (t) => {
  const vite = await createServer({ mode: 'test', logLevel: 'silent', server: { middlewareMode: true, ws: false } });
  t.after(() => vite.close());
  const { findQuestion } = await vite.ssrLoadModule('/src/lib/curriculum/index.ts');
  const { isRoundCheck } = await vite.ssrLoadModule('/src/lib/curriculum/round-one/index.ts');
  const { addAttempt } = await vite.ssrLoadModule('/src/lib/progress/model.ts');
  const { roundProgress } = await vite.ssrLoadModule('/src/lib/progress/round-one.ts');
  const count = (start, step, end) => start > end ? 0 : 1 + Math.floor((end - start) / step);
  for (const [id, oldTotal] of [['bank-two-departures', 7], ['seal-press-timings', 8]]) {
    const ferry = id === 'bank-two-departures';
    const { examples, tests } = findQuestion(id);
    const longGaps = new Set();
    let lastMinutePair = false, asymmetricPeriods = false;
    for (const { input, output } of [...examples, ...tests]) {
      const [a, p, b, q, end] = input.split(' ').map(Number);
      assert.ok([a, b, end].every(n => Number.isInteger(n) && n >= (ferry ? 0 : 1) && n <= 1e12));
      assert.ok([p, q].every(n => Number.isInteger(n) && n >= 1 && n <= (ferry ? 1000 : 25)));
      // Scan one complete cycle minute by minute after both schedules have started.
      let period = p;
      while (period % q) period += p;
      const start = Math.max(a, b);
      let first = start;
      while (first < start + period && ((first - a) % p || (first - b) % q)) first++;
      const shared = first < start + period ? count(first, period, end) : 0;
      const total = count(a, p, end) + count(b, q, end) - shared;
      assert.equal(output, ferry ? (shared ? String(first) : 'NONE') : total + ' ' + shared, input);
      if (shared && first > start && Math.abs(a - b) > 1e11 && p !== q) {
        longGaps.add(a < b ? 'A' : 'B');
        if (first === end && tests.some(row => row.input === [a, p, b, q, end - 1].join(' '))) lastMinutePair = true;
      }
      // Even after aligning the starts, schedule B can need more than Q steps to meet A.
      if (shared && first - start > q * q) asymmetricPeriods = true;
    }
    assert.deepEqual(longGaps, new Set(['A', 'B']), id + ' must catch searches bounded from the original departures');
    assert.ok(lastMinutePair && asymmetricPeriods, id);

    // A receipt from the previous case set stays a completed step, with no independent-check credit.
    assert.equal(isRoundCheck(id), false);
    const now = new Date('2026-01-07T12:00:00Z');
    const record = addAttempt(undefined, {
      questionId: id, attemptId: id, recordedAt: now.toISOString(),
      passed: true, totalCases: oldTotal, passedCases: oldTotal
    });
    const history = roundProgress({ [id]: record }, now).topics.flatMap(topic => topic.techniques)
      .flatMap(technique => technique.evidence).filter(item => item.id === id);
    assert.ok(history.length && history.every(item => item.kind === 'step'), id);
  }
});
