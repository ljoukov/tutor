import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAskHistory } from '../src/lib/tutor/history.ts';

test('keeps the topic and year attached to their own messages across page navigation', () => {
  const turns = [
    { request: { action: 'ask', page: 'papers', year: 2017, text: 'What is Q2?' }, reply: 'Dots and Boxes.' },
    { request: { action: 'ask', page: 'curriculum', topic: 'ordered-state', text: 'Which exercise helps with that?' }, reply: 'Try a simulation.' }
  ];
  const { history } = buildAskHistory(turns);
  assert.equal(history[0].context.page, 'papers');
  assert.equal(history[0].context.year, 2017);
  assert.equal(history[2].context.topic, 'ordered-state');
  assert.equal(history[0].text, 'What is Q2?');
});

test('keeps the last attached run as an immutable snapshot and bounds model history', () => {
  const turns = Array.from({ length: 6 }, (_, i) => ({
    request: { questionId: 'longest-run', action: i === 0 ? 'hint' : 'ask', text: 'How did this fail?', code: 'code ' + i, runOutput: 'result ' + i },
    reply: 'Try case ' + i + '?', ...(i === 2 || i === 3 ? { caseLabel: 'Example ' + i } : {})
  }));
  const { history, previousHint } = buildAskHistory(turns);
  assert.equal(history.length, 8);
  assert.deepEqual(history[0].context.attachedRun, { label: 'Example 2' });
  assert.deepEqual(history[2].context.attachedRun, { label: 'Example 3', code: 'code 3', output: 'result 3' });
  assert.equal(history[4].context, undefined);
  assert.equal(previousHint, 'Try case 0?');
});

test('preserves the written answer that accompanied an explicit scratch attachment', () => {
  const writtenId = 'foundation-run-trace';
  const { history } = buildAskHistory([
    { request: { writtenId, action:'ask', text:'Does this test my claim?', writtenAnswer:'I get three.',
      code:'print(2 + 2)', runOutput:'4' }, caseLabel:'Scratch run', reply:'Which item did you count twice?' },
    { request: { writtenId, action:'ask', text:'Is my new count sound?', writtenAnswer:'I counted four.' },
      reply:'Can you account for each item?' }
  ]);
  assert.deepEqual(history[0].context, {
    attachedRun:{ label:'Scratch run', code:'print(2 + 2)', output:'4' }, writtenAnswer:'I get three.'
  });
  assert.deepEqual(history[2].context, { writtenAnswer:'I counted four.' });
});
