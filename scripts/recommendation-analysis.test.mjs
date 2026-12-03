import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite, analyzePractice, fallbackRecommendation;
before(async () => {
  vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  ({ analyzePractice, fallbackRecommendation } = await vite.ssrLoadModule('/src/lib/server/recommendation-analysis.ts'));
});
after(async () => vite?.close());

function attempt(id, passed, n = 1) {
  return { questionId: id, attemptId: 'private-event-id-' + id, passed, passedCases: passed ? 5 : n,
    totalCases: 5, recordedAt: '2026-11-30T10:00:00.000Z' };
}
const completed = attempt('longest-run', true);
const current = attempt('adjacent-colours', false, 2);
const evidence = {
  attempt: current, recentAttempts: [completed, current],
  progress: { 'longest-run': { solved: true, attempts: 1, latest: completed, best: completed },
    'adjacent-colours': { solved: false, attempts: 3, latest: current, best: current } },
  conversations: [{ scope: 'exercise/adjacent-colours', turns: [{
    question: 'I keep pairing off the numbers. How can I practise overlapping adjacent pairs on their own?',
    reply: 'Which pairs should include the middle number?', code: 'list(zip(row[::2], row[1::2]))',
    runOutput: 'Four pairs expected; two pairs produced.'
  }] }]
};

test('selects only available exercises and sends bounded evidence without account or event identifiers', async () => {
  const testEvidence = { ...evidence, email: 'private@example.test', account: 'private-account',
    conversations: [...evidence.conversations, ...Array.from({length: 8}, () => ({
      scope: 'general', turns: Array.from({length: 8}, () => ({question:'q'.repeat(20000), reply:'a'.repeat(20000)}))
    }))] };
  const recommend = await analyzePractice(testEvidence, async (request) => {
    assert.equal(request.model, 'gpt-6.2-sol');
    assert.equal(request.access, 'subscription');
    assert.equal(request.speed, 'standard');
    assert.equal(request.thinkingLevel, 'xhigh');
    assert.equal(request.thinkingLevelPolicy, 'strict');
    assert.doesNotMatch(request.input, /private-event-id|private-account|private@example/);
    const input = JSON.parse(request.input);
    assert.equal(input.conversations[0].turns[0].code, evidence.conversations[0].turns[0].code);
    assert.ok(JSON.stringify(input.conversations).length < 15_000);
    assert.ok(input.candidates.every(({id}) => !['adjacent-colours', 'longest-run'].includes(id)));
    return { value: { picks: [input.candidates[0].id], focus: 'Overlapping pairs', rationale: 'Trace consecutive pairs across one row.' } };
  });
  assert.equal(recommend.source, 'model');
});

test('rejects unknown, duplicate or completed picks and preserves the course fallback on retry', async () => {
  for (const picks of [['no-such-exercise'], ['longest-run'], ['look-and-say', 'look-and-say'], []]) {
    const result = await analyzePractice(evidence, async () => ({value:{picks,focus:'Indexing',rationale:'Check the boundary.'}}));
    assert.deepEqual(result, fallbackRecommendation(evidence));
    assert.equal(result.source, 'fallback');
    assert.equal(new Set(result.picks).size, result.picks.length);
  }
  await assert.rejects(analyzePractice(evidence, async () => { throw new Error('Connection interrupted'); }), /Connection interrupted/);
});

test('distinguishes repeated Python errors from incorrect outputs without passing idle or away records', async () => {
  const item = {questionId:current.questionId, submissions:{'wrong-answer':1}, activeSeconds:187,
    awaySeconds:999999, eventText:'private raw activity'};
  for (const runs of [{'syntax-error':3},{'wrong-answer':3}]) {
    await analyzePractice({...evidence, activity:[{...item,runs:{...runs,away:14}},{...item,questionId:'unknown'}]}, async (request) => {
      assert.doesNotMatch(request.input,/private raw activity|awaySeconds/);
      const input = JSON.parse(request.input);
      assert.deepEqual(input.recentActivity,[{id:current.questionId,runOutcomes:runs, submitOutcomes:{'wrong-answer':1},activeMinutes:3}]);
      return {value:{picks:[input.candidates[0].id],focus:'Trace the first input',rationale:'Trace the output for a single case.'}};
    });
  }
});

test('live subscription changes the next prerequisite when the discussion reveals a different gap', {
  skip: process.env.BIO_LIVE_RECOMMENDATION !== '1', timeout: 315_000
}, async () => {
  const { generateJson } = await import('@ljoukov/llm');
  async function measured(request) {
    const generated = await generateJson(request);
    const serving = generated.result;
    assert.equal(serving.requestedSpeed, 'standard');
    assert.equal(serving.thinking.effectiveLevel, 'xhigh');
    console.log(JSON.stringify({model:serving.modelVersion, requestedSpeed:serving.requestedSpeed,
      effectiveSpeed:serving.effectiveSpeed, reasoning:serving.thinking.effectiveLevel}));
    return generated;
  }
  const overlap = await analyzePractice(evidence, measured);
  assert.equal(overlap.source, 'model');
  assert.match(overlap.focus + ' ' + overlap.rationale, /adjacent|consecutive|pair|overlap/i);
  assert.ok(['gaps-between-readings', 'stone-removals', 'last-two-digits'].includes(overlap.picks[0]), JSON.stringify(overlap));

  // Keep the complete submission record fixed; change only what the student discussed in Ask.
  const input = await analyzePractice({ ...evidence, conversations: [{scope: 'general', turns: [{
    question: 'I figured out the overlapping colours. I still cannot read two integers from one input line and add them. I got 138 instead of 21 for 13 and 8. Can I practise that first?',
    reply: 'Which values are text when you join them?'
  }]}] }, measured);
  assert.equal(input.source, 'model');
  assert.equal(input.picks[0], 'two-baskets', JSON.stringify(input));
  console.log({ overlap, input });
});
