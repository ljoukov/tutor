import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite, adaptiveExercise, analyzePractice, fallbackRecommendation, codingDifficulty;
before(async () => {
  vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  ({ analyzePractice, fallbackRecommendation } = await vite.ssrLoadModule('/src/lib/server/recommendation-analysis.ts'));
  ({ adaptiveExercise } = await vite.ssrLoadModule('/src/lib/curriculum/skills.ts'));
  ({ codingDifficulty } = await vite.ssrLoadModule('/src/lib/curriculum/difficulty.ts'));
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
    assert.equal(input.skills.length, 15);
    assert.ok(input.candidates.length <= 16);
    assert.equal(input.candidates[0].purpose, 'repair');
    assert.ok(input.candidates.every(({id}) => !['adjacent-colours', 'longest-run'].includes(id)));
    return { value: { picks: [input.candidates[0].id], focus: 'Overlapping pairs', rationale: 'Trace consecutive pairs across one row.' } };
  });
  assert.equal(recommend.source, 'model');
});

test('grounds the private learning review in saved event links and caps confidence for one day', async () => {
  const result = await analyzePractice(evidence, async ({ input }) => {
    const payload = JSON.parse(input);
    return { value: {
      picks: [payload.candidates[0].id], focus: 'Pair boundaries', rationale: 'Trace overlapping pairs.',
      assessment: { summary: 'One day of practice shows early progress.', confidence: 'high',
        findings: [{ kind: 'strength', observation: 'One earlier submission passed.', evidence: [payload.recentSubmissions[0].evidence] },
          { kind: 'progress', observation: 'An unsupported observation.', evidence: ['invented'] }],
        objective: 'Isolate how pairs share a middle element.', successCheck: 'Predict the pairs for a four-element row.',
        coaching: 'trace' }
    } };
  });
  assert.equal(result.analysis.confidence, 'low');
  assert.deepEqual(result.analysis.findings.map(({ evidence }) => evidence[0].event), ['saved-' + completed.attemptId]);
  assert.equal(result.analysis.covered.coding, 2);
});

