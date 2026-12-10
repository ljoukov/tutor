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
      return { status: 'ok', path, text: file.text.slice(offset ?? 0), evidence: file.evidence, nextOffset: null };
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
  return vite.ssrLoadModule('/src/lib/server/recommendation-analysis.ts');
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
  const local = loadEnv('tutor-live', process.cwd(), 'LLM_AUTH_');
  for (const name of ['LLM_AUTH_URL', 'LLM_AUTH_API_KEY']) {
    if (process.env[name] || !local[name]) continue;
    process.env[name] = local[name];
    t.after(() => { delete process.env[name]; });
  }
  assert.ok(process.env.LLM_AUTH_URL && process.env.LLM_AUTH_API_KEY,
    'Use the configured BIO subscription or the ignored .env.tutor-live.local file.');
  const { analyzePractice } = await loadAnalysis(t);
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
