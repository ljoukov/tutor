import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { configureChatGptCodexProxy } from '@ljoukov/llm';
import { createServer, loadEnv } from 'vite';

const proxy = 'https://recommendation-model.example.test/responses';
const questionId = 'adjacent-colours';
const attempt = {
  questionId, attemptId: 'internal-attempt', recordedAt: '2026-11-30T10:00:00.000Z',
  passed: false, passedCases: 2, totalCases: 5
};
const codePath = '/submissions/7/code.py';
const chatPath = '/ask/adjacent-colours/thread-8/turn-9.json';
const exactCode = 'print(list(zip(row[::2], row[1::2])))  # saved code marker';
const exactReply = 'Write the neighboring pairs of A, B, C out by hand first. Ask reply marker.';
const codeSource = { problemId: questionId, event: 'saved-internal-attempt', at: attempt.recordedAt, label: 'Code submission' };
const chatSource = { problemId: questionId, event: 'ask-earlier-private-turn', at: '2026-11-29T10:00:00.000Z', label: 'Ask conversation' };
const paperEvidence = [{
  year: 2025, endedAt: Date.parse(attempt.recordedAt), score: null, maximum: 100,
  questions: [{ number: 1, coding: { score: 0, maximum: 25 }, written: { score: null, maximum: 8 } }]
}];
const introduction = { topicId: 'shortest-routes', why: 'Add practice comparing several routes to a target.',
  milestone: 'Explain the first repeat that can be ignored when tracking reachable states.' };
const strategicCheckpoint = { action: 'Try a short no-help mixed set.',
  standard: 'Write one trace and mark coding and written parts separately.' };
const evidence = {
  attempt,
  recentAttempts: [attempt],
  progress: { [questionId]: { solved: false, attempts: 1, latest: attempt, best: attempt } },
  conversations: [{
    scope: 'exercise/' + questionId,
    turns: [{ question: 'Where should I look in the loop?', reply: exactReply }]
  }],
  submittedCode: new Map([[attempt.attemptId, { text: exactCode }]])
};

function providerCalls(...calls) {
  const output = calls.map(([callId, name, args]) => ({
    type: 'function_call', id: 'fc_' + callId, call_id: callId, name,
    arguments: JSON.stringify(args), status: 'completed'
  }));
  const events = [
    ...output.map((item, index) => ({ type: 'response.output_item.done', output_index: index, item })),
    { type: 'response.completed', response: { status: 'completed', model: 'gpt-6.2-sol', output: [] } }
  ];
  return new Response(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(''), {
    headers: { 'content-type': 'text/event-stream' }
  });
}

function toolResult(request, callId) {
  const item = request.input.find(({ type, call_id }) => type === 'function_call_output' && call_id === callId);
  assert.ok(item, 'Missing result for ' + callId);
  return JSON.parse(item.output);
}

function makeArchive() {
  const reads = [];
  const files = new Map([
    [codePath, { text: exactCode, evidence: codeSource }],
    [chatPath, { text: JSON.stringify({ question: 'Where should I look in the loop?', reply: exactReply }), evidence: chatSource }]
  ]);
  const directories = new Map([
    ['/', [
      { path: '/submissions', kind: 'directory', label: 'Saved coding attempts' },
      { path: '/ask', kind: 'directory', label: 'Saved Ask sessions' }
    ]],
    ['/submissions', [
      { path: codePath, kind: 'file', label: 'Code submitted for Adjacent colours', at: codeSource.at, problemId: questionId }
    ]],
    ['/ask', [
      { path: chatPath, kind: 'file', label: 'Earlier Ask turn about Adjacent colours', at: chatSource.at, problemId: questionId }
    ]]
  ]);
  const listCalls = [];
  const archive = {
    async list({ path, cursor }) {
      listCalls.push({ path, cursor });
      const entries = directories.get(path);
      return entries ? { status: 'ok', path, entries, nextCursor: null } : { status: 'not-found' };
    },
    async read({ path, offset }) {
      reads.push({ path, offset });
      const file = files.get(path);
      if (!file) return { status: 'not-found' };
      return { status: 'ok', path, text: file.text.slice(offset ?? 0), evidence: file.evidence,
        work: path.startsWith('/submissions/'), nextOffset: null };
    }
  };
  return { archive, listCalls, reads };
}

