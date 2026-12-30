import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('signed Ask rejects invalid requests before starting a conversation turn', {
  skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a loopback emulator.'
}, async (t) => {
  assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  process.env.GCP_PROJECT_ID = 'demo-bio-ask-input';
  process.env.FIRESTORE_DATABASE_ID = 'tutor';
  process.env.LLM_AUTH_URL = 'http://127.0.0.1:1';
  process.env.LLM_AUTH_API_KEY = 'local-fixture';
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false } });
  t.after(() => vite.close());
  const { POST } = await vite.ssrLoadModule('/src/routes/api/tutor/+server.ts');
  const { GET } = await vite.ssrLoadModule('/src/routes/api/tutor/stream/+server.ts');
  const id = randomUUID();
  const url = new URL('https://bio.example.test/api/tutor');
  const locals = { user: { id }, authConfigured: true };
  const question = { questionId: 'adjacent-colours' };
  const review = { ...question, action: 'ask', text: 'Why is the while loop not needed?',
    code: 'while True:\n    break', reviewContext: 'Remove a loop that runs exactly once.' };
  function post(data, origin = url.origin) {
    const scope = data.questionId ? 'exercise/' + data.questionId : data.writtenId ? 'written/' + data.writtenId : 'general';
    const request = new Request(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-ask-account': id, origin },
      body: JSON.stringify({ scope, threadId: randomUUID(), turnId: randomUUID(), ...data }) });
    return POST({ request, url, locals });
  }
  assert.equal((await post({ ...question, action: 'hint' }, 'https://invalid.example')).status, 403);
  const cases = [
    [400, { ...question, action: 'ask', text: '' }],
    [400, { ...question, action: 'ask', text: ' \n\t ' }],
    [400, { ...review, reviewContext: 'x'.repeat(5001) }],
    [400, { ...review, reviewContext: '   ' }],
    [400, { ...review, code: '' }],
    [400, { ...review, code: 'x'.repeat(64 * 1024 + 1) }],
    [400, { ...review, code: 'x'.repeat(12_001), reviewContext: undefined }],
    [400, { ...review, action: 'hint' }],
    [400, { ...review, action: 'quality', text: 'How can I improve my solution quality?' }],
    [400, { ...review, caseLabel: 'Example 1', runOutput: '10' }],
    [400, { page: 'progress', action: 'ask', text: review.text, reviewContext: review.reviewContext }],
    [400, { writtenId: 'foundation-run-trace', action: 'ask', text: review.text, reviewContext: review.reviewContext }],
    [404, { questionId: 'missing-for-check', action: 'hint' }],
    [400, { page: 'progress', ...question, action: 'hint' }],
    [404, { writtenId: 'missing-for-check', action: 'ask', text: 'What should I check?' }],
    [400, { writtenId: 'foundation-run-trace', ...question, action: 'hint' }],
    [400, { writtenId: 'foundation-run-trace', action: 'ask', text: 'Did I count correctly?', code: 'print(10)' }],
    [400, { page: 'progress', action: 'ask', text: 'Does this run?', caseLabel: 'Scratch run', code: 'print(10)', runOutput: '10' }],
    [400, { page: 'progress', action: 'hint' }],
    [400, { page: 'progress', action: 'ask', text: 'My XP?', activity: { points: -1 } }]
  ];
  for (const [expected, input] of cases) {
    const response = await post(input);
    assert.equal(response.status, expected, JSON.stringify({ input, response: await response.json() }));
  }

  const { readThreadView, beginAskTurn, readAskClaim, completeAskTurn } = await vite.ssrLoadModule('/src/lib/server/ask-store.ts');
  const { startPaperSitting } = await vite.ssrLoadModule('/src/lib/server/paper-sittings.ts');
  const scope = 'exercise/adjacent-colours';
  const threadId = (await readThreadView(id, scope)).threadId;
  const turnId = randomUUID();
  const other = randomUUID();
  const owner = { scope, threadId, turnId };
  function reconnect(query = {}, viewer = id, expected = viewer) {
    const target = new URL('/api/tutor/stream', url);
    target.search = new URLSearchParams({ ...owner, ...query }).toString();
    return GET({
      request: new Request(target, { headers: expected ? { 'x-ask-account': expected } : {} }),
      url: target,
      locals: { user: viewer ? { id: viewer } : null, authConfigured: true }
    });
  }

  const input = { ...question, action: 'ask', text: 'What should I trace first?' };
  const claim = await beginAskTurn(id, scope, threadId, turnId, input);
  assert.equal(claim.kind, 'claimed');
  assert.equal((await reconnect({}, null)).status, 401);
  assert.equal((await reconnect({}, id, other)).status, 409);
  assert.equal((await reconnect({}, id, null)).status, 409);
  for (const query of [{ startIndex: '-1' }, { startIndex: '1.5' }, { scope: '../' }, { threadId: 'missing' }]) {
    assert.equal((await reconnect(query)).status, 400);
  }
  assert.equal((await reconnect({}, other)).status, 404);
  assert.equal((await reconnect({ scope: 'general' })).status, 404);
  const pending = await reconnect();
  assert.equal(pending.status, 202);
  assert.deepEqual(await pending.json(), { status: 'pending' });

  const reply = 'Which pair would you trace first?';
  const reasoning = ['**Small examples**\nCompare one pair at a time.'];
  assert.equal(await completeAskTurn(id, scope, threadId, turnId, claim.lease, reply, reasoning), true);
  // Finished turns can be recovered without the Workflow stream, regardless of cursor.
  const finished = await reconnect({ startIndex: '11' });
  assert.match(finished.headers.get('content-type'), /^application\/x-ndjson/);
  assert.match(finished.headers.get('cache-control'), /private.*no-store/);
  assert.deepEqual(JSON.parse(await finished.text()), { type: 'finished', reply, reasoning });
  const replay = await post({ ...input, scope, threadId, turnId });
  assert.deepEqual(await replay.json(), { kind: 'answer', text: reply, reasoning });

  const reviewId = randomUUID();
  const full = { ...review, code: review.code.padStart(64 * 1024, '\n'), reviewContext: review.reviewContext.padEnd(5000, ' ') };
  const reviewing = await beginAskTurn(id, scope, threadId, reviewId, full);
  const saved = await readAskClaim(id, scope, threadId, reviewId, reviewing.lease);
  assert.equal(saved.request.reviewContext, full.reviewContext);
  assert.equal(saved.request.code, full.code);
  assert.equal(saved.request.history.at(-1).text, reply);
  const explanation = 'The unconditional break ends the loop on its first pass.';
  await completeAskTurn(id, scope, threadId, reviewId, reviewing.lease, explanation, undefined, undefined, true);
  const reviewReplay = await post({ ...full, scope, threadId, turnId: reviewId });
  assert.deepEqual(await reviewReplay.json(), { kind: 'answer', text: explanation, qualityReview: true });

  const closedTurnId = randomUUID();
  const closingInput = { ...input, text: 'A later comment' };
  const closure = await beginAskTurn(id, scope, threadId, closedTurnId, closingInput);
  assert.equal(await completeAskTurn(id, scope, threadId, closedTurnId, closure.lease, 'Conversation ended.', undefined, 'closed'), true);
  const closed = await reconnect({ turnId: closedTurnId });
  assert.deepEqual(JSON.parse(await closed.text()), { type: 'finished', reply: 'Conversation ended.', notice: 'closed' });
  const closedReplay = await post({ ...closingInput, scope, threadId, turnId: closedTurnId });
  assert.deepEqual(await closedReplay.json(), { kind: 'answer', text: 'Conversation ended.', notice: 'closed' });
  const blocked = await post({ ...input, scope, threadId });
  assert.equal(blocked.status, 409);
  assert.equal((await blocked.json()).code, 'conversation-closed');

  await startPaperSitting(id, 2024, randomUUID());
  assert.equal((await reconnect()).status, 423);
});
