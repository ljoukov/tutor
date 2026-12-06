import assert from 'node:assert/strict';
import test from 'node:test';
import { configureChatGptCodexProxy } from '@ljoukov/llm';
import { createServer } from 'vite';

const proxy = 'https://ask-model.example.test/responses';
const frame = (event) => `data: ${JSON.stringify(event)}\n\n`;
const complete = { type: 'response.completed', response: { status: 'completed', model: 'gpt-6.2-sol', output: [] } };
const providerEvents = (answer) => [
  { type: 'response.reasoning_text.delta', delta: 'Private reasoning' },
  { type: 'response.reasoning_summary_text.delta', delta: '**Checking context**' },
  { type: 'response.output_text.delta', delta: answer },
  complete
];

test('Ask emits a thinking frame for model calls and only publishes allowed content', { timeout: 15_000 }, async (t) => {
  const model = process.env.TUTOR_MODEL;
  process.env.TUTOR_MODEL = 'gpt-6.2-sol';
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false } });
  const fetch = globalThis.fetch;
  configureChatGptCodexProxy({ url: proxy, apiKey: 'mock-ask-key' });
  t.after(async () => {
    globalThis.fetch = fetch;
    if (model === undefined) delete process.env.TUTOR_MODEL;
    else process.env.TUTOR_MODEL = model;
    configureChatGptCodexProxy(null);
    await vite.close();
  });
  const { coach } = await vite.ssrLoadModule('/src/lib/server/tutor.ts');

  function respond(events, gate) {
    globalThis.fetch = async (url, request) => {
      assert.equal(url, proxy);
      const modelRequest = JSON.parse(request.body);
      assert.equal(modelRequest.reasoning.summary, 'detailed');
      await gate;
      return new Response(events.map(frame).join(''), {
        headers: { 'content-type': 'text/event-stream' }
      });
    };
  }

  const release = Promise.withResolvers();
  const thinking = Promise.withResolvers();
  const events = [];
  const answer = 'Try the next exercise.';
  respond(providerEvents(answer), release.promise);
  const replying = coach({ action: 'ask', page: 'practice', text: 'What is next?' }, AbortSignal.timeout(5_000), async (event) => {
    events.push(event);
    if (event.type === 'thinking') thinking.resolve();
  });
  try {
    await Promise.race([thinking.promise, replying.then(() => assert.fail('Reply completed without a thinking frame.'))]);
    assert.deepEqual(events, [{ type: 'thinking' }]);
  } finally { release.resolve(); }
  assert.equal((await replying).text, answer);
  assert.deepEqual(events, [
    { type: 'thinking' },
    { type: 'reasoning', block: 0, delta: '**Checking context**\n' },
    { type: 'answer', delta: answer }
  ]);

  events.length = 0;
  const cue = 'Which input line contains the sequence?';
  respond(providerEvents(JSON.stringify({ text: cue })));
  const protectedReply = await coach({ action: 'ask', questionId: 'longest-run', text: 'Where do I start?' }, AbortSignal.timeout(5_000),
    async (event) => { events.push(event); });
  assert.equal(protectedReply.text, cue);
  assert.deepEqual(events, [{ type: 'thinking' }]);

  events.length = 0;
  const encoder = new TextEncoder();
  let controller;
  globalThis.fetch = async () => new Response(new ReadableStream({
    start(stream) {
      controller = stream;
      stream.enqueue(encoder.encode(frame({ type: 'response.output_text.delta', delta: 'A partial answer' })));
    }
  }), { headers: { 'content-type': 'text/event-stream' } });
  await assert.rejects(coach({ action: 'ask', page: 'practice', text: 'What is next?' }, AbortSignal.timeout(5_000), async (event) => {
    events.push(event);
    if (event.type === 'answer') controller.error(new Error('Provider stopped mid-reply.'));
  }), /Provider stopped mid-reply/);
  assert.deepEqual(events, [{ type: 'thinking' }, { type: 'answer', delta: 'A partial answer' }]);
});