async function loadAnalysis(t, transport) {
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false } });
  const fetch = globalThis.fetch;
  configureChatGptCodexProxy(transport ?? null);
  t.after(async () => {
    globalThis.fetch = fetch;
    configureChatGptCodexProxy(null);
    await vite.close();
  });
  const [{ practiceOptions }, analysis] = await Promise.all([
    vite.ssrLoadModule('/src/lib/curriculum/next-exercise.ts'),
    vite.ssrLoadModule('/src/lib/server/recommendation-analysis.ts')
  ]);
  return { ...analysis, practiceOptions };
}

function loadLiveAnalysis(t) {
  const local = loadEnv('tutor-live', process.cwd(), 'LLM_AUTH_');
  for (const name of ['LLM_AUTH_URL', 'LLM_AUTH_API_KEY']) {
    if (process.env[name] || !local[name]) continue;
    process.env[name] = local[name];
    t.after(() => { delete process.env[name]; });
  }
  assert.ok(process.env.LLM_AUTH_URL && process.env.LLM_AUTH_API_KEY,
    'Use the configured BIO subscription or the ignored .env.tutor-live.local file.');
  return loadAnalysis(t);
}

test('recommendation agent opens session evidence on demand and keeps real source citations', { timeout: 15_000 }, async (t) => {
  const { analyzePractice } = await loadAnalysis(t, { url: proxy, apiKey: 'test-recommendation-key' });
  const { archive, listCalls, reads } = makeArchive();
  const read = archive.read;
  const bothOpened = Promise.withResolvers();
  archive.read = async (args) => {
    const result = await read(args);
    if (reads.length === 2) bothOpened.resolve();
    await Promise.race([
      bothOpened.promise,
      setTimeout(2_000, undefined, { ref: false }).then(() => assert.fail('Independent archive reads started sequentially.'))
    ]);
    return result;
  };
  let round = 0;
  let recommendedId;
  globalThis.fetch = async (url, init) => {
    assert.equal(url, proxy);
    const request = JSON.parse(init.body);
    assert.equal(request.parallel_tool_calls, true);
    assert.deepEqual(request.tools.map(({ name }) => name).sort(),
      ['list_session_files', 'read_session_file', 'submit_recommendation']);
    switch (++round) {
      case 1: {
        const submit = request.tools.find(({ name }) => name === 'submit_recommendation');
        assert.doesNotMatch(JSON.stringify(submit.parameters), /"\$ref":"#\/definitions\/[^/"]+\//u,
          'The provider accepts schema references only to top-level definitions.');
        assert.doesNotMatch(init.body, /saved code marker|Ask reply marker|internal-attempt|earlier-private-turn/);
        const learner = request.input.find(({ role }) => role === 'user');
        const prompt = typeof learner?.content === 'string' ? learner.content : learner?.content?.[0]?.text;
        assert.ok(prompt);
        const { candidates, skills, paperEvidence: papers } = JSON.parse(prompt);
        assert.deepEqual(papers, paperEvidence);
        assert.ok(skills.some(({ id, attempted }) => id === introduction.topicId && !attempted));
        assert.ok(submit.parameters.properties.assessment.properties.plan, 'The provider tool must accept the strategic plan.');
        assert.ok(submit.parameters.properties.assessment.properties.pattern, 'The provider tool must accept a grounded comparison.');
        recommendedId = candidates[0].id;
        return providerCalls(['call_list', 'list_session_files', { path: '/' }]);
      }
      case 2: {
        const listing = toolResult(request, 'call_list');
        assert.equal(listing.status, 'ok');
        assert.deepEqual(listing.entries.map(({ path }) => path), ['/review', '/submissions', '/ask']);
        assert.doesNotMatch(init.body, /saved code marker|Ask reply marker/);
        return providerCalls(
          ['call_submissions', 'list_session_files', { path: '/submissions' }],
          ['call_ask', 'list_session_files', { path: '/ask' }]
        );
      }
      case 3: {
        assert.equal(toolResult(request, 'call_submissions').entries[0].path, codePath);
        assert.equal(toolResult(request, 'call_ask').entries[0].path, chatPath);
        assert.doesNotMatch(init.body, /saved code marker|Ask reply marker/);
        return providerCalls(
          ['call_code', 'read_session_file', { path: codePath }],
          ['call_chat', 'read_session_file', { path: chatPath }]
        );
      }
      case 4: {
        const code = toolResult(request, 'call_code');
        const chat = toolResult(request, 'call_chat');
        assert.equal(code.text, exactCode);
        assert.equal(JSON.parse(chat.text).reply, exactReply);
        assert.match(chat.evidenceKey, /^E\d+$/);
        assert.match(code.evidenceKey, /^E\d+$/);
        assert.notEqual(code.evidenceKey, chat.evidenceKey);
        assert.doesNotMatch(init.body, /internal-attempt|earlier-private-turn/);
        return providerCalls(['call_submit', 'submit_recommendation', {
          picks: [recommendedId], focus: 'Overlapping pairs', rationale: 'Trace consecutive pairs across one row.',
          assessment: {
            summary: 'The student can form pairs but still needs to check how a middle item is reused.', coaching: 'trace',
            strengths: [{ title: 'Comparing representations', observation: 'This claim lacks a saved record.', evidence: ['E9999'] }],
            growthEdge: { title: 'Reusing the middle item', observation: 'Compare adjacent and disjoint pairs.',
              evidence: [code.evidenceKey, chat.evidenceKey] },
            outlook: null,
            pattern: { comparison: 'within-problem', title: 'Overlap stays unresolved after a cue',
              observation: 'The submitted code still used disjoint pairs after the prompt to trace neighbours.',
              nextCheck: 'Ask for the pair list on three new items before the learner runs the code.',
              evidence: [code.evidenceKey, chat.evidenceKey] },
            plan: { extend: { topicId: 'grid-rules', why: 'Carry overlapping update reasoning from pairs to neighboring cells.',
              milestone: 'Trace two updates with a shared cell before writing the program.', evidence: [code.evidenceKey] },
              introduce: [introduction], checkpoint: strategicCheckpoint },
            probe: { questionId: recommendedId, why: 'Check the reasoning on a fresh example.',
              successCheck: 'Predict which pairs share a middle item before running the code.',
              ifReady: 'Try the same scan on a differently formatted input.', ifBlocked: 'Trace three items, then try another input.' }
          }
        }]);
      }
      default:
        assert.fail('The terminal recommendation should stop the agent.');
    }
  };

  const result = await analyzePractice({ ...evidence, paperEvidence }, undefined, archive);
  assert.equal(round, 4);
  assert.deepEqual(listCalls.map(({ path }) => path).sort(), ['/', '/ask', '/submissions']);
  assert.deepEqual(reads.map(({ path }) => path).sort(), [chatPath, codePath]);
  assert.equal(result.source, 'model');
  assert.deepEqual(result.picks, [recommendedId]);
  assert.deepEqual(result.analysis.profile.growthEdge, {
    title: 'Reusing the middle item', observation: 'Compare adjacent and disjoint pairs.', evidence: [codeSource, chatSource]
  });
  assert.deepEqual(result.analysis.profile.pattern, {
    comparison: 'within-problem', title: 'Overlap stays unresolved after a cue',
    observation: 'The submitted code still used disjoint pairs after the prompt to trace neighbours.',
    nextCheck: 'Ask for the pair list on three new items before the learner runs the code.', evidence: [codeSource, chatSource]
  });
  assert.deepEqual(result.analysis.profile.strengths, []);
  assert.deepEqual(result.analysis.profile.plan.extend.evidence, [codeSource]);
  assert.deepEqual(result.analysis.profile.plan.introduce, [introduction]);
  assert.deepEqual(result.analysis.profile.plan.checkpoint, strategicCheckpoint);
  assert.equal(result.analysis.profile.probe.questionId, recommendedId);
  assert.deepEqual(result.analysis.covered, { from: chatSource.at, to: codeSource.at, coding: 1, written: 0, ask: 1 });
});

