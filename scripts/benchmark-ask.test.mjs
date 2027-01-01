import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { summarize, transport } from './benchmark-ask.mjs';

test('Ask benchmark requires an explicit live opt-in', () => {
  const output = execFileSync(process.execPath, ['scripts/benchmark-ask.mjs', '--route=api'], { encoding: 'utf8', env: {} });
  assert.match(output, /No calls made/);
});

test('Ask benchmark counts cached and reasoning tokens once per model call', () => {
  const usage = { promptTokens: 150, cachedTokens: 20, responseTokens: 45, thinkingTokens: 5 };
  const rows = [
    { success: true, sane: true, effectiveSpeed: 'standard', first: 25, complete: 50, usage: [usage, usage] },
    { success: true, sane: false, first: 5, complete: 20, usage: [usage] },
    { success: false, fallback: true, first: 2, complete: 10, usage: [usage] }
  ];
  assert.deepEqual(summarize(rows), {
    attempts: 3, success: 2, sane: 1, fallbacks: 1,
    effectiveSpeeds: { standard: 1, unreported: 1 },
    firstModelTextMs: { n: 2, p50: 5, p90: 25 }, completeMs: { n: 2, p50: 20, p90: 50 },
    tokens: { calls: 4, missingUsage: 0, input: 600, cached: 80, uncached: 520, output: 200, reasoning: 20 }
  });
  assert.equal(summarize([]).completeMs.p50, null);
});

test('Ask benchmark API adapter rejects other destinations and keeps tool state local', () => {
  const api = 'https://ask-benchmark.invalid/v1/responses';
  const send = transport((url, init) => ({ url, store: JSON.parse(init.body).store, redirect: init.redirect }));
  const request = data => ({ body: JSON.stringify({ model: 'gpt-6.2-sol', store: true, ...data }) });
  assert.deepEqual(send(api, request()), { url: 'https://api.openai.com/v1/responses', store: false, redirect: 'error' });
  assert.throws(() => send(api, request({ previous_response_id: 'test' })));
  assert.throws(() => send('https://api.openai.com/v1/responses', request()));
  assert.throws(() => send('https://example.org/responses', request()));
  const input = transport((_, init) => JSON.parse(init.body).input)(api, request({ input: [
    { type: 'function_call', arguments: '{"ids":[]}', parsed_arguments: { ids: [] } },
    { type: 'message', content: [{ type: 'output_text', text: 'Hello', parsed: null }] }
  ] }));
  assert.deepEqual(input, [
    { type: 'function_call', arguments: '{"ids":[]}' },
    { type: 'message', content: [{ type: 'output_text', text: 'Hello' }] }
  ]);
});
