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
    assert.equal(input.paperEvidence, null);
    assert.ok(input.candidates.length <= 16);
    assert.equal(input.candidates[0].purpose, 'repair');
    assert.ok(input.candidates.every(({id}) => !['adjacent-colours', 'longest-run'].includes(id)));
    return { value: { picks: [input.candidates[0].id], focus: 'Overlapping pairs', rationale: 'Trace consecutive pairs across one row.' } };
  });
  assert.equal(recommend.source, 'model');
});

test('keeps supported performance claims, deduplicates links, and counts only cited evidence', async () => {
  const result = await analyzePractice(evidence, async ({ input }) => {
    const payload = JSON.parse(input);
    const saved = payload.recentSubmissions[0].evidence;
    const questionId = payload.candidates[0].id;
    return { value: {
      picks: [questionId], focus: 'Pair boundaries', rationale: 'Trace overlapping pairs.',
      assessment: {
        summary: 'Carries a maximum across runs. Strategy choice on a fresh scan remains open.', coaching: 'trace',
        strengths: [
          { title: 'Preserves a running maximum', observation: 'One accepted submission carries the best length across run boundaries.',
            evidence: ['invented', saved, saved] },
          { title: 'Confident debugging', observation: 'An unsupported observation.', evidence: ['invented'] }
        ],
        growthEdge: { title: 'Pair boundaries', observation: 'An unlinked claim about an unresolved decision.', evidence: [] },
        outlook: null,
        probe: {
          questionId, why: 'Check how pairs share a middle element.',
          successCheck: 'Predict the adjacent pairs for a four-element row before running the code.',
          ifReady: 'Move to adjacent triples with an unfamiliar input format.',
          ifBlocked: 'Give one cue about the middle element, then switch to a fresh row.'
        }
      }
    } };
  });
  assert.deepEqual(result.analysis.profile.strengths, [{
    title: 'Preserves a running maximum', observation: 'One accepted submission carries the best length across run boundaries.',
    evidence: [{ event: 'saved-' + completed.attemptId, problemId: completed.questionId,
      at: completed.recordedAt, label: 'Accepted submission' }]
  }]);
  assert.equal(result.analysis.profile.growthEdge, null);
  assert.equal(result.analysis.profile.outlook, null);
  assert.equal(result.analysis.profile.probe.questionId, result.picks[0]);
  assert.match(result.analysis.profile.probe.ifReady, /adjacent triples/);
  assert.match(result.analysis.profile.probe.ifBlocked, /one cue/);
  assert.deepEqual(result.analysis.covered, { from: completed.recordedAt, to: completed.recordedAt, coding: 1, written: 0, ask: 0 });
});