test('live recommendation agent explores a representative saved session', {
  skip: process.env.BIO_LIVE_SESSION_ANALYSIS !== '1', timeout: 190_000
}, async (t) => {
  const { analyzePractice } = await loadLiveAnalysis(t);
  const { archive, reads } = makeArchive();
  const result = await analyzePractice({ ...evidence, submittedCode: undefined, conversations: [] }, undefined, archive);
  assert.ok(reads.some(({ path }) => path === codePath || path === chatPath), 'The agent did not open the saved evidence.');
  assert.equal(result.source, 'model');
  assert.ok(result.picks.length > 0 && result.picks.every((id) => id !== questionId));
  assert.ok(result.analysis?.profile, 'The agent did not return a grounded performance brief.');
  const { strengths, growthEdge, outlook, probe, plan } = result.analysis.profile;
  assert.ok([...strengths, growthEdge, outlook].some((claim) => claim?.evidence.some(({ event }) =>
    event === chatSource.event || event === codeSource.event)), 'No claim cites a saved submission or Ask turn.');
  assert.equal(probe?.questionId, result.picks[0], 'The proposed probe did not match the next exercise.');
  assert.ok(plan?.introduce.length || plan?.checkpoint?.standard, 'The assessment did not describe progress beyond the next exercise.');
  assert.ok(plan.introduce.every(({ why, milestone }) => why && milestone));
});