test('recent run results and earlier assessment citations share a bounded practice-review prompt', async () => {
  const priorSource = { problemId:'longest-run', event:'saved-historical-private-identifier',
    at:'2026-10-03T10:00:00.000Z', label:'Accepted submission' };
  await analyzePractice({ ...evidence, previous:{ picks:[], focus:'Early code', rationale:'Practice', source:'model',
    analysis:{ summary:'Earlier examples passed.', findings:[{kind:'strength', observation:'Traced two examples.', evidence:[priorSource]}],
      covered:{from:priorSource.at,to:priorSource.at}, objective:'Check an edge.', successCheck:'Explain one step.', coaching:'trace', confidence:'low' } },
    recentEvaluations:[{ id:'private-run-event', questionId:current.questionId, at:Date.parse(current.recordedAt),
      kind:'run', outcome:'runner-error' }] }, async ({ input }) => {
    assert.ok(Buffer.byteLength(input) <= 88_000);
    assert.doesNotMatch(input,/historical-private-identifier|private-run-event/);
    const payload = JSON.parse(input);
    assert.equal(payload.priorAssessment.summary,'Earlier examples passed.');
    assert.equal(payload.priorAssessment.findings[0].evidence.length, 1);
    assert.equal(payload.recentEvaluations[0].outcome, 'runner-error');
    return {value:{picks:[payload.candidates[0].id],focus:'Trace the first example',rationale:'Check the state after each pair.'}};
  });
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

test('a text completion carries its grade, answer and relevant Ask while legacy self-assessments stay distinct', async () => {
  const text = { kind: 'text', questionId: 'foundation-run-trace', attemptId: 'private-text-receipt',
    answer: 'I kept the maximum when the letter changed.', grade: { verdict: 'partial', feedback: 'Which letters have you traced?' }, recordedAt: current.recordedAt };
  const history = { ...text, questionId: 'foundation-group-trace', attemptId: 'private-previous-receipt',
    answer: 'The final DD group still needs to be emitted.', grade: undefined, assessment: 'matched' };
  const written = { scope: 'written/' + text.questionId, turns: [{ question: 'Can both counters reset?', reply: 'Trace the first B.' }] };
  const sample = { ...evidence, progress: {}, attempt: text, recentText: [text, history], conversations: [...evidence.conversations, written] };
  const suggestion = await analyzePractice(sample, async (request) => {
    const input = JSON.parse(request.input);
    assert.match(request.instructions, /grader verdict/);
    assert.equal(input.current.title, 'Trace the current and best run');
    assert.equal(input.current.skill, input.current.title);
    assert.match(input.current.prompt, /AABCCC/);
    assert.deepEqual(input.current.relatedExercises, ['longest-run']);
    assert.equal(input.current.writtenAnswer, text.answer);
    assert.equal(input.current.graderVerdict, 'partial');
    assert.equal('selfAssessment' in input.current, false);
    assert.equal('passed' in input.current || 'cases' in input.current, false);
    assert.equal(input.conversations[0].scope, written.scope);
    assert.deepEqual(input.recentText.map((entry) => entry.id), [history.questionId]);
    assert.doesNotMatch(request.input, /private-text-receipt|private-previous-receipt/);
    return { value: { picks: ['longest-run'], focus: 'Counters', rationale: 'Track consecutive groups.' } };
  });
  assert.equal(suggestion.source, 'model');
  assert.equal(fallbackRecommendation(sample).picks[0], 'longest-run');
  await analyzePractice({ ...evidence, recentText: [history] }, async (request) => {
    const input = JSON.parse(request.input);
    assert.equal(input.current.id, current.questionId);
    assert.equal(input.recentText[0].writtenAnswer, history.answer);
    assert.equal(input.recentText[0].selfAssessment, 'matched');
    assert.equal('graderVerdict' in input.recentText[0], false);
    return { value: { picks: ['look-and-say'], focus: 'Counters', rationale: 'Track consecutive groups.' } };
  });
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

test('a cluster of accepted Q1 work advances to an application or Q2 with calibrated difficulty', async () => {
  const ids = ['next-ticket', 'longest-run', 'display-reading', 'two-baskets', 'packing-trays'];
  const time = Date.now();
  const attempts = ids.map((id, index) => ({ ...attempt(id, true), recordedAt: new Date(time - (ids.length - index) * 1000).toISOString() }));
  attempts[0].assessment = { mode: 'check', assistance: 'none' };
  attempts.at(-1).assessment = { mode: 'check', assistance: 'used' };
  const progress = Object.fromEntries(attempts.map((entry) => [entry.questionId, { solved: true, attempts: 1, latest: entry, best: entry }]));
  const result = await analyzePractice({ attempt: attempts.at(-1), recentAttempts: attempts, progress, conversations: [],
    activity: [{ questionId: 'longest-run', runs: { 'wrong-answer': 1 }, submissions: { stopped: 1 }, activeSeconds: 60 }] }, async (request) => {
    const input = JSON.parse(request.input);
    assert.equal(input.current.passed, true);
    assert.equal(input.current.difficulty, codingDifficulty(attempts.at(-1).questionId));
    assert.ok(input.candidates.some(({ id }) => id === 'counter-queue'));
    assert.ok(input.candidates.every(({ purpose, skillId, stage }) =>
      (purpose === 'application' && skillId === 'integer-rules') || (purpose === 'check' && stage === 'State and simulation')));
    for (const { id, difficulty } of input.candidates) {
      assert.ok(['Easy', 'Medium', 'Hard'].includes(difficulty), id);
      assert.equal(difficulty, codingDifficulty(id), id);
    }
    return { value: { picks: ['gaps-between-readings'], focus: 'Scan the row', rationale: 'Try something smaller.' } };
  });
  assert.equal(result.source, 'fallback');
  assert.equal(result.picks[0], 'bank-club-budget');
});

test('correct writing respects the coding pace while partial writing can identify a linked earlier exercise', async () => {
  const advanced = attempt('cut-and-deal', true);
  const text = { kind: 'text', questionId: 'foundation-run-trace', attemptId: 'text-receipt',
    answer: 'The current run resets and the best run stays.', recordedAt: '2026-12-01T10:00:00.000Z' };
  const progress = { [advanced.questionId]: { solved: true, attempts: 1, latest: advanced, best: advanced } };
  for (const verdict of ['correct', 'partial', 'incorrect']) {
    const result = await analyzePractice({ ...evidence, progress, attempt: { ...text, grade: { verdict, feedback: 'Trace the last letter.' } } }, async (request) => {
      const input = JSON.parse(request.input);
      assert.equal(input.candidates.some(({ id }) => id === 'longest-run'), verdict !== 'correct');
      assert.ok(input.candidates.some(({ id }) => id === 'rail-switch-log'));
      return { value: { picks: ['longest-run'], focus: 'Track the run', rationale: 'Check the last update.' } };
    });
    assert.equal(result.source, verdict === 'correct' ? 'fallback' : 'model');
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
  const repair = adaptiveExercise(overlap.picks[0]);
  assert.equal(repair?.skillId, 'simultaneous-updates', JSON.stringify(overlap));
  assert.equal(repair.role, 'prerequisite');

  // Keep the complete submission record fixed; change only what the student discussed in Ask.
  const input = await analyzePractice({ ...evidence, conversations: [{scope: 'general', turns: [{
    question: 'I figured out the overlapping colours. I still cannot read two integers from one input line and add them. I got 138 instead of 21 for 13 and 8. Can I practise that first?',
    reply: 'Which values are text when you join them?'
  }]}] }, measured);
  assert.equal(input.source, 'model');
  assert.equal(input.picks[0], 'two-baskets', JSON.stringify(input));
  console.log({ overlap, input });
});