test('a deeper pattern requires distinct work, rather than a comparison of verdicts', async () => {
  const submittedCode = new Map([
    [completed.attemptId, { text: 'best = max(best, current)' }],
    [current.attemptId, { text: 'pairs = list(zip(row[::2], row[1::2]))' }]
  ]);
  const assess = (code, comparison = 'across-problems', repeat = false) => analyzePractice({ ...evidence, submittedCode: code },
    async ({ input }) => {
      const payload = JSON.parse(input);
      const currentKey = payload.current.evidence;
      const earlierKey = payload.recentSubmissions[0].evidence;
      return { value: {
        picks: [payload.candidates[0].id], focus: 'Carry state across a boundary.', rationale: 'Trace the next adjacent pair.',
        assessment: { summary: 'The iteration rule changes with the shape of the input.', strengths: [], growthEdge: null,
          outlook: null, probe: null, coaching: 'trace', pattern: {
            title: 'Preserving state versus skipping a shared item', comparison,
            observation: 'The earlier scan carries a maximum across runs. The pair loop advances by two and leaves the middle item out of one pair.',
            nextCheck: 'Before coding a fresh three-item rule, have the learner mark every pair that includes the centre item.',
            evidence: [earlierKey, repeat ? earlierKey : currentKey, 'invented']
          } }
      } };
    });
  const accepted = await assess(submittedCode);
  assert.equal(accepted.analysis.profile.pattern.comparison, 'across-problems');
  assert.deepEqual(accepted.analysis.profile.pattern.evidence.map(({ problemId }) => problemId), ['longest-run', 'adjacent-colours']);
  assert.equal(accepted.analysis.covered.coding, 2);
  assert.equal((await assess(new Map())).analysis, undefined, 'verdicts alone do not establish reasoning');
  assert.equal((await assess(submittedCode, 'across-problems', true)).analysis, undefined, 'two references to one event are one observation');
  assert.equal((await assess(submittedCode, 'within-problem')).analysis, undefined, 'within-problem means one problem');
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

test('retains earlier evidence links in the performance brief without reusing a previous probe', async () => {
  const priorSource = { problemId: 'longest-run', event: 'saved-private-historical-receipt',
    at: '2026-10-03T10:00:00.000Z', label: 'Accepted submission' };
  const strength = { title: 'Carries a maximum', observation: 'Preserved the best length across runs.', evidence: [priorSource] };
  const previous = { picks: [], focus: 'State changes', rationale: 'Try a new boundary.', source: 'model', analysis: {
    summary: 'The submission kept the best across runs.', coaching: 'trace',
    covered: { from: priorSource.at, to: priorSource.at, coding: 1, written: 0, ask: 0 }, profile: {
      strengths: [strength], growthEdge: null, outlook: null,
      plan: {
        extend: { topicId: 'grid-rules', why: 'Apply consistent state updates to a grid.',
          milestone: 'Explain two interacting updates before coding.', evidence: [priorSource] },
        introduce: [], checkpoint: null
      },
      probe: { questionId: 'old-probe', why: 'Check near transfer.', successCheck: 'Predict a boundary.',
        ifReady: 'Change the input.', ifBlocked: 'Cue the transition.' }
    }
  } };
  const result = await analyzePractice({ ...evidence, previous }, async ({ input }) => {
    assert.doesNotMatch(input, /private-historical-receipt|old-probe/);
    const payload = JSON.parse(input);
    assert.equal(payload.priorAssessment.through, priorSource.at);
    assert.equal(payload.priorAssessment.strengths[0].title, strength.title);
    const storedCitation = payload.priorAssessment.strengths[0].evidence[0];
    assert.match(storedCitation, /^E\d+$/);
    assert.deepEqual(payload.priorAssessment.plan.extend, {
      ...previous.analysis.profile.plan.extend, evidence: [storedCitation]
    });
    return { value: {
      picks: [payload.candidates[0].id], focus: 'Pair boundaries', rationale: 'Trace neighboring pairs.', assessment: {
        summary: previous.analysis.summary, coaching: 'trace', strengths: [{ ...strength, evidence: [storedCitation] }],
        growthEdge: null, outlook: null, probe: null, plan: payload.priorAssessment.plan
      }
    } };
  });
  assert.deepEqual(result.analysis.profile.strengths, [strength]);
  assert.deepEqual(result.analysis.profile.plan, previous.analysis.profile.plan);
  assert.equal(result.analysis.profile.probe, null);
});

test('keeps a grounded strategic plan even when its topics are outside the next-exercise pool', async () => {
  const extend = { topicId: 'grid-rules', why: 'Carry input-boundary reasoning across to the edges of a grid.',
    milestone: 'Predict the cells affected by two adjacent events.' };
  const routes = { topicId: 'shortest-routes', why: 'Add practice reasoning about reachable positions and equal-length paths.',
    milestone: 'Compare two routes in a fresh setting and justify which is shorter.' };
  const arithmetic = { topicId: 'integer-rules', why: 'Exact rounding is a recurring demand in single-pass programs.',
    milestone: 'Explain the boundary between two rounded values before submitting.' };
  const checkpoint = { action: 'Attempt a short timed mixed set with one written part.',
    standard: 'Mark coding and written work separately and note where time ran out.' };
  const paperEvidence = [{
    year: 2025, endedAt: Date.parse(current.recordedAt), score: null, maximum: 100,
    questions: [{ number: 1, coding: { score: 0, maximum: 25 }, written: { score: null, maximum: 8 } }]
  }];
  const result = await analyzePractice({ ...evidence, paperEvidence }, async (request) => {
    const payload = JSON.parse(request.input);
    assert.match(request.instructions, /self-entered marks/);
    assert.deepEqual(payload.paperEvidence, paperEvidence);
    assert.equal(payload.skills.find(({ id }) => id === 'scan-input').attempted, true);
    const routeSkill = payload.skills.find(({ id }) => id === routes.topicId);
    assert.equal(routeSkill.attempted, false);
    assert.equal(routeSkill.title, 'Shortest paths');
    assert.equal(routeSkill.track, 3);
    assert.ok(!payload.candidates.some(({ id }) => id === 'fewest-corridors'));
    return { value: {
      picks: ['fewest-corridors'], focus: 'Compare paths', rationale: 'Check the route length.',
      assessment: { summary: 'Develop a broader contest foundation alongside the scan work.', coaching: 'verify',
        strengths: [], growthEdge: null, outlook: null, probe: null,
        plan: { extend: { ...extend, evidence: [payload.current.evidence, 'invented', payload.current.evidence] },
          introduce: [
            { ...routes, topicId: 'unknown' }, { ...routes, topicId: 'scan-input' }, extend,
            routes, routes, arithmetic, { ...routes, topicId: 'rank' }
          ], checkpoint }
      }
    } };
  });
  assert.equal(result.source, 'fallback');
  assert.deepEqual(result.picks, fallbackRecommendation(evidence).picks);
  assert.deepEqual(result.analysis.profile.plan, {
    extend: { ...extend, evidence: [{ event: 'saved-' + current.attemptId, problemId: current.questionId,
      at: current.recordedAt, label: 'Code submission' }] }, introduce: [routes, arithmetic], checkpoint
  });
  assert.deepEqual(result.analysis.covered, { from: current.recordedAt, to: current.recordedAt, coding: 1, written: 0, ask: 0 });
});

test('allows a coverage milestone without inventing evidence for an untried topic', async () => {
  const introduce = [{ topicId: 'rank', why: 'Add practice using ordering rules to count possible answers.',
    milestone: 'Explain what changes between two adjacent positions on a fresh short task.' }];
  const result = await analyzePractice({ ...evidence, paperEvidence: [] }, async ({ input }) => {
    const payload = JSON.parse(input);
    assert.deepEqual(payload.paperEvidence, []);
    return { value: { picks: [payload.candidates[0].id], focus: 'Pair boundaries', rationale: 'Trace neighboring pairs.',
      assessment: { summary: 'Recorded coding work covers a few topics.', coaching: 'trace', strengths: [],
        growthEdge: null, outlook: null, probe: null, plan: { introduce, checkpoint: null,
          extend: { ...introduce[0], evidence: ['invented'] } } }
    } };
  });
  assert.deepEqual(result.analysis.profile.plan, { introduce, extend: null, checkpoint: null });
  assert.deepEqual(result.analysis.covered, { from: current.recordedAt, to: current.recordedAt, coding: 0, written: 0, ask: 0 });
});

test('drops probes for a different problem or a fallback while retaining grounded assessment', async () => {
  for (const invalidPick of [false, true]) {
    const result = await analyzePractice(evidence, async ({ input }) => {
      const payload = JSON.parse(input);
      const candidate = payload.candidates[0].id;
      return { value: {
        picks: [invalidPick ? 'ineligible' : candidate], focus: 'Pair boundaries', rationale: 'Trace neighboring pairs.',
        assessment: {
          summary: 'Distinguishing disjoint from adjacent pairs is the next useful check.', coaching: 'trace', strengths: [],
          growthEdge: { title: 'Overlapping pairs', observation: 'The first attempt returns too few pairs.', evidence: [payload.current.evidence] },
          outlook: null, probe: {
            questionId: invalidPick ? candidate : 'different-problem', why: 'Distinguish two pairing strategies.',
            successCheck: 'Predict the adjacent pairs in four readings.', ifReady: 'Change the representation.',
            ifBlocked: 'Cue the shared middle reading.'
          }
        }
      } };
    });
    assert.equal(result.source, invalidPick ? 'fallback' : 'model');
    assert.equal(result.analysis.profile.probe, null);
    assert.equal(result.analysis.profile.growthEdge.evidence[0].event, 'saved-' + current.attemptId);
  }
});

test('keeps the model pick when the review contains no valid claims', async () => {
  const result = await analyzePractice(evidence, async ({ input }) => ({ value: {
    picks: [JSON.parse(input).candidates[0].id], focus: 'Pair boundaries', rationale: 'Trace neighboring pairs.',
    assessment: {
      summary: 'There is little recorded evidence.', coaching: 'trace', strengths: [],
      growthEdge: { title: 'An unsupported edge', observation: 'No matching record.', evidence: ['invented'] },
      outlook: null, probe: null
    }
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
    assert.equal(serving.requestedSpeed, 'standard');
    assert.equal(serving.thinking.effectiveLevel, 'xhigh');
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
  assert.equal(repair.role, 'prerequisite');

  console.log({ picks: selected.map(({ title, topic, purpose }) => ({ title, topic, purpose })), rationale: overlap.rationale });
});