function makeLongitudinalArchive() {
  const longestRun = [
    'row = input()', 'start = best = 0', 'for i in range(1, len(row)):',
    '    if row[i] != row[i - 1]:', '        best = max(best, i - start)', '        start = i'
  ].join('\n');
  const marketDay = [
    'n = int(input())', 'day, best_day, best = None, None, None', 'total = 0',
    'for _ in range(n):', '    number, change = map(int, input().split())',
    '    if number != day:', '        if day is not None and (best is None or total > best):',
    '            best_day, best = day, total', '        day, total = number, 0', '    total += change',
    'print("NONE" if best_day is None else f"{best_day} {best}")'
  ].join('\n');
  const lookAndSay = [
    'from itertools import groupby', 'rounds, row = input().split()', 'for _ in range(int(rounds)):',
    '    row = "".join(str(sum(1 for _ in letters)) + letter for letter, letters in groupby(row))', 'print(row)'
  ].join('\n');

  const records = [
    { id: 'first-scan', problem: 'next-ticket', at: '2026-11-30T09:00:00.000Z', cases: [7, 7],
      assessment: { mode: 'check', assistance: 'none' }, code: 'print(int(input()) + 1)' },
    { id: 'first-run', problem: 'longest-run', at: '2026-11-30T10:00:00.000Z', cases: [4, 8],
      code: longestRun + '\nprint(best)' },
    { id: 'fixed-run', problem: 'longest-run', at: '2026-11-30T10:14:00.000Z', cases: [8, 8],
      code: longestRun + '\nprint(max(best, len(row) - start))' },
    { id: 'market-run', problem: 'bank-market-day', at: '2026-12-02T11:42:00.000Z', cases: [4, 7], code: marketDay },
    { id: 'later-run', problem: 'look-and-say', at: '2026-12-04T14:30:00.000Z', cases: [6, 6],
      assessment: { mode: 'transfer', assistance: 'none' }, code: lookAndSay }
  ];
  const turns = [
    { id: 'boundary-cue', problem: 'longest-run', at: '2026-11-30T10:09:00.000Z',
      question: 'Why does this print 1 for ABB?', reply: 'Trace where BB gets counted. What happens when the input ends before a different letter appears?' },
    { id: 'syntax-reference', problem: 'bank-market-day', at: '2026-12-02T11:30:00.000Z',
      question: 'How do I read two integers from one input line?', reply: 'For a row containing 12 9, use a, b = map(int, input().split()).' }
  ];
  const files = new Map();
  for (const [id, prompt] of [
    ['next-ticket', 'Read a single ticket number and print the next number.'],
    ['longest-run', 'Print the length of the longest consecutive group of equal letters in a nonempty string.'],
    ['bank-market-day', 'Add signed takings by day in sorted records. Print the earliest day with the highest total, or NONE for no records.'],
    ['look-and-say', 'For each round, replace each consecutive group of one character with its count followed by the character.']
  ]) files.set(`/problems/python/${id}.json`, { text: JSON.stringify({ id, prompt }) });
  const directories = new Map([['/', [
    { path: '/submissions', kind: 'directory', label: 'Saved coding attempts' },
    { path: '/ask', kind: 'directory', label: 'Saved Ask discussions' }
  ]], ['/submissions', []], ['/ask', []]]);
  function register(path, event, problemId, at, label, body) {
    files.set(path, { text: JSON.stringify(body), evidence: { problemId, event, at, label } });
    const dir = path.slice(0, path.lastIndexOf('/'));
    directories.get(dir).push({ path, kind: 'file', label, problemId, at });
  }
  const progress = {};
  const attempts = records.map(({ id, problem, at, cases: [passedCases, totalCases], assessment, code }) => {
    const passed = passedCases === totalCases;
    const attempt = { questionId: problem, attemptId: id, recordedAt: at, passed, passedCases, totalCases, assessment };
    progress[problem] = { solved: passed, attempts: (progress[problem]?.attempts ?? 0) + 1, latest: attempt, best: attempt };
    const { attemptId: _attemptId, ...publicAttempt } = attempt;
    register(`/submissions/${id}.json`, 'saved-' + id, problem, at, passed ? 'Accepted submission' : 'Code submission',
      { ...publicAttempt, submissionCode: { text: code }, problem: `/problems/python/${problem}.json` });
    return attempt;
  });
  for (const { id, problem, at, question, reply } of turns) {
    register(`/ask/${id}.json`, 'ask-' + id, problem, at, 'Ask conversation',
      { question, reply, askedAt: at, status: 'answered', problem: `/problems/python/${problem}.json` });
  }
  const reads = new Set();
  const archive = {
    async list({ path }) {
      const entries = directories.get(path);
      return entries ? { status: 'ok', path, entries, nextCursor: null } : { status: 'not-found' };
    },
    async read({ path, offset }) {
      const file = files.get(path);
      if (!file) return { status: 'not-found' };
      if (file.evidence) reads.add(file.evidence.event);
      return { status: 'ok', path, text: file.text.slice(offset ?? 0), evidence: file.evidence,
        work: path.startsWith('/submissions/'), nextOffset: null };
    }
  };
  return { evidence: { attempt: attempts.at(-1), recentAttempts: attempts, progress, conversations: [] }, archive, reads };
}

