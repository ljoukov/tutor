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
