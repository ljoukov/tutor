import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite, adaptiveExercise, analyzePractice, fallbackRecommendation, codingDifficulty, sessionAnalysisVersion;
before(async () => {
  vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  ({ analyzePractice, fallbackRecommendation } = await vite.ssrLoadModule('/src/lib/server/recommendation-analysis.ts'));
  ({ adaptiveExercise } = await vite.ssrLoadModule('/src/lib/curriculum/skills.ts'));
  ({ codingDifficulty } = await vite.ssrLoadModule('/src/lib/curriculum/difficulty.ts'));
  ({ sessionAnalysisVersion } = await vite.ssrLoadModule('/src/lib/progress/session-analysis.ts'));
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

test('a direct cross-topic step reaches the model and fallback without an Ask conversation', async () => {
  const failed = attempt('longest-run', false);
  const sample = { attempt: failed, recentAttempts: [failed], conversations: [],
    progress: { 'longest-run': { solved: false, attempts: 1, latest: failed, best: failed } } };
  assert.equal(fallbackRecommendation(sample).picks[0], 'stone-removals');
  const recommendation = await analyzePractice(sample, async ({ input }) => {
    const [first] = JSON.parse(input).candidates;
    assert.equal(first.purpose, 'repair');
    assert.equal(first.id, 'stone-removals');
    assert.equal(first.skillId, 'simultaneous-updates');
    assert.match(first.reason, /consecutive letters/);
    return { value: { picks: [first.id], focus: 'Runs', rationale: 'Compare adjacent letters.' } };
  });
  assert.equal(recommendation.source, 'model');
  assert.equal(recommendation.picks[0], 'stone-removals');
});

test('selects only available exercises and sends bounded evidence without account or event identifiers', async () => {
  const testEvidence = { ...evidence, email: 'private@example.test', account: 'private-account',
    conversations: [...evidence.conversations, ...Array.from({length: 8}, () => ({
      scope: 'general', turns: Array.from({length: 8}, () => ({question:'q'.repeat(20000), reply:'a'.repeat(20000)}))
    }))] };
  const recommend = await analyzePractice(testEvidence, async (request) => {
    assert.equal(request.model, 'experimental-chatgpt-gpt-6.3-astra');
    assert.equal(request.access, 'subscription');
    assert.equal(request.speed, 'standard');
    assert.equal(request.thinkingLevel, 'medium');
    assert.equal(request.thinkingLevelPolicy, 'strict');
    assert.doesNotMatch(request.input, /private-event-id|private-account|private@example/);
    const input = JSON.parse(request.input);
    assert.equal(input.conversations[0].turns[0].code, evidence.conversations[0].turns[0].code);
    assert.ok(JSON.stringify(input.conversations).length < 15_000);
    assert.equal(input.skills.length, 37);
    assert.equal(input.paperEvidence, null);
    assert.ok(input.candidates.length <= 16);
    assert.equal(input.candidates[0].purpose, 'repair');
    assert.ok(input.candidates.every(({id}) => !['adjacent-colours', 'longest-run'].includes(id)));
    return { value: { picks: [input.candidates[0].id], focus: 'Overlapping pairs', rationale: 'Trace consecutive pairs across one row.' } };
  });
  assert.equal(recommend.source, 'model');
});

test('stores a concise observation, valid citations and a check for the first recommendation', async () => {
  const result = await analyzePractice(evidence, async ({ input }) => {
    const payload = JSON.parse(input);
    const saved = payload.current.evidence;
    const questionId = payload.candidates[0].id;
    return { value: {
      picks: [questionId], focus: 'Pair boundaries', rationale: 'Trace overlapping pairs.',
      assessment: {
        coaching: 'trace',
        observation: { comparison: 'observation', text: 'Two cases pass.',
          evidence: ['invented', saved, saved] },
        nextCheck: { questionId, successCheck: 'Predict the adjacent pairs before running the code.',
          ifBlocked: 'Give one cue about the middle element, then switch to a fresh row.' }
      }
    } };
  });
  assert.deepEqual(result.analysis.observation, {
    text: 'Two cases pass.', comparison: 'observation',
    evidence: [{ event: 'saved-' + current.attemptId, problemId: current.questionId,
      at: current.recordedAt, label: 'Code submission' }]
  });
  assert.equal(result.analysis.nextCheck.questionId, result.picks[0]);
  assert.match(result.analysis.nextCheck.ifBlocked, /one cue/);
  assert.deepEqual(result.analysis.covered, { from: current.recordedAt, to: current.recordedAt, coding: 1, written: 0, ask: 0 });
});

test('a comparison needs distinct work from the episodes it describes', async () => {
  const submittedCode = new Map([
    [completed.attemptId, { text: 'best = max(best, current)' }],
    [current.attemptId, { text: 'pairs = list(zip(row[::2], row[1::2]))' }]
  ]);
  const assess = (code, comparison = 'across-problems', repeat = false) => analyzePractice({ ...evidence, submittedCode: code },
    async ({ input }) => {
      const payload = JSON.parse(input);
      const earlier = payload.recentSubmissions[0].evidence;
      return { value: {
        picks: [payload.candidates[0].id], focus: 'Carry state across a boundary.', rationale: 'Trace the next adjacent pair.',
        assessment: { nextCheck: null, coaching: 'trace', observation: {
          comparison,
          text: 'The earlier scan carries a maximum across runs. The pair loop advances by two and leaves out one pair.',
          evidence: [earlier, repeat ? earlier : payload.current.evidence, 'invented']
        } }
      } };
    });
  const accepted = await assess(submittedCode);
  assert.deepEqual(accepted.analysis.observation.evidence.map(({ problemId }) => problemId), ['longest-run', 'adjacent-colours']);
  assert.equal(accepted.analysis.covered.coding, 2);
  assert.equal((await assess(new Map())).analysis, undefined, 'verdicts alone do not establish reasoning');
  assert.equal((await assess(submittedCode, 'across-problems', true)).analysis, undefined, 'one event is not a comparison');
  assert.equal((await assess(submittedCode, 'within-problem')).analysis, undefined, 'within-problem means one problem');
});

test('prior evidence is anonymized context and cannot replace the current observation or check', async () => {
  const priorSource = { problemId: 'longest-run', event: 'saved-private-historical-receipt',
    at: '2026-10-03T10:00:00.000Z', label: 'Accepted submission' };
  const observation = { text: 'Preserved the best length across runs.', comparison: 'observation', evidence: [priorSource] };
  const previous = { picks: [], focus: 'State changes', rationale: 'Try a new boundary.', source: 'model', analysis: {
    version: sessionAnalysisVersion, coaching: 'trace', observation,
    covered: { from: priorSource.at, to: priorSource.at, coding: 1, written: 0, ask: 0 },
    nextCheck: { questionId: 'old-probe', successCheck: 'Predict a boundary.', ifBlocked: 'Cue the transition.' }
  } };
  const result = await analyzePractice({ ...evidence, previous,
    recentEvaluations:[{ id:'private-run-event', questionId:current.questionId, at:Date.parse(current.recordedAt),
      kind:'run', outcome:'runner-error' }] }, async ({ input }) => {
    assert.ok(Buffer.byteLength(input) <= 88_000);
    assert.doesNotMatch(input, /private-historical-receipt|old-probe|private-run-event/);
    const payload = JSON.parse(input);
    assert.equal(payload.priorAssessment.through, priorSource.at);
    assert.equal(payload.priorAssessment.observation, observation.text);
    assert.equal(payload.recentEvaluations[0].outcome, 'runner-error');
    const citation = payload.priorAssessment.evidence[0];
    assert.match(citation, /^E[0-9]+$/);
    return { value: { picks: [payload.candidates[0].id], focus: 'Pair boundaries', rationale: 'Trace neighboring pairs.',
      assessment: { coaching: 'trace', nextCheck: null,
        observation: { text: observation.text, comparison: 'observation', evidence: [citation] } } } };
  });
  assert.equal(result.analysis.observation.text, 'The latest submission passed 2 of 5 test cases.');
  assert.deepEqual(result.analysis.observation.evidence.map(({ event }) => event), ['saved-' + current.attemptId]);
  assert.equal(result.analysis.covered.to, current.recordedAt);
  assert.equal(result.analysis.nextCheck, null);
});

test('an older observation alone falls back to the latest written grade and retains the valid next check', async () => {
  const latest = { kind: 'text', questionId: 'foundation-run-trace', attemptId: 'current-text',
    answer: 'Only the new group matters.', grade: { verdict: 'partial', feedback: 'Trace the last group.' },
    recordedAt: '2026-12-29T12:00:00.000Z' };
  const result = await analyzePractice({ ...evidence, attempt: latest }, async ({ input, instructions }) => {
    assert.match(instructions, /Cite current\.evidence/);
    const payload = JSON.parse(input);
    const questionId = payload.candidates[0].id;
    return { value: { picks: [questionId], focus: 'Pair boundaries', rationale: 'Trace neighbouring pairs.',
      assessment: { coaching: 'trace',
        nextCheck: { questionId, successCheck: 'Predict every pair.', ifBlocked: 'Circle the shared letter.' },
        observation: { comparison: 'observation', text: 'An older scan passes.',
          evidence: [payload.recentSubmissions[0].evidence] } } } };
  });
  assert.equal(result.analysis.observation.text, 'The latest written answer was marked partial.');
  assert.equal(result.analysis.observation.evidence[0].event, 'written-current-text');
  assert.equal(result.analysis.covered.written, 1);
  assert.equal(result.analysis.covered.to, latest.recordedAt);
  assert.equal(result.analysis.nextCheck.questionId, result.picks[0]);
});

test('uses timed paper marks as context without treating them as coding outcomes', async () => {
  const paperEvidence = [{
    year: 2025, endedAt: Date.parse(current.recordedAt), score: null, maximum: 100,
    questions: [{ number: 1, coding: { score: 0, maximum: 25 }, written: { score: null, maximum: 8 } }]
  }];
  await analyzePractice({ ...evidence, paperEvidence }, async ({ input, instructions }) => {
    const payload = JSON.parse(input);
    assert.deepEqual(payload.paperEvidence, paperEvidence);
    assert.match(instructions, /Separate timed paper marks from practice results/);
    assert.equal(payload.skills.find(({ id }) => id === '3.02').attempted, false);
    return { value: { picks: [payload.candidates[0].id], focus: 'Pair boundaries', rationale: 'Trace neighboring pairs.' } };
  });
});

test('drops checks for a different problem or fallback while retaining linked evidence', async () => {
  for (const invalidPick of [false, true]) {
    const result = await analyzePractice(evidence, async ({ input }) => {
      const payload = JSON.parse(input);
      const candidate = payload.candidates[0].id;
      return { value: {
        picks: [invalidPick ? 'ineligible' : candidate], focus: 'Pair boundaries', rationale: 'Trace neighboring pairs.',
        assessment: {
          coaching: 'trace',
          observation: { comparison: 'observation', text: 'The first attempt passes only some cases.',
            evidence: [payload.current.evidence] },
          nextCheck: { questionId: invalidPick ? candidate : 'different-problem',
            successCheck: 'Predict the adjacent pairs in four readings.', ifBlocked: 'Cue the shared middle reading.' }
        }
      } };
    });
    assert.equal(result.source, invalidPick ? 'fallback' : 'model');
    assert.equal(result.analysis.nextCheck, null);
    assert.equal(result.analysis.observation.evidence[0].event, 'saved-' + current.attemptId);
  }
});

test('keeps the model pick without displaying an unsupported review', async () => {
  const result = await analyzePractice(evidence, async ({ input }) => ({ value: {
    picks: [JSON.parse(input).candidates[0].id], focus: 'Pair boundaries', rationale: 'Trace neighboring pairs.',
    assessment: { coaching: 'trace', nextCheck: null,
      observation: { comparison: 'observation', text: 'No matching record.', evidence: ['invented'] } }
  } }));
  assert.equal(result.source, 'model');
  assert.equal(result.analysis, undefined);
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
    assert.match(request.instructions, /grader(?:'s)? verdict/);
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

test('a cluster of accepted Q1 work exposes the next Easy Q2 topics to the model and fallback', async () => {
  const ids = ['next-ticket', 'longest-run', 'display-reading', 'two-baskets', 'square-flooring', 'packing-trays'];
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
    assert.ok(input.candidates.every(({ purpose, stage }) => purpose === 'check' && stage === 'State and simulation'));
    for (const { id, difficulty } of input.candidates) {
      assert.equal(difficulty, 'Easy', id);
      assert.equal(difficulty, codingDifficulty(id), id);
    }
    return { value: { picks: ['gaps-between-readings'], focus: 'Scan the row', rationale: 'Try something smaller.' } };
  });
  assert.equal(result.source, 'fallback');
  assert.equal(result.picks[0], 'counter-queue');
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

test('live subscription recommends a scoped repair when the discussion confirms the observed gap', {
  skip: process.env.BIO_LIVE_RECOMMENDATION !== '1', timeout: 315_000
}, async () => {
  const { generateJson } = await import('@ljoukov/llm');
  let choices;
  async function measured(request) {
    choices = JSON.parse(request.input).candidates;
    const generated = await generateJson(request);
    const serving = generated.result;
    assert.match(serving.modelVersion, /^gpt-6\.3-astra(?:-|$)/);
    assert.equal(serving.requestedSpeed, 'standard');
    assert.equal(serving.thinking.effectiveLevel, 'medium');
    console.log(JSON.stringify({model:serving.modelVersion, requestedSpeed:serving.requestedSpeed,
      effectiveSpeed:serving.effectiveSpeed, reasoning:serving.thinking.effectiveLevel}));
    return generated;
  }
  const overlap = await analyzePractice(evidence, measured);
  assert.equal(overlap.source, 'model');
  assert.equal(overlap.picks.length, Math.min(3, choices.length));
  const selected = overlap.picks.map((id) => choices.find((choice) => choice.id === id));
  assert.ok(selected.every(Boolean));
  assert.ok(selected.slice(1).every(({ purpose }) => purpose !== 'repair'));
  assert.match(overlap.focus + ' ' + overlap.rationale, /adjacent|consecutive|pair|overlap/i);
  const repair = adaptiveExercise(overlap.picks[0]);
  assert.equal(repair?.skillId, 'simultaneous-updates', JSON.stringify(overlap));
  assert.equal(overlap.picks[0], 'last-two-digits');
  assert.equal(repair.role, 'application');

  console.log({ picks: selected.map(({ title, topic, purpose }) => ({ title, topic, purpose })), rationale: overlap.rationale });
});

test('revising a solved problem preserves its first pass and evidence from other problems', async () => {
  const { reviewAttempts } = await vite.ssrLoadModule('/src/lib/server/recommendation-analysis.ts');
  const series = Array.from({ length: 49 }, (_, index) => ({
    ...attempt('longest-run', index === 0 || index === 48), attemptId: 'attempt-' + index,
    recordedAt: new Date(Date.UTC(2026, 11, 4, 9, index)).toISOString()
  }));
  const latest = series.at(-1);
  const different = attempt('next-ticket', true);
  const progress = {
    'longest-run': { solved: true, latest, firstSolved: series[0], best: latest, attempts: series.length },
    'next-ticket': { solved: true, latest: different, firstSolved: different, best: different, attempts: 1 }
  };
  const selected = reviewAttempts(progress, latest, series.slice(-43).reverse());
  assert.deepEqual(selected.slice(0, 4), [latest, series.at(-2), series[0], different]);
  assert.equal(new Set(selected.map(row => row.attemptId)).size, 43);
  await analyzePractice({ progress, attempt: latest, recentAttempts: selected, conversations: [] }, async ({ input }) => {
    const data = JSON.parse(input);
    assert.equal(data.current.revisionAfterPass, true);
    assert.equal(data.recentSubmissions[0].revisionAfterPass, true);
    assert.equal(data.recentSubmissions[1].revisionAfterPass, undefined);
    assert.equal(data.recentSubmissions[2].id, 'next-ticket');
    return { value: { picks: [data.candidates[0].id], focus: 'Runs', rationale: 'Check the last group.' } };
  });
});
