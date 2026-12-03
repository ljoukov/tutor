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
  const id = randomUUID();
  const url = new URL('https://bio.example.test/api/tutor');
  const locals = { user: { id }, authConfigured: true };
  const question = { questionId: 'adjacent-colours' };
  function post(data, origin = url.origin) {
    const scope = data.questionId ? 'exercise/' + data.questionId : data.writtenId ? 'written/' + data.writtenId : 'general';
    const request = new Request(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-ask-account': id, origin },
      body: JSON.stringify({ scope, threadId: randomUUID(), turnId: randomUUID(), ...data }) });
    return POST({ request, url, locals });
  }
  assert.equal((await post({ ...question, action: 'hint' }, 'https://invalid.example')).status, 403);
  const cases = [
    [400, { ...question, action: 'ask', text: '' }],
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
});
