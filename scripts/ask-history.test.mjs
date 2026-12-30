import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAskHistory } from '../src/lib/tutor/history.ts';

test('keeps the topic and year attached to their own messages across page navigation', () => {
  const turns = [
    { request: { action: 'ask', page: 'papers', year: 2017, text: 'What is Q2?' }, reply: 'Dots and Boxes.' },
    { request: { action: 'ask', page: 'curriculum', topic: '2.02', technique: '2.02a', text: 'Which exercise helps with that?' }, reply: 'Try a simulation.' }
  ];
  const { history } = buildAskHistory(turns);
  assert.equal(history[0].context.page, 'papers');
  assert.equal(history[0].context.year, 2017);
  assert.equal(history[2].context.topic, '2.02');
  assert.equal(history[2].context.technique, '2.02a');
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

test('Ask follows the selected technique, keeps independent checks uncued and protects fresh papers', async (t) => {
  const { createServer } = await import('vite');
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  t.after(() => vite.close());
  const load = file => vite.ssrLoadModule('/src/lib/' + file + '.ts');
  const { roundSelection } = await load('curriculum/round-one/selection');
  const { isProblemResource } = await load('activity/problem-local');
  const { siteContext, sitePracticeProgress } = await load('server/ask-site');
  const { askTools } = await load('server/ask-tools');
  const url = path => new URL('/curriculum' + path, 'https://bio.example.test');
  const { topic, technique } = roundSelection(url('?topic=3.02#technique-3.02a'));
  assert.equal(roundSelection(url('?topic=1.01#technique-3.02a')).technique, undefined);
  assert.equal(roundSelection(url('?view=bank&skill=3.02')).topic, topic);
  assert.equal(roundSelection(url('?view=techniques&focus=3.02')).topic, topic);
  assert.equal(roundSelection(url('?topic=unknown')).topic, undefined);
  assert.equal(isProblemResource('topic:3.02'), false);
  const request = { action: 'ask', page: 'curriculum', topic: topic.id, technique: technique.id };
  const { selectedTopic } = siteContext(request);
  assert.equal(selectedTopic.selectedTechnique.title, technique.title);
  assert.equal(selectedTopic.selectedTechnique.goal, technique.criterion);
  assert.ok(selectedTopic.exercises.length);
  assert.equal(siteContext({ page: 'curriculum' }).selectedTopic, undefined);
  const next = sitePracticeProgress({ solved: [], nextQuestionId: technique.checks[0] }).nextExercise;
  assert.deepEqual(next, { title: 'Question 3', url: '/' });
  const { reserveFromIds } = await load('papers/reserve');
  const [year] = reserveFromIds([]);
  const paper = { page: 'papers', year };
  assert.deepEqual(siteContext(paper).selectedPaper, { year, reserved: true });
  assert.equal(siteContext(paper, new Set()).selectedPaper.questions.length, 3);
  const tools = askTools(request, AbortSignal.timeout(3000));
  const id = 'paper-' + year + '-q3b';
  assert.deepEqual(await tools.read_problems.execute({ ids: [id] }), [{ status: 'reserved-paper' }]);
  assert.equal((await tools.list_problems.execute({ query: id, kind: 'written', offset: 0 })).total, 0);
});