test('live review explains boundary handling and ranks useful next exercises', {
  skip: process.env.BIO_LIVE_SESSION_ANALYSIS !== '1', timeout: 190_000
}, async (t) => {
  const { analyzePractice, fallbackRecommendation, practiceOptions } = await loadLiveAnalysis(t);
  const { evidence, archive, reads } = makeLongitudinalArchive();
  const choices = practiceOptions(evidence.progress, evidence.attempt);
  const byId = new Map(choices.map(({ question: { id, title }, skillId, kind }) => [id, { id, title, skillId, kind }]));
  const result = await analyzePractice(evidence, undefined, archive);
  const picks = result.picks.map((id) => byId.get(id));
  const { strengths, growthEdge, outlook, pattern } = result.analysis?.profile ?? {};
  const findings = [...(strengths ?? []), growthEdge, outlook, pattern].filter(Boolean);
  t.diagnostic(JSON.stringify({ picks, focus: result.focus, rationale: result.rationale,
    reads: [...reads], pattern, findings: findings.map(({ title, evidence }) =>
    ({ title, events: evidence.map(({ event }) => event) })) }));
  assert.equal(result.source, 'model', 'The model must rank from the eligible pool to avoid the course fallback.');
  assert.equal(picks.length, fallbackRecommendation(evidence).picks.length, 'Fill the available recommendation slots.');
  assert.equal(new Set(result.picks).size, picks.length, 'List each next exercise once.');
  assert.ok(picks.every(Boolean), 'Each exercise should be available to start now.');
  if (picks.length > 1 && new Set(choices.filter(({ kind }) => kind !== 'repair').map(({ skillId }) => skillId)).size > 1) {
    assert.ok(new Set(picks.map(({ skillId }) => skillId)).size > 1, 'Offer genuinely different practice when the pool supports it.');
  }
  assert.ok(result.rationale, 'Explain the first recommendation.');
  assert.ok(pattern, 'The review did not investigate a performance pattern.');
  assert.equal(pattern.comparison, 'across-problems');
  const linkedWork = pattern.evidence.filter(({ event }) => event.startsWith('saved-'));
  assert.ok(new Set(linkedWork.map(({ problemId }) => problemId)).size >= 2, 'Two different problems should support the inference.');
  for (const { event } of linkedWork) assert.ok(reads.has(event), 'Check the saved work before drawing conclusions from it.');
  assert.ok(linkedWork.some(({ problemId }) => problemId === 'bank-market-day'), 'Confront the recurrence on a differently formatted problem.');
  assert.ok(reads.has('saved-later-run'), 'Check the later successful alternative before drawing a conclusion.');
  assert.ok(findings.some(({ evidence }) => evidence.some(({ event }) => event === 'saved-later-run')),
    'Account for the later successful alternative somewhere in the review.');
  assert.match(pattern.title + ' ' + pattern.observation, /\b(?:last|final|end|EOF|trailing|closing|boundar\w*|terminat\w*)\b/i);
  assert.match(pattern.nextCheck, /\b(?:trace|predict|write|create|design|construct|invent|case|explain)\b/i);
  assert.doesNotMatch(pattern.observation, /\b(?:has mastered|always misses|never handles)\b/i);
});
